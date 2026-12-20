import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion, type PanInfo } from 'framer-motion';
import { useTrip } from '../context/TripContext';
import type { TripDay, TripPart, TripStop } from '../types/trip';
import { getSunsetArcData, gmapsSearch, wazeSearch } from '../utils/helpers';
import { ProtoListsSheet, ProtoPlanBSheet, ProtoStopSheet } from '../prototypes/SharedModals';
import { SosSheet } from '../components/widgets/SosSheet';
import { BottomSheet } from '../components/widgets/BottomSheet';
import { ElSalvadorMap } from '../components/map/ElSalvadorMap';
import {
  IconBolt,
  IconCar,
  IconCheck,
  IconClose,
  IconCompass,
  IconEdit,
  IconLists,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSos,
  IconSunset,
  IconSwap,
} from '../components/icons/CustomIcons';
import './islandDeck.css';

const LEG_SHORT: Record<TripPart, { label: string; range: string; startDay: number }> = {
  p1: { label: 'San Salvador', range: 'Jan 5–10', startDay: 1 },
  p2: { label: 'Highlands', range: 'Jan 10–13', startDay: 6 },
  p3: { label: 'Coast', range: 'Jan 13–19', startDay: 9 },
};

const SWIPE_OFFSET = 58;
const SWIPE_VELOCITY = 320;

