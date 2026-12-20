import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTrip } from '../../context/TripContext';
import { PART_META } from '../../data/defaultTripData';
import type { PlanBItem, TripDay, TripPart, TripStop } from '../../types/trip';
import { gmapsSearch, pluralize, wazeSearch } from '../../utils/helpers';
import { RegionHeroArt } from '../art/RegionHeroArt';
import { SunArcWidget } from '../widgets/SunArcWidget';
import { TripCommandBar } from '../widgets/TripCommandBar';
import { BottomSheet } from '../widgets/BottomSheet';
import {
  getTagIcon,
  IconBases,
  IconBolt,
  IconCar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconClose,
  IconEdit,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSplit,
  IconSwap,
  IconUsers,
} from '../icons/CustomIcons';

interface ItineraryTabProps {
  activeDay: number;
  setActiveDay: (day: number) => void;
  previewLiveDay: number | null;
  setPreviewLiveDay: (day: number | null) => void;
  onOpenPretripList: () => void;
}

const PART_FILTERS: { key: 'all' | TripPart; label: string }[] = [
  { key: 'all', label: 'All (15d)' },
  { key: 'p1', label: 'Part 1: San Salvador' },
  { key: 'p2', label: 'Part 2: West & Lake' },
  { key: 'p3', label: 'Part 3: Coast' },
];

