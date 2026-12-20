import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  motion,
  AnimatePresence,
  Reorder,
  useMotionValue,
  useTransform,
  useDragControls,
  useReducedMotion,
  animate,
  type PanInfo,
} from 'framer-motion';
import { TripProvider, useTrip } from '../context/TripContext';
import type { TripDay, TripPart, TripStop } from '../types/trip';
import { getSunsetArcData, gmapsSearch, pluralize, wazeSearch } from '../utils/helpers';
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
import './hybrid.css';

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

function parseHmToMins(hm: string): number {
  const [h, m] = hm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 17 * 60 + 45;
  return h * 60 + m;
}

function formatMins12h(totalMins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function formatDaylightCountdown(minsLeft: number): {
  label: string;
  tone: 'calm' | 'golden' | 'dark';
} {
  if (minsLeft <= 0) {
    return { label: 'After dark · Avoid mountain roads', tone: 'dark' };
  }
  const h = Math.floor(minsLeft / 60);
  const m = minsLeft % 60;
  const text = h > 0 ? `${h}h ${m}m to sunset` : `${m}m to sunset`;
  if (minsLeft <= 75) {
    return { label: `Golden hour · ${text}`, tone: 'golden' };
  }
  return { label: `${text} · Daylight safe`, tone: 'calm' };
}

function getDayOfMonth(dateStr: string, fallback: number): string {
  const m = dateStr.match(/\d+/);
  return m ? m[0].padStart(2, '0') : String(fallback).padStart(2, '0');
}

const TIMELINE_START = 6 * 60; // 6:00 AM
const TIMELINE_END = 19 * 60 + 30; // 7:30 PM

/* ==================== MAIN HYBRID STAGE ==================== */
const HybridStage: React.FC = () => {
  const { state, toast, dismissToast } = useTrip();
  const prefersReduced = useReducedMotion();

  // Default to Day 6 (Western Highlands) so daylight awareness & leg card shine immediately
  const [selectedDayNum, setSelectedDayNum] = useState<number>(6);
  const [focusDayNum, setFocusDayNum] = useState<number | null>(null);

  // Daylight chronograph state (shared between main card & Focus Sheet Drive tab)
  const [simMode, setSimMode] = useState<'sim' | 'live'>('sim');
  const [simMins, setSimMins] = useState<number>(15 * 60 + 45); // 3:45 PM

  // FAB & overlay drawers
  const [fabOpen, setFabOpen] = useState(false);
  const [listsOpen, setListsOpen] = useState(false);
  const [planBOpen, setPlanBOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [quickAddStop, setQuickAddStop] = useState(false);

  const dialItemRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const passCardRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const selectedDay: TripDay = useMemo(
    () => state.itinerary.find((d) => d.day === selectedDayNum) || state.itinerary[0],
    [state.itinerary, selectedDayNum]
  );

  const activeLeg: TripPart = selectedDay.part;
  const legDays = useMemo(
    () => state.itinerary.filter((d) => d.part === activeLeg),
    [state.itinerary, activeLeg]
  );

  const focusDay = focusDayNum
    ? state.itinerary.find((d) => d.day === focusDayNum) || null
    : null;

  // Keep bottom date dial centered on the selected day
  useEffect(() => {
    const el = dialItemRefs.current[selectedDayNum];
    if (el) {
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedDayNum, prefersReduced]);

  // Daylight calculations for selectedDay
  const sunriseMins = parseHmToMins(selectedDay.sunrise);
  const sunsetMins = parseHmToMins(selectedDay.sunset);
  const liveArc = getSunsetArcData(selectedDay.sunset, selectedDay.sunrise);
  const liveSvMins = useMemo(() => {
    const now = new Date();
    const utcMins = now.getUTCHours() * 60 + now.getUTCMinutes();
    return (utcMins - 6 * 60 + 1440) % 1440;
  }, []);

  const currentMins = simMode === 'live' ? liveSvMins : simMins;
  const minsUntilSunset = sunsetMins - currentMins;
  const countdown = formatDaylightCountdown(minsUntilSunset);
  const daylightPct = Math.max(
    0,
    Math.min(100, ((currentMins - sunriseMins) / Math.max(1, sunsetMins - sunriseMins)) * 100)
  );

  const handleSelectLeg = (part: TripPart) => {
    const firstInLeg = state.itinerary.find((d) => d.part === part);
    if (firstInLeg) setSelectedDayNum(firstInLeg.day);
  };

  const handleDialClick = (dayNum: number) => {
    if (dayNum === selectedDayNum) {
      // Second tap on active date opens Focus Sheet right away
      setFocusDayNum(dayNum);
      return;
    }
    setSelectedDayNum(dayNum);
    // Smoothly bring the tapped pass into view on mobile
    window.setTimeout(() => {
      const card = passCardRefs.current[dayNum];
      if (card) {
        card.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'nearest',
        });
      }
    }, 60);
  };

  return (
    <div className="hy-root">
      {/* Minimalist Airy Sky-Paper Header */}
      <header className="hy-header">
        <div className="hy-header-left">
          <div className="hy-brand-row">
            <span className="hy-flag-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="hy-brand">El Salvador &apos;27</span>
          </div>
          <div className="hy-sub tabular">Jan 5–19 · Scrub date or tap any pass</div>
        </div>
        <button
          type="button"
          className="hy-sos-pill"
          onClick={() => setSosOpen(true)}
          aria-label="Emergency Quick-Dial SOS"
        >
          <IconSos size={13} /> SOS
        </button>
      </header>

      <main className="hy-main">
        {/* Tactile Passbook Leg Stack */}
        <section className="hy-leg-stack" aria-label="Trip legs">
          {LEG_CARDS.map((leg) => {
            const active = activeLeg === leg.part;
            const days = state.itinerary.filter((d) => d.part === leg.part);
            const done = days.reduce((n, d) => n + d.stops.filter((s) => s.done).length, 0);
            const total = days.reduce((n, d) => n + d.stops.length, 0);
            return (
              <button
                key={leg.part}
                type="button"
                className={`hy-leg-card tone-${leg.part} ${active ? 'active' : ''}`}
                onClick={() => handleSelectLeg(leg.part)}
                aria-pressed={active}
              >
                <div className="hy-leg-top tabular">
                  <span>
                    LEG {leg.num} · {leg.code}
                  </span>
                  <span>{leg.dates}</span>
                </div>
                <div className="hy-leg-row">
                  <div>
                    <div className="hy-leg-title">{leg.title}</div>
                    <div className="hy-leg-sub">{leg.sub}</div>
                  </div>
                  <div className="hy-leg-progress tabular">
                    {done}/{total}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Time-of-Day Daylight Chronograph Strip (from Concept E) */}
        <section
          className={`hy-sun-card tone-${countdown.tone}`}
          aria-label="Daylight remaining before sunset"
        >
          <div className="hy-sun-top">
            <div className="hy-sun-status">
              <IconSunset size={14} />
              <span className="tabular">{countdown.label}</span>
            </div>
            <div className="hy-mode-switch" role="group" aria-label="Daylight time mode">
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

          <div className="hy-sun-bar">
            <div className="hy-sun-fill" style={{ width: `${daylightPct}%` }} />
            <div className="hy-sun-golden-zone" aria-hidden="true" />
          </div>

          <div className="hy-sun-times tabular">
            <span>↑ {selectedDay.sunrise}</span>
            <span className="hy-sun-now">
              Day {String(selectedDay.day).padStart(2, '0')} ·{' '}
              {simMode === 'live' ? `SV ${liveArc.svTimeLabel}` : formatMins12h(simMins)}
            </span>
            <span>↓ {selectedDay.sunset}</span>
          </div>

          {simMode === 'sim' && (
            <div className="hy-sim-row">
              <label htmlFor="hy-daylight-scrub" className="hy-sim-label">
                Time of day
              </label>
              <input
                id="hy-daylight-scrub"
                type="range"
                min={TIMELINE_START}
                max={TIMELINE_END}
                step={15}
                value={simMins}
                onChange={(e) => setSimMins(Number(e.target.value))}
                className="hy-sim-range"
              />
            </div>
          )}
        </section>

        {/* Zero-Clutter Airy Paper Day Passes */}
        <section className="hy-day-section" aria-label="Day passes">
          <div className="hy-section-bar">
            <span className="hy-section-title">
              {LEG_CARDS.find((l) => l.part === activeLeg)?.title} · {legDays.length} passes
            </span>
            <span className="hy-section-hint">Tap pass to focus</span>
          </div>

          <div className="hy-pass-deck">
            {legDays.map((day) => {
              const isSelected = day.day === selectedDayNum;
              const done = day.stops.filter((s) => s.done).length;
              const total = day.stops.length;
              const sun = getSunsetArcData(day.sunset, day.sunrise);
              const dom = getDayOfMonth(day.date, day.day);

              return (
                <button
                  key={day.day}
                  ref={(el) => {
                    passCardRefs.current[day.day] = el;
                  }}
                  type="button"
                  className={`hy-day-pass tone-${day.part} ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedDayNum(day.day);
                    setFocusDayNum(day.day);
                  }}
                >
                  <div className="hy-pass-stripe" />
                  <div className="hy-pass-watermark tabular" aria-hidden="true">
                    {dom}
                  </div>
                  <div className="hy-pass-inner">
                    <div className="hy-pass-top tabular">
                      <span className="hy-pass-day">
                        DAY {String(day.day).padStart(2, '0')} · {day.dow.toUpperCase()},{' '}
                        {day.date.toUpperCase()}
                      </span>
                      <span className="hy-pass-sunset">
                        <IconSunset size={11} /> {sun.sunsetLabel}
                      </span>
                    </div>
                    <div className="hy-pass-title">{day.title}</div>
                    <div className="hy-pass-foot tabular">
                      <span className="hy-pass-place">{day.overnight}</span>
                      <span>·</span>
                      <span>{day.driving || 'Local'}</span>
                      <span className="hy-pass-count">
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

      {/* Thumb-Zone Single + FAB Menu (from Concept F, gracefully above the Date Scrubber) */}
      <div className="hy-fab-container">
        <AnimatePresence>
          {fabOpen && (
            <motion.div
              className="hy-fab-menu"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.95 }}
              transition={{ type: 'spring', duration: 0.25, bounce: 0 }}
            >
              <button
                type="button"
                className="hy-fab-item"
                onClick={() => {
                  setFabOpen(false);
                  setMapOpen(true);
                }}
              >
                <IconCompass size={14} /> Route Map
              </button>
              <button
                type="button"
                className="hy-fab-item"
                onClick={() => {
                  setFabOpen(false);
                  setPlanBOpen(true);
                }}
              >
                <IconSwap size={14} /> Plan B · Day {selectedDay.day} ({selectedDay.planB.length})
              </button>
              <button
                type="button"
                className="hy-fab-item"
                onClick={() => {
                  setFabOpen(false);
                  setListsOpen(true);
                }}
              >
                <IconLists size={14} /> Checklists
              </button>
              <button
                type="button"
                className="hy-fab-item primary"
                onClick={() => {
                  setFabOpen(false);
                  setQuickAddStop(true);
                }}
              >
                <IconPlus size={14} /> Add Stop · Day {selectedDay.day}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          className={`hy-fab-btn ${fabOpen ? 'open' : ''}`}
          onClick={() => setFabOpen((v) => !v)}
          aria-expanded={fabOpen}
          aria-label={fabOpen ? 'Close quick menu' : 'Open quick menu'}
        >
          {fabOpen ? <IconClose size={19} /> : <IconPlus size={20} />}
        </button>
      </div>

      {/* One-Handed Bottom Thumb Date Dial Scrubber (Jan 5–19, from Concept E) */}
      <footer className="hy-dial-dock" aria-label="One-handed date scrubber Jan 5 to 19">
        <div className="hy-dial-pointer" aria-hidden="true" />
        <div className="hy-dial-track">
          {state.itinerary.map((d) => {
            const active = d.day === selectedDayNum;
            const shortDate = d.date.replace('Jan ', '');
            return (
              <button
                key={d.day}
                ref={(el) => {
                  dialItemRefs.current[d.day] = el;
                }}
                type="button"
                className={`hy-dial-tick tone-${d.part} ${active ? 'active' : ''}`}
                onClick={() => handleDialClick(d.day)}
                aria-pressed={active}
                aria-label={`Day ${d.day}, ${d.dow} ${d.date}: ${d.title}`}
              >
                <span className="hy-dial-dow">{d.dow}</span>
                <span className="hy-dial-num tabular">{shortDate}</span>
                <span className="hy-dial-notch" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </footer>

      {/* Full-Screen Pull-Down Focus Sheet (from Concept D) */}
      <HybridFocusSheet
        day={focusDay}
        onClose={() => setFocusDayNum(null)}
        onChangeDay={(n) => {
          setSelectedDayNum(n);
          setFocusDayNum(n);
        }}
        totalDays={state.itinerary.length}
        simMode={simMode}
        simMins={simMins}
        onSimModeChange={setSimMode}
        onSimMinsChange={setSimMins}
      />

      {/* Shared Overlay Drawers */}
      <ProtoListsSheet open={listsOpen} onClose={() => setListsOpen(false)} />
      <ProtoPlanBSheet open={planBOpen} onClose={() => setPlanBOpen(false)} dayObj={selectedDay} />
      <SosSheet open={sosOpen} onClose={() => setSosOpen(false)} />
      <BottomSheet
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        title="El Salvador Route Map"
        subtitle="Tap any pin to jump directly to that day's pass"
      >
        <ElSalvadorMap
          onJumpToDay={(dNum) => {
            setMapOpen(false);
            setSelectedDayNum(dNum);
            setFocusDayNum(dNum);
          }}
        />
      </BottomSheet>
      {quickAddStop && (
        <ProtoStopSheet
          open={true}
          dayNum={selectedDay.day}
          stop={null}
          onClose={() => setQuickAddStop(false)}
        />
      )}

      {/* Shared Toast */}
      {toast && (
        <div
          className="toast"
          style={{ transform: 'translateX(-50%)' }}
          role="status"
          aria-live="polite"
        >
          <span className="toast-dot" />
          <span className="toast-msg">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              className="toast-undo-btn"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
            >
              {toast.undoLabel || 'Undo'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ==================== FULL-SCREEN SPATIAL FOCUS SHEET (1:1 PULL-DOWN) ==================== */
const HybridFocusSheet: React.FC<{
  day: TripDay | null;
  onClose: () => void;
  onChangeDay: (n: number) => void;
  totalDays: number;
  simMode: 'sim' | 'live';
  simMins: number;
  onSimModeChange: (m: 'sim' | 'live') => void;
  onSimMinsChange: (m: number) => void;
}> = ({
  day,
  onClose,
  onChangeDay,
  totalDays,
  simMode,
  simMins,
  onSimModeChange,
  onSimMinsChange,
}) => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    reorderStops,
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

  // Daylight math for the active focus day
  const sunriseMins = day ? parseHmToMins(day.sunrise) : 382;
  const sunsetMins = day ? parseHmToMins(day.sunset) : 1065;
  const liveArc = day ? getSunsetArcData(day.sunset, day.sunrise) : null;
  const now = new Date();
  const liveSvMins = (now.getUTCHours() * 60 + now.getUTCMinutes() - 6 * 60 + 1440) % 1440;
  const curMins = simMode === 'live' ? liveSvMins : simMins;
  const countdown = formatDaylightCountdown(sunsetMins - curMins);
  const daylightPct = Math.max(
    0,
    Math.min(100, ((curMins - sunriseMins) / Math.max(1, sunsetMins - sunriseMins)) * 100)
  );

  return createPortal(
    <AnimatePresence>
      {day && (
        <motion.div
          className="hy-focus-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Day ${day.day} focus view`}
        >
          <motion.div
            className="hy-focus-scrim"
            style={{ opacity: scrimOpacity }}
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            className={`hy-focus-sheet tone-${day.part}`}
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
              className="hy-focus-band"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                dragControls.start(e);
              }}
            >
              <div className="hy-focus-handle" />
              <div className="hy-focus-band-top">
                <span className="hy-focus-k tabular">
                  DAY {String(day.day).padStart(2, '0')} · {day.dow.toUpperCase()}{' '}
                  {day.date.toUpperCase()}
                </span>
                <div className="hy-focus-band-btns">
                  <button
                    type="button"
                    className="hy-band-nav"
                    disabled={day.day <= 1}
                    onClick={() => onChangeDay(day.day - 1)}
                    aria-label="Previous day"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="hy-band-nav"
                    disabled={day.day >= totalDays}
                    onClick={() => onChangeDay(day.day + 1)}
                    aria-label="Next day"
                  >
                    ›
                  </button>
                  <button
                    type="button"
                    className="hy-band-close"
                    onClick={onClose}
                    aria-label="Return to stack"
                  >
                    <IconClose size={14} />
                  </button>
                </div>
              </div>
              <h2 className="hy-focus-title">{day.title}</h2>
              <div className="hy-focus-meta tabular">
                <span>{day.overnight}</span>
                <span>·</span>
                <span>{day.driving || 'Local'}</span>
                <span>·</span>
                <span>↓ {day.sunset}</span>
              </div>
            </div>

            {/* Segmented Control (Stops | Drive | Notes | Plan B) */}
            <div className="hy-seg-wrap">
              <div className="hy-seg" role="tablist">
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
                    className={`hy-seg-btn ${tab === k ? 'active' : ''}`}
                    onClick={() => setTab(k)}
                  >
                    {tab === k && (
                      <motion.span
                        layoutId="hy-focus-seg-pill"
                        className="hy-seg-pill"
                        transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
                      />
                    )}
                    <span className="hy-seg-lbl">{lbl}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Spacious Focus Body */}
            <div className="hy-focus-body">
              {tab === 'stops' && (
                <div className="hy-stops-list">
                  <div className="hy-body-head">
                    <div>
                      <div className="hy-body-sub tabular">
                        {day.stops.filter((s) => s.done).length} of {day.stops.length} completed ·{' '}
                        {countdown.label}
                      </div>
                      {day.stops.length > 1 && (
                        <div className="hy-reorder-hint">Press &amp; hold any card to reorder</div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="hy-add-btn"
                      onClick={() => setEditStop({ open: true, stop: null })}
                    >
                      <IconPlus size={12} /> Stop
                    </button>
                  </div>

                  <Reorder.Group
                    as="div"
                    axis="y"
                    values={day.stops}
                    onReorder={(next) => reorderStops(day.day, next)}
                    className="hy-stops-reorder"
                  >
                    {day.stops.map((st) => (
                      <HoldReorderStopCard
                        key={st.id}
                        stop={st}
                        onToggleDone={() => toggleStopDone(day.day, st.id)}
                        onEdit={() => setEditStop({ open: true, stop: st })}
                        onSelectOption={(optId) =>
                          selectStopOption(
                            day.day,
                            st.id,
                            st.selectedOption === optId ? null : optId
                          )
                        }
                      />
                    ))}
                  </Reorder.Group>
                </div>
              )}

              {tab === 'drive' && (
                <div className="hy-drive-pane">
                  {/* Live/Scrubbable Daylight Chronograph inside Drive tab */}
                  <div className={`hy-sun-card tone-${countdown.tone}`}>
                    <div className="hy-sun-top">
                      <div className="hy-sun-status">
                        <IconSunset size={14} />
                        <span className="tabular">{countdown.label}</span>
                      </div>
                      <div className="hy-mode-switch" role="group" aria-label="Time mode">
                        <button
                          type="button"
                          className={simMode === 'sim' ? 'active' : ''}
                          onClick={() => onSimModeChange('sim')}
                        >
                          Scrub
                        </button>
                        <button
                          type="button"
                          className={simMode === 'live' ? 'active' : ''}
                          onClick={() => onSimModeChange('live')}
                        >
                          Live SV
                        </button>
                      </div>
                    </div>
                    <div className="hy-sun-bar">
                      <div className="hy-sun-fill" style={{ width: `${daylightPct}%` }} />
                      <div className="hy-sun-golden-zone" aria-hidden="true" />
                    </div>
                    <div className="hy-sun-times tabular">
                      <span>↑ {day.sunrise}</span>
                      <span className="hy-sun-now">
                        {simMode === 'live' && liveArc
                          ? `SV ${liveArc.svTimeLabel}`
                          : formatMins12h(simMins)}
                      </span>
                      <span>↓ {day.sunset}</span>
                    </div>
                    {simMode === 'sim' && (
                      <div className="hy-sim-row">
                        <label htmlFor="hy-focus-scrub" className="hy-sim-label">
                          Time of day
                        </label>
                        <input
                          id="hy-focus-scrub"
                          type="range"
                          min={TIMELINE_START}
                          max={TIMELINE_END}
                          step={15}
                          value={simMins}
                          onChange={(e) => onSimMinsChange(Number(e.target.value))}
                          className="hy-sim-range"
                        />
                      </div>
                    )}
                  </div>

                  <div className="hy-drive-card">
                    <div className="hy-drive-k">Avis Rental · SAL Airport</div>
                    <div className="hy-drive-v">{state.logistics.carLocation}</div>
                    <div className="hy-drive-n">{state.logistics.carNotes}</div>
                  </div>
                  {relatedLegs.map((leg) => (
                    <div key={leg.id} className="hy-drive-card">
                      <div className="hy-drive-k">{leg.stage}</div>
                      <div className="hy-drive-v">{leg.name}</div>
                      {leg.driveToNext && (
                        <div className="hy-drive-pill tabular">
                          <IconCar size={12} /> Next: {leg.driveToNext}
                        </div>
                      )}
                      <div className="hy-drive-n">{leg.note}</div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'notes' && (
                <div className="hy-notes-pane">
                  <div className="hy-body-sub">Day {day.day} offline field journal (auto-saved)</div>
                  <textarea
                    key={day.day}
                    className="hy-textarea"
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
                <div className="hy-planb-pane">
                  {addingPb ? (
                    <form
                      className="hy-pb-form"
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
                        className="hy-input"
                        value={pbTitle}
                        onChange={(e) => setPbTitle(e.target.value)}
                        placeholder="Backup place title"
                        required
                      />
                      <input
                        type="text"
                        className="hy-input"
                        value={pbTag}
                        onChange={(e) => setPbTag(e.target.value)}
                        placeholder="Trigger tag (e.g. Rain, Traffic)"
                      />
                      <textarea
                        className="hy-textarea sm"
                        value={pbNote}
                        onChange={(e) => setPbNote(e.target.value)}
                        placeholder="Why this backup works..."
                      />
                      <div className="hy-pb-form-actions">
                        <button
                          type="button"
                          className="hy-add-btn"
                          onClick={() => setAddingPb(false)}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="hy-swap-btn">
                          Save backup
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="hy-body-head">
                        <span className="hy-body-sub">
                          {pluralize(day.planB.length, 'backup')} ready
                        </span>
                        <button
                          type="button"
                          className="hy-add-btn"
                          onClick={() => setAddingPb(true)}
                        >
                          <IconPlus size={12} /> Add backup
                        </button>
                      </div>
                      {day.planB.map((pb) => (
                        <div key={pb.id} className="hy-stop-card">
                          <div className="hy-stop-top">
                            <span className="hy-pb-tag">
                              <IconBolt size={11} /> {pb.tag || 'Backup'}
                            </span>
                            <button
                              type="button"
                              className="hy-edit-icon"
                              onClick={() => deletePlanB(day.day, pb.id)}
                              aria-label="Delete backup"
                            >
                              <IconClose size={13} />
                            </button>
                          </div>
                          <div className="hy-stop-title">{pb.title}</div>
                          {pb.note && <div className="hy-stop-notes">{pb.note}</div>}
                          <div className="hy-pb-foot">
                            <a
                              href={wazeSearch(pb.q || pb.title)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <IconNavArrow size={12} /> Waze
                            </a>
                            <button
                              type="button"
                              className="hy-swap-btn"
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

/* ==================== PRESS-AND-HOLD DRAGGABLE STOP CARD ==================== */
const HoldReorderStopCard: React.FC<{
  stop: TripStop;
  onToggleDone: () => void;
  onEdit: () => void;
  onSelectOption: (optId: 'A' | 'B') => void;
}> = ({ stop, onToggleDone, onEdit, onSelectOption }) => {
  const dragControls = useDragControls();
  const prefersReduced = useReducedMotion();
  const [isLifted, setIsLifted] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const clearHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => () => clearHold(), []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore direct taps on buttons, links, or interactive controls
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    clearHold();
    startPosRef.current = { x: e.clientX, y: e.clientY };
    const nativeEv = e.nativeEvent;

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(12);
        } catch {
          // ignore unsupported haptics
        }
      }
      setIsLifted(true);
      dragControls.start(nativeEv);
    }, 230);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!holdTimerRef.current || !startPosRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    // Cancel hold immediately if user is scrolling vertically
    if (dx > 10 || dy > 10) {
      clearHold();
    }
  };

  const handlePointerEnd = () => {
    clearHold();
  };

  const hasOpts = Array.isArray(stop.options) && stop.options.length === 2;

  return (
    <Reorder.Item
      as="div"
      value={stop}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={() => {
        clearHold();
        setIsLifted(false);
      }}
      layout="position"
      animate={
        isLifted && !prefersReduced
          ? { scale: 1.025, zIndex: 20 }
          : { scale: 1, zIndex: 1 }
      }
      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
      className={`hy-stop-card ${stop.done ? 'done' : ''} ${isLifted ? 'lifted' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onContextMenu={(e) => {
        if (isLifted) e.preventDefault();
      }}
    >
      <div className="hy-stop-top">
        <button
          type="button"
          className={`hy-chk ${stop.done ? 'checked' : ''}`}
          onClick={onToggleDone}
          aria-label={`Toggle ${stop.title}`}
        >
          {stop.done && <IconCheck size={12} />}
        </button>
        <div className="hy-stop-time tabular">
          {stop.time || 'Flexible'}
          {stop.drive ? ` · ${stop.drive}` : ''}
        </div>
        <button
          type="button"
          className="hy-edit-icon"
          onClick={onEdit}
          aria-label={`Edit ${stop.title}`}
        >
          <IconEdit size={13} />
        </button>
      </div>
      <div className="hy-stop-title">{stop.title}</div>
      {stop.notes && !hasOpts && <div className="hy-stop-notes">{stop.notes}</div>}

      {hasOpts && stop.options && (
        <div className="hy-opts">
          {stop.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`hy-opt ${stop.selectedOption === opt.id ? 'selected' : ''}`}
              onClick={() => onSelectOption(opt.id)}
            >
              <div className="hy-opt-k">
                Option {opt.id} · {opt.badge}
                {stop.selectedOption === opt.id ? ' ✓' : ''}
              </div>
              <div className="hy-opt-t">{opt.title}</div>
              <div className="hy-opt-n">{opt.notes}</div>
            </button>
          ))}
        </div>
      )}

      <div className="hy-stop-links">
        <a
          href={gmapsSearch(stop.gmaps || stop.title)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconPin size={12} /> Google Maps
        </a>
        <a
          href={wazeSearch(stop.waze || stop.title)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconNavArrow size={12} /> Waze
        </a>
      </div>
    </Reorder.Item>
  );
};

export const HybridApp: React.FC = () => (
  <TripProvider>
    <HybridStage />
  </TripProvider>
);
