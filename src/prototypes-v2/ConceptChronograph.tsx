import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useTrip } from '../context/TripContext';
import type { TripDay, TripPart, TripStop } from '../types/trip';
import { getSunsetArcData, gmapsSearch, wazeSearch } from '../utils/helpers';
import { ProtoListsSheet, ProtoPlanBSheet, ProtoStopSheet } from '../prototypes/SharedModals';
import { SosSheet } from '../components/widgets/SosSheet';
import {
  IconBolt,
  IconCar,
  IconCheck,
  IconEdit,
  IconLists,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSos,
  IconSunset,
  IconSwap,
} from '../components/icons/CustomIcons';
import './chronograph.css';

const LEG_LABEL: Record<TripPart, string> = {
  p1: 'LEG 01 · SAN SALVADOR BASE',
  p2: 'LEG 02 · WESTERN HIGHLANDS',
  p3: 'LEG 03 · COAST & SUCHITOTO',
};

/** Non-uniform shrinking stagger delays per choreograph skill (< 160ms total) */
function getStaggerDelay(index: number): number {
  const table = [0, 0.028, 0.052, 0.072, 0.088, 0.102, 0.114];
  return table[Math.min(index, table.length - 1)];
}

/** Parse "HH:MM" (24h) into minutes from midnight */
function parseHmToMins(hm: string): number {
  const [h, m] = hm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 17 * 60 + 45;
  return h * 60 + m;
}