export const ItineraryTab: React.FC<ItineraryTabProps> = ({
  activeDay,
  setActiveDay,
  previewLiveDay,
  setPreviewLiveDay,
  onOpenPretripList,
}) => {
  const {
    state,
    showToast,
    toggleStopDone,
    selectStopOption,
    moveStop,
    upsertStop,
    deleteStop,
    updateDayMeta,
    upsertPlanB,
    deletePlanB,
    swapPlanBIntoDay,
  } = useTrip();

  const [partFilter, setPartFilter] = useState<'all' | TripPart>('all');
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const dayStripRef = useRef<HTMLDivElement | null>(null);

  const [editDayOpen, setEditDayOpen] = useState(false);
  const [stopSheetState, setStopSheetState] = useState<{ open: boolean; stop: TripStop | null }>({
    open: false,
    stop: null,
  });
  const [planBSheetOpen, setPlanBSheetOpen] = useState(false);
  const [planBEditState, setPlanBEditState] = useState<{ open: boolean; item: PlanBItem | null }>({
    open: false,
    item: null,
  });
  const [swapPickerItem, setSwapPickerItem] = useState<PlanBItem | null>(null);

  const filteredDays =
    partFilter === 'all' ? state.itinerary : state.itinerary.filter((d) => d.part === partFilter);

  const dayObj: TripDay =
    filteredDays.find((d) => d.day === activeDay) || filteredDays[0] || state.itinerary[0];
  const currentIdx = filteredDays.findIndex((d) => d.day === dayObj.day);

  useEffect(() => {
    if (dayObj.day !== activeDay) setActiveDay(dayObj.day);
  }, [dayObj.day, activeDay, setActiveDay]);

  useEffect(() => {
    document.documentElement.setAttribute('data-part', dayObj.part);
  }, [dayObj.part]);

  useEffect(() => {
    const el = dayStripRef.current?.querySelector(`[data-day-pill="${dayObj.day}"]`) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [dayObj.day, partFilter]);

  const goToDayIndex = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= filteredDays.length) return;
    setActiveDay(filteredDays[nextIdx].day);
  };

  const jumpToAnyDay = (targetDay: number) => {
    if (partFilter !== 'all' && !filteredDays.some((d) => d.day === targetDay)) {
      setPartFilter('all');
    }
    setActiveDay(targetDay);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      if (dx < 0 && currentIdx < filteredDays.length - 1) goToDayIndex(currentIdx + 1);
      else if (dx > 0 && currentIdx > 0) goToDayIndex(currentIdx - 1);
    }
  };

  const partInfo = PART_META[dayObj.part];
  const doneCount = dayObj.stops.filter((s) => s.done).length;
  const totalStops = dayObj.stops.length;
  const dayPct = totalStops ? Math.round((doneCount / totalStops) * 100) : 0;

  return (
    <div className="itinerary-tab">
      {/* Sticky Part Filter + Native Scroll-Snap Horizontal Day Strip (Jan 5–19) */}
      <div className="sticky-itinerary-bar">
        <div className="part-filter-strip" role="tablist" aria-label="Filter by trip part">
          {PART_FILTERS.map((f) => {
            const active = partFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`part-chip ${active ? 'active' : ''}`}
                onClick={() => {
                  setPartFilter(f.key);
                  if (f.key !== 'all') {
                    const firstInPart = state.itinerary.find((d) => d.part === f.key);
                    if (firstInPart && dayObj.part !== f.key) setActiveDay(firstInPart.day);
                  }
                }}
              >
                {active && (
                  <motion.span
                    layoutId="part-filter-pill"
                    className="part-chip-bg"
                    transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
                  />
                )}
                <span className="part-chip-label">{f.label}</span>
              </button>
            );
          })}
        </div>

        <div className="day-strip" ref={dayStripRef}>
          {filteredDays.map((d) => {
            const isActive = d.day === dayObj.day;
            const dTotal = d.stops.length;
            const dDone = d.stops.filter((s) => s.done).length;
            const isComplete = dTotal > 0 && dDone === dTotal;
            return (
              <button
                key={d.day}
                type="button"
                data-day-pill={d.day}
                className={`day-pill ${isActive ? 'active' : ''} ${isComplete ? 'complete' : ''}`}
                onClick={() => setActiveDay(d.day)}
              >
                <div className="dp-top">
                  <span className={`dp-dot dot-${d.part}`} />
                  <span className="dp-num tabular">D{d.day}</span>
                  {isComplete && (
                    <span className="dp-check" aria-label="Completed">
                      <IconCheck size={10} />
                    </span>
                  )}
                </div>
                <span className="dp-date">{d.date}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Day Content (Instant switching, zero layout collapse CLS) */}
      <div className="panel-pad" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <TripCommandBar
          activeDay={dayObj.day}
          previewLiveDay={previewLiveDay}
          onSetPreviewLiveDay={setPreviewLiveDay}
          onJumpToDay={jumpToAnyDay}
          onOpenPretripList={onOpenPretripList}
        />

        {/* Atmospheric Regional Hero Card */}
        <div className="bento-hero-card">
          <RegionHeroArt part={dayObj.part} />
          <div className="bento-hero-content">
            <div className="bento-hero-top">
              <span className="part-badge-pill">{partInfo.label}</span>
              <button
                type="button"
                className="btn-glass xs"
                onClick={() => setEditDayOpen(true)}
              >
                <IconEdit size={12} /> Edit day
              </button>
            </div>
            <h1 className="day-main-title">
              Day {dayObj.day}: {dayObj.title}
            </h1>
            <div className="day-sub-date tabular">
              {dayObj.dow}, {dayObj.date}, 2027 · {pluralize(totalStops, 'stop')}
              {doneCount > 0 && (
                <span className="day-done-tag">
                  {' '}
                  · {doneCount}/{totalStops} done
                </span>
              )}
            </div>

            <div className="day-progress-wrap">
              <div className="day-progress-track">
                <div className="day-progress-fill" style={{ width: `${dayPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* 3 Bento Metadata Tiles */}
        <div className="bento-stats-3">
          <div className="bento-stat">
            <div className="bs-k">
              <IconBases size={12} /> Overnight
            </div>
            <div className="bs-v">{dayObj.overnight || 'TBD'}</div>
          </div>
          <div className="bento-stat">
            <div className="bs-k">
              <IconCar size={12} /> Driving
            </div>
            <div className="bs-v">{dayObj.driving || 'Local'}</div>
          </div>
          <div className="bento-stat">
            <div className="bs-k">
              <IconUsers size={12} /> Crew
            </div>
            <div className="bs-v">{dayObj.travelers || 'Solo'}</div>
          </div>
        </div>

        {/* Verified Mid-January 2027 Golden-Hour Sun Arc */}
        <SunArcWidget
          dateLabel={dayObj.date}
          sunriseHHMM={dayObj.sunrise}
          sunsetHHMM={dayObj.sunset}
        />

        {/* One-Tap Plan B Swap Drawer Trigger */}
        <button
          type="button"
          className="planb-btn"
          onClick={() => setPlanBSheetOpen(true)}
        >
          <span className="planb-btn-left">
            <span className="planb-icon-badge">
              <IconBolt size={14} />
            </span>
            <span>Too tired, windy, or traffic? Swap Plan B</span>
          </span>
          <span className="planb-count tabular">{pluralize(dayObj.planB.length, 'backup')} ›</span>
        </button>

        {/* Day Navigation + Add Stop */}
        <div className="action-bar">
          <div className="day-nav-group">
            <button
              type="button"
              className="btn-glass sm"
              disabled={currentIdx <= 0}
              onClick={() => goToDayIndex(currentIdx - 1)}
            >
              <IconChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="btn-glass sm"
              disabled={currentIdx >= filteredDays.length - 1}
              onClick={() => goToDayIndex(currentIdx + 1)}
            >
              Next <IconChevronRight size={14} />
            </button>
          </div>
          <button
            type="button"
            className="btn-accent sm"
            onClick={() => setStopSheetState({ open: true, stop: null })}
          >
            <IconPlus size={14} /> Add stop
          </button>
        </div>

        {/* Checkable Stop Cards + Option A/B Decision Cards */}
        <div className="stops-list">
          {dayObj.stops.length === 0 ? (
            <div className="glass-card empty-state">
              No stops yet for Day {dayObj.day}. Tap <strong>+ Add stop</strong> above to add one.
            </div>
          ) : (
            dayObj.stops.map((stop, idx) => (
              <StopCard
                key={stop.id}
                stop={stop}
                index={idx}
                total={dayObj.stops.length}
                onToggleDone={() => toggleStopDone(dayObj.day, stop.id)}
                onSelectOption={(choice) => selectStopOption(dayObj.day, stop.id, choice)}
                onMoveUp={() => moveStop(dayObj.day, idx, -1)}
                onMoveDown={() => moveStop(dayObj.day, idx, 1)}
                onEdit={() => setStopSheetState({ open: true, stop })}
                onDelete={() => deleteStop(dayObj.day, stop.id)}
              />
            ))
          )}
        </div>

        <DayNotesCard
          dayNum={dayObj.day}
          notes={dayObj.notes}
          onSave={(notes) => {
            updateDayMeta(dayObj.day, { notes });
            showToast('Note saved offline');
          }}
        />
      </div>

      {/* Edit Day Sheet */}
      <EditDaySheet
        open={editDayOpen}
        dayObj={dayObj}
        onClose={() => setEditDayOpen(false)}
        onSave={(patch) => {
          updateDayMeta(dayObj.day, patch);
          showToast('Day updated');
          setEditDayOpen(false);
        }}
      />

      {/* Add / Edit Stop Sheet */}
      <StopFormSheet
        open={stopSheetState.open}
        dayNum={dayObj.day}
        stop={stopSheetState.stop}
        onClose={() => setStopSheetState({ open: false, stop: null })}
        onSave={(payload, isEdit) => {
          upsertStop(dayObj.day, payload, isEdit);
          setStopSheetState({ open: false, stop: null });
        }}
        onDelete={(stopId) => {
          deleteStop(dayObj.day, stopId);
          setStopSheetState({ open: false, stop: null });
        }}
      />

      {/* Editable One-Tap Plan B Swap Drawer */}
      <BottomSheet
        open={planBSheetOpen}
        title={`Plan B · Day ${dayObj.day}`}
        subtitle={`Pre-vetted backups for ${dayObj.overnight} — swap directly into today's schedule.`}
        onClose={() => {
          setPlanBSheetOpen(false);
          setSwapPickerItem(null);
        }}
      >
        {swapPickerItem ? (
          <div className="swap-picker">
            <div className="swap-picker-banner">
              <div className="swap-picker-k">Swapping in Plan B</div>
              <div className="swap-picker-title">{swapPickerItem.title}</div>
              {swapPickerItem.note && <div className="swap-picker-note">{swapPickerItem.note}</div>}
            </div>

            <div className="form-group">
              <label>Choose how to add it to Day {dayObj.day}</label>
              <div className="stack-xs">
                <button
                  type="button"
                  className="swap-target-btn add-new"
                  onClick={() => {
                    swapPlanBIntoDay(dayObj.day, swapPickerItem, null);
                    setSwapPickerItem(null);
                    setPlanBSheetOpen(false);
                  }}
                >
                  <span className="swap-target-badge">Add new</span>
                  <span className="swap-target-title">Append as an extra stop on Day {dayObj.day}</span>
                </button>

                {dayObj.stops.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className="swap-target-btn"
                    onClick={() => {
                      swapPlanBIntoDay(dayObj.day, swapPickerItem, st.id);
                      setSwapPickerItem(null);
                      setPlanBSheetOpen(false);
                    }}
                  >
                    <span className="swap-target-badge replace">Replace</span>
                    <span className="swap-target-meta">
                      <span className="swap-target-title">{st.title}</span>
                      <span className="swap-target-time tabular">{st.time || 'Flexible'}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sheet-actions">
              <button
                type="button"
                className="btn-sheet-cancel"
                onClick={() => setSwapPickerItem(null)}
              >
                Back to Plan B list
              </button>
            </div>
          </div>
        ) : (
          <>
            {dayObj.planB.length === 0 ? (
              <div className="empty-state">
                No Plan B backups yet for Day {dayObj.day}. Tap <strong>+ Add backup</strong> below.
              </div>
            ) : (
              <div className="stack-sm">
                {dayObj.planB.map((pb) => (
                  <div key={pb.id} className="planb-card">
                    <div className="planb-head">
                      <div className="min-w-0">
                        {pb.tag && <span className="pill pill-tag">{pb.tag}</span>}
                        <div className="planb-card-title">{pb.title}</div>
                      </div>
                      <div className="stop-controls">
                        <button
                          type="button"
                          className="ctrl-btn"
                          onClick={() => {
                            setPlanBSheetOpen(false);
                            setPlanBEditState({ open: true, item: pb });
                          }}
                          aria-label={`Edit ${pb.title}`}
                        >
                          <IconEdit size={12} />
                        </button>
                        <button
                          type="button"
                          className="ctrl-btn del"
                          onClick={() => deletePlanB(dayObj.day, pb.id)}
                          aria-label={`Delete ${pb.title}`}
                        >
                          <IconClose size={13} />
                        </button>
                      </div>
                    </div>
                    {pb.note && <div className="stop-notes compact">{pb.note}</div>}
                    <div className="planb-footer">
                      <div className="map-row">
                        <a
                          className="map-btn map-btn-g"
                          href={gmapsSearch(pb.q || `${pb.title}, El Salvador`)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <IconPin size={12} /> Maps
                        </a>
                        <a
                          className="map-btn map-btn-w"
                          href={wazeSearch(pb.q || `${pb.title}, El Salvador`)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <IconNavArrow size={12} /> Waze
                        </a>
                      </div>
                      <button
                        type="button"
                        className="btn-swap-in"
                        onClick={() => setSwapPickerItem(pb)}
                      >
                        <IconSwap size={13} /> Swap into day
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="sheet-actions">
              <button
                type="button"
                className="btn-sheet-cancel"
                onClick={() => setPlanBSheetOpen(false)}
              >
                Done
              </button>
              <button
                type="button"
                className="btn-sheet-save"
                onClick={() => {
                  setPlanBSheetOpen(false);
                  setPlanBEditState({ open: true, item: null });
                }}
              >
                + Add backup
              </button>
            </div>
          </>
        )}
      </BottomSheet>

      <PlanBFormSheet
        open={planBEditState.open}
        dayNum={dayObj.day}
        item={planBEditState.item}
        onClose={() => {
          setPlanBEditState({ open: false, item: null });
          setPlanBSheetOpen(true);
        }}
        onSave={(payload, isEdit) => {
          upsertPlanB(dayObj.day, payload, isEdit);
          setPlanBEditState({ open: false, item: null });
          setPlanBSheetOpen(true);
        }}
      />
    </div>
  );
};

/* ==================== CHECKABLE STOP CARD ==================== */
interface StopCardProps {
  stop: TripStop;
  index: number;
  total: number;
  onToggleDone: () => void;
  onSelectOption: (choice: 'A' | 'B' | null) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const StopCard: React.FC<StopCardProps> = ({
  stop,
  index,
  total,
  onToggleDone,
  onSelectOption,
  onMoveUp,
  onMoveDown,
  onEdit,
  onDelete,
}) => {
  const hasOptions = Array.isArray(stop.options) && stop.options.length === 2;
  const chosenOpt =
    hasOptions && stop.selectedOption
      ? stop.options!.find((o) => o.id === stop.selectedOption)
      : null;
  const otherOpt =
    hasOptions && stop.selectedOption
      ? stop.options!.find((o) => o.id !== stop.selectedOption)
      : null;

  const activeMapsQuery = chosenOpt ? chosenOpt.gmaps : stop.gmaps || stop.title;
  const activeWazeQuery = chosenOpt ? chosenOpt.waze : stop.waze || stop.gmaps || stop.title;

  return (
    <article
      className={`stop-card ${stop.done ? 'done' : ''} ${stop.isPlanB ? 'planb-swapped' : ''}`}
    >
      <div className="stop-top">
        <div className="stop-top-left">
          <button
            type="button"
            className={`stop-check-btn ${stop.done ? 'checked' : ''}`}
            onClick={onToggleDone}
            aria-label={stop.done ? `Mark "${stop.title}" not done` : `Mark "${stop.title}" completed`}
          >
            {stop.done && <IconCheck size={13} />}
          </button>

          <div className="stop-badges">
            {stop.time && <span className="pill pill-time tabular">{stop.time}</span>}
            {stop.drive && (
              <span className="pill pill-drive">
                <IconCar size={11} /> {stop.drive}
              </span>
            )}
            {stop.tag && (
              <span className={`pill ${stop.isPlanB ? 'pill-planb' : 'pill-tag'}`}>
                {getTagIcon(stop.tag)}
                {stop.tag}
              </span>
            )}
          </div>
        </div>

        <div className="stop-controls">
          <button
            type="button"
            className="ctrl-btn"
            disabled={index === 0}
            onClick={onMoveUp}
            aria-label="Move stop up"
          >
            <IconChevronUp size={13} />
          </button>
          <button
            type="button"
            className="ctrl-btn"
            disabled={index === total - 1}
            onClick={onMoveDown}
            aria-label="Move stop down"
          >
            <IconChevronDown size={13} />
          </button>
          <button type="button" className="ctrl-btn" onClick={onEdit} aria-label="Edit stop">
            <IconEdit size={12} />
          </button>
          <button type="button" className="ctrl-btn del" onClick={onDelete} aria-label="Delete stop">
            <IconClose size={13} />
          </button>
        </div>
      </div>

      <h2 className="stop-title">{stop.title}</h2>
      {stop.notes && !hasOptions && <div className="stop-notes">{stop.notes}</div>}

      {hasOptions && stop.options && (
        <div className="option-split-wrap">
          {!chosenOpt ? (
            <>
              <div className="option-split-hint">
                <IconSplit size={13} /> Tap to lock in your choice:
              </div>
              <div className="option-cards-grid">
                {stop.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="option-choice-card"
                    onClick={() => onSelectOption(opt.id)}
                  >
                    <div className="opt-head">
                      <span className="opt-letter">Option {opt.id}</span>
                      <span className="opt-badge">{opt.badge}</span>
                    </div>
                    <div className="opt-title">{opt.title}</div>
                    {opt.drive && (
                      <div className="opt-drive">
                        <IconCar size={11} /> {opt.drive}
                      </div>
                    )}
                    <div className="opt-notes">{opt.notes}</div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="option-locked-card">
              <div className="opt-locked-top">
                <span className="opt-locked-pill">
                  <IconCheck size={11} /> Option {chosenOpt.id} locked · {chosenOpt.badge}
                </span>
                {otherOpt && (
                  <button
                    type="button"
                    className="opt-switch-btn"
                    onClick={() => onSelectOption(null)}
                  >
                    Compare A / B
                  </button>
                )}
              </div>
              <div className="opt-locked-title">{chosenOpt.title}</div>
              {chosenOpt.drive && (
                <div className="opt-drive">
                  <IconCar size={11} /> {chosenOpt.drive}
                </div>
              )}
              <div className="opt-notes">{chosenOpt.notes}</div>
              {otherOpt && (
                <button
                  type="button"
                  className="opt-alt-peek"
                  onClick={() => onSelectOption(otherOpt.id)}
                >
                  <IconSwap size={12} /> Switch to Option {otherOpt.id}: {otherOpt.title}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="map-row">
        <a
          className="map-btn map-btn-g"
          href={gmapsSearch(activeMapsQuery)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconPin size={12} /> Google Maps
        </a>
        <a
          className="map-btn map-btn-w"
          href={wazeSearch(activeWazeQuery)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconNavArrow size={12} /> Waze
        </a>
      </div>
    </article>
  );
};

/* ==================== AUTO-SAVED DAILY NOTES CARD ==================== */
const DayNotesCard: React.FC<{ dayNum: number; notes: string; onSave: (val: string) => void }> = ({
  dayNum,
  notes,
  onSave,
}) => {
  const [val, setVal] = useState(notes);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setVal(notes);
  }, [dayNum, notes]);

  return (
    <div className="glass-card notes-card">
      <div className="notes-header">
        <span className="part-badge-text">Day {dayNum} notes</span>
        <span className="notes-pill">Auto-saved offline</span>
      </div>
      <textarea
        value={val}
        onChange={(e) => {
          const next = e.target.value;
          setVal(next);
          if (timer.current) window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => onSave(next), 650);
        }}
        placeholder="Add confirmation numbers, restaurant notes, or reminders..."
      />
    </div>
  );
};

/* ==================== EDIT DAY SHEET ==================== */
const EditDaySheet: React.FC<{
  open: boolean;
  dayObj: TripDay;
  onClose: () => void;
  onSave: (patch: { title: string; part: TripPart; travelers: string; overnight: string; driving: string }) => void;
}> = ({ open, dayObj, onClose, onSave }) => {
  const [title, setTitle] = useState(dayObj.title);
  const [part, setPart] = useState<TripPart>(dayObj.part);
  const [travelers, setTravelers] = useState(dayObj.travelers);
  const [overnight, setOvernight] = useState(dayObj.overnight);
  const [driving, setDriving] = useState(dayObj.driving);

  useEffect(() => {
    if (open) {
      setTitle(dayObj.title);
      setPart(dayObj.part);
      setTravelers(dayObj.travelers);
      setOvernight(dayObj.overnight);
      setDriving(dayObj.driving);
    }
  }, [open, dayObj]);

  return (
    <BottomSheet open={open} title={`Edit Day ${dayObj.day}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            title: title.trim() || dayObj.title,
            part,
            travelers: travelers.trim(),
            overnight: overnight.trim(),
            driving: driving.trim(),
          });
        }}
      >
        <div className="form-group">
          <label>Day title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} enterKeyHint="next" />
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Trip part</label>
            <select value={part} onChange={(e) => setPart(e.target.value as TripPart)}>
              <option value="p1">Part 1: San Salvador</option>
              <option value="p2">Part 2: West &amp; Lake</option>
              <option value="p3">Part 3: Coast &amp; Finale</option>
            </select>
          </div>
          <div className="form-group">
            <label>Travelers</label>
            <input type="text" value={travelers} onChange={(e) => setTravelers(e.target.value)} enterKeyHint="next" />
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Overnight base</label>
            <input type="text" value={overnight} onChange={(e) => setOvernight(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Total driving</label>
            <input type="text" value={driving} onChange={(e) => setDriving(e.target.value)} enterKeyHint="done" />
          </div>
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-sheet-save">
            Save day
          </button>
        </div>
      </form>
    </BottomSheet>
  );
};

/* ==================== ADD / EDIT STOP SHEET ==================== */
const StopFormSheet: React.FC<{
  open: boolean;
  dayNum: number;
  stop: TripStop | null;
  onClose: () => void;
  onSave: (stop: TripStop, isEdit: boolean) => void;
  onDelete: (stopId: string) => void;
}> = ({ open, dayNum, stop, onClose, onSave, onDelete }) => {
  const isEdit = Boolean(stop);
  const [time, setTime] = useState('');
  const [drive, setDrive] = useState('');
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [notes, setNotes] = useState('');
  const [gmaps, setGmaps] = useState('');
  const [waze, setWaze] = useState('');

  useEffect(() => {
    if (open) {
      setTime(stop?.time || '');
      setDrive(stop?.drive || '');
      setTitle(stop?.title || '');
      setTag(stop?.tag || '');
      setNotes(stop?.notes || '');
      setGmaps(stop?.gmaps || '');
      setWaze(stop?.waze || '');
    }
  }, [open, stop]);

  return (
    <BottomSheet open={open} title={isEdit ? 'Edit stop' : `Add stop · Day ${dayNum}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const gm = gmaps.trim() || title.trim();
          onSave(
            {
              ...(stop || {}),
              id: stop ? stop.id : 'st_' + Date.now(),
              time: time.trim(),
              drive: drive.trim(),
              tag: tag.trim(),
              title: title.trim(),
              notes: notes.trim(),
              gmaps: gm,
              waze: waze.trim() || gm,
              done: stop?.done || false,
            },
            isEdit
          );
        }}
      >
        <div className="form-row-2">
          <div className="form-group">
            <label>Time</label>
            <input type="text" value={time} onChange={(e) => setTime(e.target.value)} placeholder="e.g. 09:00 AM" enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Drive badge</label>
            <input type="text" value={drive} onChange={(e) => setDrive(e.target.value)} placeholder="e.g. ~45 min" enterKeyHint="next" />
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Stop name" enterKeyHint="next" required />
          </div>
          <div className="form-group">
            <label>Category / tag</label>
            <input type="text" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. Dinner, Volcano" enterKeyHint="next" />
          </div>
        </div>
        <div className="form-group">
          <label>Detailed notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Bullet points, prices, hours, tips..." />
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Google Maps query</label>
            <input type="text" value={gmaps} onChange={(e) => setGmaps(e.target.value)} placeholder="Place or address" enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Waze query</label>
            <input type="text" value={waze} onChange={(e) => setWaze(e.target.value)} placeholder="Place or address" enterKeyHint="done" />
          </div>
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-sheet-save">
            {isEdit ? 'Save changes' : 'Add stop'}
          </button>
        </div>
        {isEdit && stop && (
          <button type="button" className="btn-sheet-delete" onClick={() => onDelete(stop.id)}>
            Delete stop
          </button>
        )}
      </form>
    </BottomSheet>
  );
};

/* ==================== PLAN B EDIT SHEET ==================== */
const PlanBFormSheet: React.FC<{
  open: boolean;
  dayNum: number;
  item: PlanBItem | null;
  onClose: () => void;
  onSave: (item: PlanBItem, isEdit: boolean) => void;
}> = ({ open, dayNum, item, onClose, onSave }) => {
  const isEdit = Boolean(item);
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [note, setNote] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(item?.title || '');
      setTag(item?.tag || '');
      setNote(item?.note || '');
      setQ(item?.q || '');
    }
  }, [open, item]);

  return (
    <BottomSheet open={open} title={isEdit ? 'Edit Plan B backup' : `Add Plan B · Day ${dayNum}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onSave(
            {
              id: item ? item.id : 'pb_' + Date.now(),
              title: title.trim(),
              tag: tag.trim(),
              note: note.trim(),
              q: q.trim() || `${title.trim()}, El Salvador`,
            },
            isEdit
          );
        }}
      >
        <div className="form-row-2">
          <div className="form-group">
            <label>Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lake Ilopango" enterKeyHint="next" required />
          </div>
          <div className="form-group">
            <label>Trigger tag</label>
            <input type="text" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. Traffic, Tired" enterKeyHint="next" />
          </div>
        </div>
        <div className="form-group">
          <label>Details / why it works</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Quick description..." />
        </div>
        <div className="form-group">
          <label>Google Maps / Waze query</label>
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Place name or address" enterKeyHint="done" />
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={onClose}>
            Back
          </button>
          <button type="submit" className="btn-sheet-save">
            {isEdit ? 'Save backup' : 'Add backup'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
};
