import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  useDragControls,
  useReducedMotion,
  animate,
  type PanInfo,
} from 'framer-motion';
import { useTrip } from '../context/TripContext';
import type { TripDay, TripPart, TripStop } from '../types/trip';
import { getSunsetArcData, gmapsSearch, pluralize, wazeSearch } from '../utils/helpers';
import { ProtoListsSheet, ProtoStopSheet } from '../prototypes/SharedModals';
import { SosSheet } from '../components/widgets/SosSheet';
import { SunArcWidget } from '../components/widgets/SunArcWidget';
import {
  IconBolt,
  IconCar,
  IconCheck,
  IconClose,
  IconEdit,
  IconLists,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSos,
  IconSunset,
  IconSwap,
} from '../components/icons/CustomIcons';
import './passbookV2.css';

type FocusTab = 'stops' | 'drive' | 'notes' | 'planb';

const LEG_CARDS: {
  part: TripPart;
  num: string;
  code: string;
  title: string;
  dates: string;
  sub: string;
}[] = [
  {
    part: 'p1',
    num: '01',
    code: 'SAL → SSV',
    title: 'San Salvador Base',
    dates: 'Jan 5–10',
    sub: '5 nights · L arrives Jan 7',
  },
  {
    part: 'p2',
    num: '02',
    code: 'JUA → COA',
    title: 'Western Highlands',
    dates: 'Jan 10–13',
    sub: '3 nights · Termales & Coatepeque',
  },
  {
    part: 'p3',
    num: '03',
    code: 'TUN → SAL',
    title: 'Coast & Suchitoto',
    dates: 'Jan 13–19',
    sub: '6 nights · L departs Jan 18',
  },
];