/** Format minutes from midnight to "HH:MM" 24h & "h:mm AM/PM" */
function formatMins12h(totalMins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Format remaining daylight mins before sunset */
function formatCountdown(minsLeft: number): { label: string; tone: 'calm' | 'golden' | 'dark' } {
  if (minsLeft <= 0) {
    return { label: 'After sunset · Avoid mountain roads', tone: 'dark' };
  }
  const h = Math.floor(minsLeft / 60);
  const m = minsLeft % 60;
  const text = h > 0 ? `${h}h ${m}m to sunset` : `${m}m to sunset`;
  if (minsLeft <= 75) {
    return { label: `Golden hour · ${text}`, tone: 'golden' };
  }
  return { label: `${text}`, tone: 'calm' };
}

export const ConceptChronograph: React.FC = () => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    updateDayMeta,
  } = useTrip();

  const prefersReduced = useReducedMotion();
  const [activeDayNum, setActiveDayNum] = useState<number>(6); // Start on Day 6 (Western Highlands drive) to showcase timeline
  const [expandedStopId, setExpandedStopId] = useState<string | null>(null);
  const [simMode, setSimMode] = useState<'sim' | 'live'>('sim');
  const [simMins, setSimMins] = useState<number>(15 * 60 + 45); // 3:45 PM default so golden-hour readout feels vivid

  // Modals
  const [listsOpen, setListsOpen] = useState(false);
  const [planBOpen, setPlanBOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<{ day: number; stop: TripStop | null } | null>(null);

  const dialRef = useRef<HTMLDivElement | null>(null);
  const dialItemRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const day: TripDay = useMemo(
    () => state.itinerary.find((d) => d.day === activeDayNum) || state.itinerary[0],
    [state.itinerary, activeDayNum]
  );

  // Local notes buffer synced on day change
  const [notesDraft, setNotesDraft] = useState(day.notes);
  useEffect(() => {
    setNotesDraft(day.notes);
    setExpandedStopId(null);
  }, [day.day, day.notes]);

  // Center active day in bottom chronograph dial
  useEffect(() => {
    const el = dialItemRefs.current[activeDayNum];
    if (el) {
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeDayNum, prefersReduced]);

  // Daylight math
  const sunriseMins = parseHmToMins(day.sunrise);
  const sunsetMins = parseHmToMins(day.sunset);
  const liveArc = getSunsetArcData(day.sunset, day.sunrise);

  const liveSvMins = useMemo(() => {
    const now = new Date();
    const utcMins = now.getUTCHours() * 60 + now.getUTCMinutes();
    return (utcMins - 6 * 60 + 1440) % 1440;
  }, []);

  const currentMins = simMode === 'live' ? liveSvMins : simMins;
  const minsUntilSunset = sunsetMins - currentMins;
  const countdown = formatCountdown(minsUntilSunset);

  // Position of the luminous golden-hour needle along the vertical timeline (0% at 06:00, 100% at 19:30)
  const TIMELINE_START = 6 * 60;
  const TIMELINE_END = 19 * 60 + 30;
  const needlePct = Math.max(
    4,
    Math.min(96, ((currentMins - TIMELINE_START) / (TIMELINE_END - TIMELINE_START)) * 100)
  );
  const sunsetPct = Math.max(
    10,
    Math.min(96, ((sunsetMins - TIMELINE_START) / (TIMELINE_END - TIMELINE_START)) * 100)
  );

  const doneCount = day.stops.filter((s) => s.done).length;
  const totalCount = day.stops.length;

  const handleSaveNotes = () => {
    if (notesDraft !== day.notes) {
      updateDayMeta(day.day, { notes: notesDraft });
    }
  };

  return (
    <div className="ch-root">
      {/* Top Swiss-Grid Instrument Bar */}
      <header className="ch-header">
        <div className="ch-header-left">
          <span className={`ch-leg-dot tone-${day.part}`} aria-hidden="true" />
          <span className="ch-leg-text">{LEG_LABEL[day.part]}</span>
        </div>
        <div className="ch-header-actions">
          <button type="button" className="ch-chip" onClick={() => setListsOpen(true)}>
            <IconLists size={12} /> Lists
          </button>
          <button type="button" className="ch-chip" onClick={() => setPlanBOpen(true)}>
            <IconSwap size={12} /> Plan B
          </button>
          <button type="button" className="ch-chip sos" onClick={() => setSosOpen(true)}>
            <IconSos size={12} /> SOS
          </button>
        </div>
      </header>

      <main className="ch-main">
        {/* Swiss-Grid Day Telemetry Header */}
        <section className="ch-hero">
          <div className="ch-hero-top">
            <div className="ch-day-code tabular">
              <span className="ch-day-num">D{String(day.day).padStart(2, '0')}</span>
              <span className="ch-day-date">
                {day.dow.toUpperCase()} · {day.date.toUpperCase()}
              </span>
            </div>
            <div className="ch-progress-badge tabular">
              {doneCount}/{totalCount} DONE
            </div>
          </div>

          <h1 className="ch-title">{day.title}</h1>

          <div className="ch-meta-grid">
            <div className="ch-meta-cell">
              <span className="ch-meta-k">OVERNIGHT</span>
              <span className="ch-meta-v">{day.overnight}</span>
            </div>
            <div className="ch-meta-cell">
              <span className="ch-meta-k">AVIS DRIVE</span>
              <span className="ch-meta-v tabular">{day.driving}</span>
            </div>
            <div className="ch-meta-cell">
              <span className="ch-meta-k">CREW</span>
              <span className="ch-meta-v">{day.travelers}</span>
            </div>
          </div>
        </section>

        {/* Golden-Hour Chronograph Telemetry Card */}
        <section className={`ch-sun-card tone-${countdown.tone}`} aria-label="Golden hour daylight tracker">
          <div className="ch-sun-top">
            <div className="ch-sun-status">
              <IconSunset size={14} />
              <span className="tabular">{countdown.label}</span>
            </div>
            <div className="ch-mode-switch" role="group" aria-label="Time mode">
              <button
                type="button"
                className={simMode === 'sim' ? 'active' : ''}
                onClick={() => setSimMode('sim')}
              >
                Scrub
              </button>
              <button
                type="button"
                className={simMode === 'live' ? 'active' : ''}
                onClick={() => setSimMode('live')}
              >
                Live SV
              </button>
            </div>
          </div>

          <div className="ch-sun-bar-wrap">
            <div className="ch-sun-bar">
              <div
                className="ch-sun-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, ((currentMins - sunriseMins) / Math.max(1, sunsetMins - sunriseMins)) * 100))}%`,
                }}
              />
              <div className="ch-sun-golden-zone" aria-hidden="true" />
            </div>
            <div className="ch-sun-times tabular">
              <span>↑ {day.sunrise}</span>
              <span className="ch-sun-now">
                {simMode === 'live' ? `SV ${liveArc.svTimeLabel}` : `SIM ${formatMins12h(simMins)}`}
              </span>
              <span>↓ {day.sunset}</span>
            </div>
          </div>

          {simMode === 'sim' && (
            <div className="ch-sim-slider-row">
              <label htmlFor="ch-time-scrub" className="ch-sim-label">
                Time of day
              </label>
              <input
                id="ch-time-scrub"
                type="range"
                min={TIMELINE_START}
                max={TIMELINE_END}
                step={15}
                value={simMins}
                onChange={(e) => setSimMins(Number(e.target.value))}
                className="ch-sim-range"
              />
            </div>
          )}
        </section>

        {/* Vertical Luminous Timeline */}
        <section className="ch-timeline-wrap" aria-label="Day timeline">
          <div className="ch-timeline-head">
            <span className="ch-section-label">CHRONOGRAPH TIMELINE</span>
            <button
              type="button"
              className="ch-add-btn"
              onClick={() => setEditingStop({ day: day.day, stop: null })}
            >
              <IconPlus size={12} /> Stop
            </button>
          </div>

          <div className="ch-timeline">
            {/* Luminous vertical spine */}
            <div className="ch-spine" aria-hidden="true">
              <div className="ch-spine-golden" style={{ top: `${Math.max(0, sunsetPct - 12)}%` }} />
              <div
                className="ch-spine-sunset-tick"
                style={{ top: `${sunsetPct}%` }}
                title={`Sunset ${day.sunset}`}
              />
              <div
                className={`ch-spine-needle tone-${countdown.tone}`}
                style={{ top: `${needlePct}%` }}
                title={`Current time: ${simMode === 'live' ? liveArc.svTimeLabel : formatMins12h(simMins)}`}
              >
                <span className="ch-needle-dot" />
                <span className="ch-needle-beam" />
              </div>
            </div>

            {/* Choreographed Timeline Nodes */}
            <div className="ch-nodes" key={day.day}>
              {day.stops.map((stop, idx) => {
                const isExpanded = expandedStopId === stop.id;
                const activeOpt =
                  stop.options && stop.selectedOption
                    ? stop.options.find((o) => o.id === stop.selectedOption)
                    : null;
                const mapQuery = activeOpt?.gmaps || stop.gmaps || stop.title;
                const wazeQuery = activeOpt?.waze || stop.waze || stop.title;

                return (
                  <motion.article
                    key={stop.id}
                    className={`ch-node ${stop.done ? 'done' : ''} ${isExpanded ? 'expanded' : ''} ${stop.isPlanB ? 'planb' : ''}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: prefersReduced ? 0 : getStaggerDelay(idx),
                      ease: [0.23, 1, 0.32, 1],
                    }}
                  >
                    {/* Rail dot */}
                    <button
                      type="button"
                      className={`ch-node-dot ${stop.done ? 'done' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStopDone(day.day, stop.id);
                      }}
                      aria-label={stop.done ? `Mark ${stop.title} not done` : `Mark ${stop.title} done`}
                    >
                      {stop.done && <IconCheck size={10} />}
                    </button>

                    {/* Clickable Stop Card */}
                    <div className="ch-node-card">
                      <button
                        type="button"
                        className="ch-node-trigger"
                        onClick={() => setExpandedStopId(isExpanded ? null : stop.id)}
                        aria-expanded={isExpanded}
                      >
                        <div className="ch-node-top">
                          <span className="ch-node-time tabular">{stop.time}</span>
                          {stop.drive && (
                            <span className="ch-node-drive tabular">
                              <IconCar size={11} /> {stop.drive}
                            </span>
                          )}
                          <span className="ch-node-tag">{stop.tag}</span>
                        </div>
                        <div className="ch-node-title-row">
                          <h2 className="ch-node-title">{stop.title}</h2>
                          <span className={`ch-chevron ${isExpanded ? 'open' : ''}`} aria-hidden="true">
                            ▾
                          </span>
                        </div>
                        {!isExpanded && stop.notes && (
                          <p className="ch-node-preview">{stop.notes}</p>
                        )}
                      </button>

                      {/* Inline Spring Accordion */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            className="ch-accordion"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={
                              prefersReduced
                                ? { duration: 0.1 }
                                : { type: 'spring', duration: 0.32, bounce: 0 }
                            }
                          >
                            <div className="ch-accordion-inner">
                              {stop.notes && <p className="ch-node-notes">{stop.notes}</p>}

                              {/* Option A / B selector if present */}
                              {stop.options && stop.options.length > 0 && (
                                <div className="ch-options">
                                  {stop.options.map((opt) => {
                                    const selected = stop.selectedOption === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        className={`ch-opt-card ${selected ? 'selected' : ''}`}
                                        onClick={() => selectStopOption(day.day, stop.id, opt.id)}
                                      >
                                        <div className="ch-opt-head">
                                          <span className="ch-opt-badge">{opt.badge}</span>
                                          {opt.drive && <span className="tabular">{opt.drive}</span>}
                                        </div>
                                        <div className="ch-opt-title">{opt.title}</div>
                                        <div className="ch-opt-note">{opt.notes}</div>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Action Strip */}
                              <div className="ch-node-actions">
                                <a
                                  href={gmapsSearch(mapQuery)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="ch-act-btn"
                                >
                                  <IconPin size={12} /> Maps
                                </a>
                                <a
                                  href={wazeSearch(wazeQuery)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="ch-act-btn"
                                >
                                  <IconNavArrow size={12} /> Waze
                                </a>
                                <button
                                  type="button"
                                  className="ch-act-btn"
                                  onClick={() => toggleStopDone(day.day, stop.id)}
                                >
                                  <IconCheck size={12} /> {stop.done ? 'Undo' : 'Done'}
                                </button>
                                <button
                                  type="button"
                                  className="ch-act-btn"
                                  onClick={() => setEditingStop({ day: day.day, stop })}
                                >
                                  <IconEdit size={12} /> Edit
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Inline Day Notes (localStorage persisted) */}
        <section className="ch-notes-card">
          <div className="ch-notes-head">
            <span className="ch-section-label">DAY {day.day} FIELD NOTES</span>
            <span className="ch-notes-hint">Auto-saved offline</span>
          </div>
          <textarea
            className="ch-notes-input"
            rows={3}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={handleSaveNotes}
            placeholder="Add driving reminders, booking codes, or food stops..."
          />
          {day.planB.length > 0 && (
            <button type="button" className="ch-planb-strip" onClick={() => setPlanBOpen(true)}>
              <IconBolt size={13} />
              <span>
                {day.planB.length} Plan B backup{day.planB.length > 1 ? 's' : ''} ready for Day {day.day}
              </span>
              <span className="ch-planb-cta">Swap →</span>
            </button>
          )}
        </section>
      </main>

      {/* Tactile Bottom Date Dial / Wheel Scrubber */}
      <footer className="ch-dial-dock" aria-label="Trip date scrubber">
        <div className="ch-dial-pointer" aria-hidden="true" />
        <div className="ch-dial-track" ref={dialRef}>
          {state.itinerary.map((d) => {
            const active = d.day === activeDayNum;
            const shortDate = d.date.replace('Jan ', '');
            return (
              <button
                key={d.day}
                ref={(el) => {
                  dialItemRefs.current[d.day] = el;
                }}
                type="button"
                className={`ch-dial-tick tone-${d.part} ${active ? 'active' : ''}`}
                onClick={() => setActiveDayNum(d.day)}
                aria-pressed={active}
                aria-label={`Day ${d.day}, ${d.dow} ${d.date}: ${d.title}`}
              >
                <span className="ch-dial-dow">{d.dow}</span>
                <span className="ch-dial-num tabular">{shortDate}</span>
                <span className="ch-dial-notch" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </footer>

      {/* Shared Modals */}
      <ProtoListsSheet open={listsOpen} onClose={() => setListsOpen(false)} />
      <ProtoPlanBSheet open={planBOpen} onClose={() => setPlanBOpen(false)} dayObj={day} />
      <SosSheet open={sosOpen} onClose={() => setSosOpen(false)} />
      {editingStop && (
        <ProtoStopSheet
          open={true}
          onClose={() => setEditingStop(null)}
          dayNum={editingStop.day}
          stop={editingStop.stop}
        />
      )}
    </div>
  );
};