export const ConceptIslandDeck: React.FC = () => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    updateDayMeta,
  } = useTrip();

  const prefersReduced = useReducedMotion();
  const [dayIndex, setDayIndex] = useState<number>(3); // Start on Day 4 (Jan 8 — "08" oversized numeral!)
  const [direction, setDirection] = useState<number>(1);
  const [islandExpanded, setIslandExpanded] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);

  // Overlay Drawers
  const [listsOpen, setListsOpen] = useState(false);
  const [planBOpen, setPlanBOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<{ day: number; stop: TripStop | null } | null>(null);

  const days = state.itinerary;
  const day: TripDay = days[dayIndex] || days[0];
  const prevDay = dayIndex > 0 ? days[dayIndex - 1] : null;
  const nextDay = dayIndex < days.length - 1 ? days[dayIndex + 1] : null;

  const [notesDraft, setNotesDraft] = useState(day.notes);
  useEffect(() => {
    setNotesDraft(day.notes);
  }, [day.day, day.notes]);

  const sunArc = useMemo(
    () => getSunsetArcData(day.sunset, day.sunrise),
    [day.sunset, day.sunrise]
  );

  // Extract 2-digit day-of-month numeral ("05" .. "19") for editorial Japanese-minimalist watermark
  const dayOfMonthNum = useMemo(() => {
    const match = day.date.match(/\d+/);
    return match ? match[0].padStart(2, '0') : String(day.day).padStart(2, '0');
  }, [day.date, day.day]);

  const goToIndex = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(days.length - 1, targetIdx));
    if (clamped === dayIndex) return;
    setDirection(clamped > dayIndex ? 1 : -1);
    setDayIndex(clamped);
    setIslandExpanded(false);
  };

  const goToDayNum = (dayNum: number) => {
    const idx = days.findIndex((d) => d.day === dayNum);
    if (idx !== -1) goToIndex(idx);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -SWIPE_OFFSET || info.velocity.x < -SWIPE_VELOCITY) {
      if (nextDay) goToIndex(dayIndex + 1);
    } else if (info.offset.x > SWIPE_OFFSET || info.velocity.x > SWIPE_VELOCITY) {
      if (prevDay) goToIndex(dayIndex - 1);
    }
  };

  const handleSaveNotes = () => {
    if (notesDraft !== day.notes) {
      updateDayMeta(day.day, { notes: notesDraft });
    }
  };

  const doneCount = day.stops.filter((s) => s.done).length;

  return (
    <div className="if-root">
      {/* Dynamic Island Floating Action Pill */}
      <div className="if-island-wrap">
        <div className={`if-island ${islandExpanded ? 'expanded' : ''}`}>
          <div className="if-island-bar">
            <button
              type="button"
              className="if-island-main"
              onClick={() => setIslandExpanded((v) => !v)}
              aria-expanded={islandExpanded}
              aria-label="Toggle leg and day switcher"
            >
              <span className={`if-leg-pip tone-${day.part}`} aria-hidden="true" />
              <span className="if-island-leg">{LEG_SHORT[day.part].label}</span>
              <span className="if-island-sep" aria-hidden="true">·</span>
              <span className="if-island-sun tabular">
                <IconSunset size={12} /> {day.sunset}
              </span>
              <span className={`if-island-caret ${islandExpanded ? 'open' : ''}`} aria-hidden="true">
                ▾
              </span>
            </button>

            <button
              type="button"
              className="if-island-sos"
              onClick={() => setSosOpen(true)}
              aria-label="Emergency Quick-Dial SOS"
            >
              <IconSos size={12} /> SOS
            </button>
          </div>

          <AnimatePresence initial={false}>
            {islandExpanded && (
              <motion.div
                className="if-island-drawer"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={
                  prefersReduced
                    ? { duration: 0.1 }
                    : { type: 'spring', duration: 0.28, bounce: 0 }
                }
              >
                <div className="if-island-inner">
                  <div className="if-island-sunline tabular">
                    <span>{sunArc.liveText}</span>
                    <span>↑ {day.sunrise} · ↓ {day.sunset}</span>
                  </div>

                  {/* Quick Leg Jumps */}
                  <div className="if-leg-pills">
                    {(['p1', 'p2', 'p3'] as TripPart[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={`if-leg-jump tone-${p} ${day.part === p ? 'active' : ''}`}
                        onClick={() => goToDayNum(LEG_SHORT[p].startDay)}
                      >
                        <span className="if-leg-jump-name">{LEG_SHORT[p].label}</span>
                        <span className="if-leg-jump-dates tabular">{LEG_SHORT[p].range}</span>
                      </button>
                    ))}
                  </div>

                  {/* Compact Day Matrix */}
                  <div className="if-day-grid">
                    {days.map((d, idx) => (
                      <button
                        key={d.day}
                        type="button"
                        className={`if-day-dot ${idx === dayIndex ? 'active' : ''}`}
                        onClick={() => goToIndex(idx)}
                      >
                        <span className="tabular">{d.date.replace('Jan ', '')}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Swipeable Left/Right Day Focus Deck */}
      <main className="if-deck-stage">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.article
            key={day.day}
            custom={direction}
            className="if-card"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.16}
            onDragEnd={handleDragEnd}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? 36 : -36, scale: 0.98 }
            }
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? -36 : 36, scale: 0.98 }
            }
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Editorial Paper Hero with Oversized Day Numeral */}
            <header className="if-hero">
              <div className="if-numeral tabular" aria-hidden="true">
                {dayOfMonthNum}
              </div>

              <div className="if-hero-meta">
                <span className={`if-leg-tag tone-${day.part}`}>
                  DAY {String(day.day).padStart(2, '0')} · {day.dow.toUpperCase()} {day.date.toUpperCase()}
                </span>
                <span className="if-done-pill tabular">
                  {doneCount}/{day.stops.length}
                </span>
              </div>

              <h1 className="if-title">{day.title}</h1>

              {/* Minimalist Hairline Bento Specs */}
              <div className="if-bento-row">
                <div className="if-bento-cell">
                  <span className="if-k">Base</span>
                  <span className="if-v">{day.overnight}</span>
                </div>
                <div className="if-bento-cell">
                  <span className="if-k">Drive</span>
                  <span className="if-v tabular">{day.driving}</span>
                </div>
                <div className="if-bento-cell">
                  <span className="if-k">With</span>
                  <span className="if-v">{day.travelers}</span>
                </div>
              </div>
            </header>

            {/* Stops Hairline List */}
            <section className="if-section" aria-label="Day stops">
              <div className="if-section-head">
                <span className="if-section-k">Itinerary</span>
                <button
                  type="button"
                  className="if-inline-add"
                  onClick={() => setEditingStop({ day: day.day, stop: null })}
                >
                  <IconPlus size={12} /> Add
                </button>
              </div>

              <div className="if-stop-list">
                {day.stops.map((stop) => {
                  const activeOpt =
                    stop.options && stop.selectedOption
                      ? stop.options.find((o) => o.id === stop.selectedOption)
                      : null;
                  const mapQ = activeOpt?.gmaps || stop.gmaps || stop.title;
                  const wazeQ = activeOpt?.waze || stop.waze || stop.title;

                  return (
                    <div
                      key={stop.id}
                      className={`if-stop ${stop.done ? 'done' : ''} ${stop.isPlanB ? 'planb' : ''}`}
                    >
                      <button
                        type="button"
                        className={`if-check ${stop.done ? 'checked' : ''}`}
                        onClick={() => toggleStopDone(day.day, stop.id)}
                        aria-label={stop.done ? `Uncheck ${stop.title}` : `Check ${stop.title}`}
                      >
                        {stop.done && <IconCheck size={11} />}
                      </button>

                      <div className="if-stop-body">
                        <div className="if-stop-top">
                          <span className="if-stop-time tabular">{stop.time}</span>
                          {stop.drive && (
                            <span className="if-stop-drive tabular">
                              <IconCar size={11} /> {stop.drive}
                            </span>
                          )}
                          <span className="if-stop-tag">{stop.tag}</span>
                        </div>

                        <div className="if-stop-title">{stop.title}</div>
                        {stop.notes && <p className="if-stop-note">{stop.notes}</p>}

                        {/* Inline Option A / B Toggle */}
                        {stop.options && stop.options.length > 0 && (
                          <div className="if-opt-row">
                            {stop.options.map((opt) => {
                              const selected = stop.selectedOption === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  className={`if-opt-pill ${selected ? 'selected' : ''}`}
                                  onClick={() => selectStopOption(day.day, stop.id, opt.id)}
                                >
                                  <span className="if-opt-b">{opt.badge}</span>
                                  <span className="if-opt-t">{opt.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="if-stop-links">
                          <a href={gmapsSearch(mapQ)} target="_blank" rel="noopener noreferrer">
                            <IconPin size={11} /> Maps
                          </a>
                          <a href={wazeSearch(wazeQ)} target="_blank" rel="noopener noreferrer">
                            <IconNavArrow size={11} /> Waze
                          </a>
                          <button
                            type="button"
                            onClick={() => setEditingStop({ day: day.day, stop })}
                          >
                            <IconEdit size={11} /> Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Journal Notes + Plan B Whisper */}
            <section className="if-notes-block">
              <div className="if-section-head">
                <span className="if-section-k">Journal &amp; Reminders</span>
                <span className="if-saved-tag">Offline</span>
              </div>
              <textarea
                className="if-notes-area"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={handleSaveNotes}
                placeholder="Jot down hotel notes, Avis reminders, or restaurant picks..."
              />
              {day.planB.length > 0 && (
                <button
                  type="button"
                  className="if-planb-row"
                  onClick={() => setPlanBOpen(true)}
                >
                  <IconBolt size={13} />
                  <span>
                    {day.planB.length} Plan B option{day.planB.length > 1 ? 's' : ''} ready
                  </span>
                  <span className="if-planb-go">Open →</span>
                </button>
              )}
            </section>

            {/* Subtle Swipe / Edge Navigation Footer */}
            <footer className="if-swipe-footer">
              <button
                type="button"
                className="if-edge-btn"
                disabled={!prevDay}
                onClick={() => prevDay && goToIndex(dayIndex - 1)}
              >
                ← {prevDay ? prevDay.date : 'Start'}
              </button>
              <span className="if-swipe-hint tabular">
                {dayIndex + 1} / {days.length} · Swipe
              </span>
              <button
                type="button"
                className="if-edge-btn"
                disabled={!nextDay}
                onClick={() => nextDay && goToIndex(dayIndex + 1)}
              >
                {nextDay ? nextDay.date : 'End'} →
              </button>
            </footer>
          </motion.article>
        </AnimatePresence>
      </main>

      {/* Thumb-Zone Single FAB Menu (+ / Lists / Plan B / Map) */}
      <div className="if-fab-container">
        <AnimatePresence>
          {fabOpen && (
            <motion.div
              className="if-fab-menu"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.95 }}
              transition={{ type: 'spring', duration: 0.26, bounce: 0 }}
            >
              <button
                type="button"
                className="if-fab-item"
                onClick={() => {
                  setFabOpen(false);
                  setMapOpen(true);
                }}
              >
                <IconCompass size={14} /> Route Map
              </button>
              <button
                type="button"
                className="if-fab-item"
                onClick={() => {
                  setFabOpen(false);
                  setPlanBOpen(true);
                }}
              >
                <IconSwap size={14} /> Plan B ({day.planB.length})
              </button>
              <button
                type="button"
                className="if-fab-item"
                onClick={() => {
                  setFabOpen(false);
                  setListsOpen(true);
                }}
              >
                <IconLists size={14} /> Checklists
              </button>
              <button
                type="button"
                className="if-fab-item primary"
                onClick={() => {
                  setFabOpen(false);
                  setEditingStop({ day: day.day, stop: null });
                }}
              >
                <IconPlus size={14} /> Add Stop
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          className={`if-fab-btn ${fabOpen ? 'open' : ''}`}
          onClick={() => setFabOpen((v) => !v)}
          aria-expanded={fabOpen}
          aria-label={fabOpen ? 'Close quick menu' : 'Open quick menu'}
        >
          {fabOpen ? <IconClose size={19} /> : <IconPlus size={20} />}
        </button>
      </div>

      {/* Overlay Drawers */}
      <ProtoListsSheet open={listsOpen} onClose={() => setListsOpen(false)} />
      <ProtoPlanBSheet open={planBOpen} onClose={() => setPlanBOpen(false)} dayObj={day} />
      <SosSheet open={sosOpen} onClose={() => setSosOpen(false)} />
      <BottomSheet
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        title="El Salvador Route Map"
        subtitle="Tap any pin to jump directly to that day"
      >
        <ElSalvadorMap
          onJumpToDay={(dNum) => {
            setMapOpen(false);
            goToDayNum(dNum);
          }}
        />
      </BottomSheet>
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