export const ConceptPassbookV2: React.FC = () => {
  const { state } = useTrip();
  const [activeLeg, setActiveLeg] = useState<TripPart>('p1');
  const [focusDayNum, setFocusDayNum] = useState<number | null>(null);
  const [listsOpen, setListsOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  const legDays = state.itinerary.filter((d) => d.part === activeLeg);
  const focusDay = focusDayNum
    ? state.itinerary.find((d) => d.day === focusDayNum) || null
    : null;

  const firstDaySun = getSunsetArcData(
    (legDays[0] || state.itinerary[0]).sunset,
    (legDays[0] || state.itinerary[0]).sunrise
  );

  return (
    <div className="p2-root">
      {/* Crisp Monocle / Stripe Press Header */}
      <header className="p2-header">
        <div className="min-w-0">
          <div className="p2-brand">El Salvador &apos;27</div>
          <div className="p2-sub tabular">Jan 5–19 · Tap any pass to focus</div>
        </div>
        <div className="p2-actions">
          <button type="button" className="p2-pill" onClick={() => setListsOpen(true)}>
            <IconLists size={13} /> Lists
          </button>
          <button type="button" className="p2-pill sos" onClick={() => setSosOpen(true)}>
            <IconSos size={13} /> SOS
          </button>
        </div>
      </header>

      <main className="p2-main">
        {/* Stacked Tactile Leg Passes (Slate Blue / Volcanic Ember / Sea Glass) */}
        <section className="p2-leg-stack" aria-label="Trip legs">
          {LEG_CARDS.map((leg) => {
            const active = activeLeg === leg.part;
            const days = state.itinerary.filter((d) => d.part === leg.part);
            const done = days.reduce((n, d) => n + d.stops.filter((s) => s.done).length, 0);
            const total = days.reduce((n, d) => n + d.stops.length, 0);
            return (
              <button
                key={leg.part}
                type="button"
                className={`p2-leg-card tone-${leg.part} ${active ? 'active' : ''}`}
                onClick={() => setActiveLeg(leg.part)}
              >
                <div className="p2-leg-top tabular">
                  <span>LEG {leg.num} · {leg.code}</span>
                  <span>{leg.dates}</span>
                </div>
                <div className="p2-leg-row">
                  <div>
                    <div className="p2-leg-title">{leg.title}</div>
                    <div className="p2-leg-sub">{leg.sub}</div>
                  </div>
                  <div className="p2-leg-progress tabular">
                    {done}/{total}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Zero-Clutter Bone-White Day Passes (Tap to Expand Full-Screen Focus Sheet) */}
        <section className="p2-day-list-section">
          <div className="p2-section-bar">
            <span className="p2-section-title">
              {LEG_CARDS.find((l) => l.part === activeLeg)?.title} · {legDays.length} passes
            </span>
            <span className="p2-sun-chip tabular">
              <IconSunset size={12} /> {firstDaySun.sunsetLabel}
            </span>
          </div>

          <div className="p2-pass-deck">
            {legDays.map((day) => {
              const done = day.stops.filter((s) => s.done).length;
              const total = day.stops.length;
              const sun = getSunsetArcData(day.sunset, day.sunrise);
              return (
                <button
                  key={day.day}
                  type="button"
                  className={`p2-day-pass tone-${day.part}`}
                  onClick={() => setFocusDayNum(day.day)}
                >
                  <div className="p2-pass-stripe" />
                  <div className="p2-pass-inner">
                    <div className="p2-pass-top tabular">
                      <span className="p2-pass-day">
                        Day {String(day.day).padStart(2, '0')} · {day.dow}, {day.date}
                      </span>
                      <span className="p2-pass-sunset">
                        <IconSunset size={11} /> {sun.sunsetLabel}
                      </span>
                    </div>
                    <div className="p2-pass-title">{day.title}</div>
                    <div className="p2-pass-foot tabular">
                      <span>{day.overnight}</span>
                      <span>·</span>
                      <span>{day.driving || 'Local'}</span>
                      <span className="p2-pass-count">
                        {done}/{total} stops ›
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Full-Screen Pull-Down Focus Sheet */}
      <PassFocusSheet
        day={focusDay}
        onClose={() => setFocusDayNum(null)}
        onChangeDay={(n) => setFocusDayNum(n)}
        totalDays={state.itinerary.length}
      />

      <ProtoListsSheet open={listsOpen} onClose={() => setListsOpen(false)} />
      <SosSheet open={sosOpen} onClose={() => setSosOpen(false)} />
    </div>
  );
};

/* ==================== FULL-SCREEN SPATIAL FOCUS SHEET (1:1 PULL-DOWN) ==================== */
const PassFocusSheet: React.FC<{
  day: TripDay | null;
  onClose: () => void;
  onChangeDay: (n: number) => void;
  totalDays: number;
}> = ({ day, onClose, onChangeDay, totalDays }) => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    updateDayMeta,
    swapPlanBIntoDay,
    upsertPlanB,
    deletePlanB,
    showToast,
  } = useTrip();

  const [tab, setTab] = useState<FocusTab>('stops');
  const [editStop, setEditStop] = useState<{ open: boolean; stop: TripStop | null }>({
    open: false,
    stop: null,
  });
  const [addingPb, setAddingPb] = useState(false);
  const [pbTitle, setPbTitle] = useState('');
  const [pbTag, setPbTag] = useState('');
  const [pbNote, setPbNote] = useState('');

  const y = useMotionValue(0);
  const scrimOpacity = useTransform(y, [0, 320], [1, 0]);
  const dragControls = useDragControls();
  const prefersReduced = useReducedMotion();
  const noteTimer = useRef<number | null>(null);

  useEffect(() => {
    if (day) {
      y.set(0);
      setTab('stops');
      setAddingPb(false);
    }
  }, [day?.day, y]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 480) {
      onClose();
    } else {
      animate(y, 0, {
        type: 'spring',
        duration: prefersReduced ? 0.14 : 0.34,
        bounce: prefersReduced ? 0 : 0.14,
        velocity: info.velocity.y,
      });
    }
  };

  if (typeof document === 'undefined') return null;

  const relatedLegs = day ? state.route.filter((r) => r.part === day.part) : [];

  return createPortal(
    <AnimatePresence>
      {day && (
        <motion.div
          className="p2-focus-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Day ${day.day} focus view`}
        >
          <motion.div
            className="p2-focus-scrim"
            style={{ opacity: scrimOpacity }}
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            className={`p2-focus-sheet tone-${day.part}`}
            style={{ y }}
            initial={prefersReduced ? { opacity: 0 } : { y: '100%', scale: 0.96 }}
            animate={prefersReduced ? { opacity: 1 } : { y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { y: '100%', scale: 0.96 }}
            transition={
              prefersReduced
                ? { duration: 0.16 }
                : { type: 'spring', bounce: 0, duration: 0.34 }
            }
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.35 }}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
          >
            {/* Pull-Down Color Band Header */}
            <div
              className="p2-focus-band"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                dragControls.start(e);
              }}
            >
              <div className="p2-focus-handle" />
              <div className="p2-focus-band-top">
                <span className="p2-focus-k tabular">
                  DAY {String(day.day).padStart(2, '0')} · {day.dow.toUpperCase()} {day.date.toUpperCase()}
                </span>
                <div className="p2-focus-band-btns">
                  <button
                    type="button"
                    className="p2-band-nav"
                    disabled={day.day <= 1}
                    onClick={() => onChangeDay(day.day - 1)}
                    aria-label="Previous day"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="p2-band-nav"
                    disabled={day.day >= totalDays}
                    onClick={() => onChangeDay(day.day + 1)}
                    aria-label="Next day"
                  >
                    ›
                  </button>
                  <button
                    type="button"
                    className="p2-band-close"
                    onClick={onClose}
                    aria-label="Return to stack"
                  >
                    <IconClose size={14} />
                  </button>
                </div>
              </div>
              <h2 className="p2-focus-title">{day.title}</h2>
              <div className="p2-focus-meta tabular">
                <span>{day.overnight}</span>
                <span>·</span>
                <span>{day.driving || 'Local'}</span>
                <span>·</span>
                <span>{day.travelers}</span>
              </div>
            </div>

            {/* Segmented Control (Stops | Drive | Notes | Plan B) */}
            <div className="p2-seg-wrap">
              <div className="p2-seg" role="tablist">
                {(
                  [
                    ['stops', `Stops (${day.stops.length})`],
                    ['drive', 'Drive'],
                    ['notes', 'Notes'],
                    ['planb', `Plan B (${day.planB.length})`],
                  ] as [FocusTab, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={tab === k}
                    className={`p2-seg-btn ${tab === k ? 'active' : ''}`}
                    onClick={() => setTab(k)}
                  >
                    {tab === k && (
                      <motion.span
                        layoutId="p2-focus-seg-pill"
                        className="p2-seg-pill"
                        transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
                      />
                    )}
                    <span className="p2-seg-lbl">{lbl}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Clean, Spacious Focus Body */}
            <div className="p2-focus-body">
              {tab === 'stops' && (
                <div className="p2-stops-list">
                  <div className="p2-body-head">
                    <span className="p2-body-sub tabular">
                      {day.stops.filter((s) => s.done).length} of {day.stops.length} completed
                    </span>
                    <button
                      type="button"
                      className="p2-add-btn"
                      onClick={() => setEditStop({ open: true, stop: null })}
                    >
                      <IconPlus size={12} /> Add stop
                    </button>
                  </div>

                  {day.stops.map((st) => {
                    const hasOpts = Array.isArray(st.options) && st.options.length === 2;
                    return (
                      <div key={st.id} className={`p2-stop-card ${st.done ? 'done' : ''}`}>
                        <div className="p2-stop-top">
                          <button
                            type="button"
                            className={`p2-chk ${st.done ? 'checked' : ''}`}
                            onClick={() => toggleStopDone(day.day, st.id)}
                            aria-label={`Toggle ${st.title}`}
                          >
                            {st.done && <IconCheck size={12} />}
                          </button>
                          <div className="p2-stop-time tabular">
                            {st.time || 'Flexible'}
                            {st.drive ? ` · ${st.drive}` : ''}
                          </div>
                          <button
                            type="button"
                            className="p2-edit-icon"
                            onClick={() => setEditStop({ open: true, stop: st })}
                            aria-label={`Edit ${st.title}`}
                          >
                            <IconEdit size={13} />
                          </button>
                        </div>
                        <div className="p2-stop-title">{st.title}</div>
                        {st.notes && !hasOpts && <div className="p2-stop-notes">{st.notes}</div>}

                        {hasOpts && st.options && (
                          <div className="p2-opts">
                            {st.options.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                className={`p2-opt ${st.selectedOption === opt.id ? 'selected' : ''}`}
                                onClick={() =>
                                  selectStopOption(
                                    day.day,
                                    st.id,
                                    st.selectedOption === opt.id ? null : opt.id
                                  )
                                }
                              >
                                <div className="p2-opt-k">
                                  Option {opt.id} · {opt.badge}
                                  {st.selectedOption === opt.id ? ' ✓' : ''}
                                </div>
                                <div className="p2-opt-t">{opt.title}</div>
                                <div className="p2-opt-n">{opt.notes}</div>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="p2-stop-links">
                          <a href={gmapsSearch(st.gmaps || st.title)} target="_blank" rel="noopener noreferrer">
                            <IconPin size={12} /> Google Maps
                          </a>
                          <a href={wazeSearch(st.waze || st.title)} target="_blank" rel="noopener noreferrer">
                            <IconNavArrow size={12} /> Waze
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'drive' && (
                <div className="p2-drive-pane">
                  <SunArcWidget
                    dateLabel={`Day ${day.day} · ${day.date}`}
                    sunriseHHMM={day.sunrise}
                    sunsetHHMM={day.sunset}
                    caption="Beat the dark on unlit mountain approaches & watch Waze for Los Chorros / túmulos."
                  />
                  <div className="p2-drive-card">
                    <div className="p2-drive-k">Avis Rental · SAL Airport</div>
                    <div className="p2-drive-v">{state.logistics.carLocation}</div>
                    <div className="p2-drive-n">{state.logistics.carNotes}</div>
                  </div>
                  {relatedLegs.map((leg) => (
                    <div key={leg.id} className="p2-drive-card">
                      <div className="p2-drive-k">{leg.stage}</div>
                      <div className="p2-drive-v">{leg.name}</div>
                      {leg.driveToNext && (
                        <div className="p2-drive-pill tabular">
                          <IconCar size={12} /> Next: {leg.driveToNext}
                        </div>
                      )}
                      <div className="p2-drive-n">{leg.note}</div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'notes' && (
                <div className="p2-notes-pane">
                  <div className="p2-body-sub">Day {day.day} offline field journal (auto-saved)</div>
                  <textarea
                    key={day.day}
                    className="p2-textarea"
                    defaultValue={day.notes}
                    placeholder="Confirmation numbers, parking notes, restaurant picks..."
                    onChange={(e) => {
                      const val = e.target.value;
                      if (noteTimer.current) window.clearTimeout(noteTimer.current);
                      noteTimer.current = window.setTimeout(() => {
                        updateDayMeta(day.day, { notes: val });
                        showToast(`Day ${day.day} note saved`);
                      }, 600);
                    }}
                  />
                </div>
              )}

              {tab === 'planb' && (
                <div className="p2-planb-pane">
                  {addingPb ? (
                    <form
                      className="p2-pb-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!pbTitle.trim()) return;
                        upsertPlanB(
                          day.day,
                          {
                            id: 'pb_' + Date.now(),
                            title: pbTitle.trim(),
                            tag: pbTag.trim() || 'Backup',
                            note: pbNote.trim(),
                            q: `${pbTitle.trim()}, El Salvador`,
                          },
                          false
                        );
                        setPbTitle('');
                        setPbTag('');
                        setPbNote('');
                        setAddingPb(false);
                      }}
                    >
                      <input
                        type="text"
                        className="p2-input"
                        value={pbTitle}
                        onChange={(e) => setPbTitle(e.target.value)}
                        placeholder="Backup place title"
                        required
                      />
                      <input
                        type="text"
                        className="p2-input"
                        value={pbTag}
                        onChange={(e) => setPbTag(e.target.value)}
                        placeholder="Trigger tag (e.g. Rain, Traffic)"
                      />
                      <textarea
                        className="p2-textarea sm"
                        value={pbNote}
                        onChange={(e) => setPbNote(e.target.value)}
                        placeholder="Why this backup works..."
                      />
                      <div className="p2-pb-form-actions">
                        <button type="button" className="p2-add-btn" onClick={() => setAddingPb(false)}>
                          Cancel
                        </button>
                        <button type="submit" className="p2-swap-btn">
                          Save backup
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="p2-body-head">
                        <span className="p2-body-sub">{pluralize(day.planB.length, 'backup')} ready</span>
                        <button type="button" className="p2-add-btn" onClick={() => setAddingPb(true)}>
                          <IconPlus size={12} /> Add backup
                        </button>
                      </div>
                      {day.planB.map((pb) => (
                        <div key={pb.id} className="p2-stop-card">
                          <div className="p2-stop-top">
                            <span className="p2-pb-tag">
                              <IconBolt size={11} /> {pb.tag || 'Backup'}
                            </span>
                            <button
                              type="button"
                              className="p2-edit-icon"
                              onClick={() => deletePlanB(day.day, pb.id)}
                              aria-label="Delete backup"
                            >
                              <IconClose size={13} />
                            </button>
                          </div>
                          <div className="p2-stop-title">{pb.title}</div>
                          {pb.note && <div className="p2-stop-notes">{pb.note}</div>}
                          <div className="p2-pb-foot">
                            <a href={wazeSearch(pb.q || pb.title)} target="_blank" rel="noopener noreferrer">
                              <IconNavArrow size={12} /> Waze
                            </a>
                            <button
                              type="button"
                              className="p2-swap-btn"
                              onClick={() => {
                                swapPlanBIntoDay(day.day, pb, null);
                                setTab('stops');
                              }}
                            >
                              <IconSwap size={12} /> Add to Day {day.day}
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>

          <ProtoStopSheet
            open={editStop.open}
            dayNum={day.day}
            stop={editStop.stop}
            onClose={() => setEditStop({ open: false, stop: null })}
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
