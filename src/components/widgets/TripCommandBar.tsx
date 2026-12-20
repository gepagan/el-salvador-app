import React, { useEffect, useState } from 'react';
import { useTrip } from '../../context/TripContext';
import {
  getElSalvadorNow,
  getMiamiColombiaNow,
  getTripStatus,
  gmapsSearch,
  pluralize,
} from '../../utils/helpers';
import {
  IconClock,
  IconSparkle,
  IconChevronDown,
  IconChevronUp,
  IconNavArrow,
  IconPlane,
} from '../icons/CustomIcons';

interface TripCommandBarProps {
  activeDay: number;
  previewLiveDay: number | null;
  onSetPreviewLiveDay: (day: number | null) => void;
  onJumpToDay: (day: number) => void;
  onOpenPretripList: () => void;
}

export const TripCommandBar: React.FC<TripCommandBarProps> = ({
  activeDay,
  previewLiveDay,
  onSetPreviewLiveDay,
  onJumpToDay,
  onOpenPretripList,
}) => {
  const { state } = useTrip();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const status = getTripStatus(nowMs);
  const svNow = getElSalvadorNow(nowMs);
  const miaNow = getMiamiColombiaNow(nowMs);

  const isEffectiveLive = status.mode === 'live' || previewLiveDay !== null;
  const effectiveLiveDayNum =
    status.mode === 'live' ? status.liveDayNumber || 1 : previewLiveDay || 1;
  const liveDayObj = state.itinerary.find((d) => d.day === effectiveLiveDayNum);
  const nextStop = liveDayObj?.stops.find((s) => !s.done);

  const pretrip = state.lists.pretrip;
  const pretripDone = pretrip.filter((i) => i.done).length;
  const pretripTotal = pretrip.length;
  const readinessPct = pretripTotal ? Math.round((pretripDone / pretripTotal) * 100) : 0;

  const unbookedBases = state.bases.filter((b) => !b.conf.trim()).length;
  const yfPending = pretrip.find((i) => i.id === 'pt2' && !i.done);
  const termalesPending = pretrip.find((i) => i.id === 'pt6' && !i.done);
  const xoloPending = pretrip.find((i) => i.id === 'pt7' && !i.done);

  const ringRadius = 17;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (readinessPct / 100) * ringCirc;

  if (isEffectiveLive && liveDayObj) {
    const stopsDone = liveDayObj.stops.filter((s) => s.done).length;
    const stopsTotal = liveDayObj.stops.length;

    return (
      <div className="command-card live">
        <div className="cmd-live-top">
          <div className="cmd-live-badge">
            <span className="status-dot" />
            <span>
              {previewLiveDay
                ? `Preview · Day ${liveDayObj.day}`
                : `Trip day ${liveDayObj.day} of 15`}
            </span>
          </div>
          <div className="cmd-clocks tabular">
            <span className="cmd-clock-pill">
              <IconClock size={12} /> SV {svNow.timeLabel}
            </span>
            <span className="cmd-clock-pill muted">MIA/CO {miaNow}</span>
          </div>
        </div>

        <div className="cmd-live-main">
          <div className="cmd-live-info">
            <div className="cmd-live-k">
              {nextStop ? 'Up next on schedule' : 'All stops complete today'}
            </div>
            <div className="cmd-live-title">
              {nextStop ? nextStop.title : `${liveDayObj.title} · Enjoy the evening`}
            </div>
            <div className="cmd-live-sub tabular">
              {nextStop
                ? `${nextStop.time || 'Flexible'}${nextStop.drive ? ` · ${nextStop.drive}` : ''}`
                : `${stopsDone}/${stopsTotal} stops checked off`}
            </div>
          </div>

          <div className="cmd-live-actions">
            {nextStop && (
              <a
                className="cmd-mini-btn primary"
                href={gmapsSearch(nextStop.gmaps || nextStop.title)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconNavArrow size={12} /> Go
              </a>
            )}
            {activeDay !== liveDayObj.day && (
              <button
                type="button"
                className="cmd-mini-btn"
                onClick={() => onJumpToDay(liveDayObj.day)}
              >
                Today
              </button>
            )}
          </div>
        </div>

        {previewLiveDay !== null && (
          <div className="cmd-preview-bar">
            <span>Simulating Day {previewLiveDay}</span>
            <div className="cmd-preview-controls">
              <button
                type="button"
                className="cmd-link-btn"
                onClick={() => onSetPreviewLiveDay(activeDay)}
              >
                Use D{activeDay}
              </button>
              <button
                type="button"
                className="cmd-link-btn rose"
                onClick={() => onSetPreviewLiveDay(null)}
              >
                Exit preview
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="command-card pretrip">
      <div
        className="cmd-pretrip-row"
        onClick={() => setExpanded((v) => !v)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
      >
        <div className="cmd-ring-wrap" aria-label={`Pre-trip readiness ${readinessPct}%`}>
          <svg width="44" height="44" viewBox="0 0 44 44">
            <circle
              cx="22"
              cy="22"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="3.5"
            />
            <circle
              cx="22"
              cy="22"
              r={ringRadius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 22 22)"
              style={{ transition: 'stroke-dashoffset 260ms var(--ease-spring)' }}
            />
          </svg>
          <span className="cmd-ring-pct tabular">{readinessPct}%</span>
        </div>

        <div className="cmd-countdown-center">
          <div className="cmd-eyebrow">
            <IconPlane size={12} />
            <span>Departure countdown · AV311 Jan 5</span>
          </div>
          <div className="cmd-countdown-nums tabular">
            <span>
              <strong>{status.daysLeft}</strong>d
            </span>
            <span className="cmd-sep">:</span>
            <span>
              <strong>{String(status.hoursLeft).padStart(2, '0')}</strong>h
            </span>
            <span className="cmd-sep">:</span>
            <span>
              <strong>{String(status.minsLeft).padStart(2, '0')}</strong>m
            </span>
          </div>
          <div className="cmd-sub-line tabular">
            {pretripDone}/{pretripTotal} pre-trip tasks · SV {svNow.timeLabel}
          </div>
        </div>

        <span className="cmd-expand-btn" aria-hidden="true">
          {expanded ? <IconChevronUp size={15} /> : <IconChevronDown size={15} />}
        </span>
      </div>

      {expanded && (
        <div className="cmd-expanded">
          <div className="cmd-alert-list">
            {yfPending && (
              <div className="cmd-alert amber">
                <strong>Yellow Fever window (L):</strong> Must be administered ≥10 days before Jan 7 arrival.
              </div>
            )}
            {unbookedBases > 0 && (
              <div className="cmd-alert">
                <strong>{pluralize(unbookedBases, 'home base')}</strong> missing confirmation # in Bases tab.
              </div>
            )}
            {(termalesPending || xoloPending) && (
              <div className="cmd-alert">
                <strong>Advance bookings:</strong>{' '}
                {[termalesPending && 'Termales de Santa Teresa', xoloPending && 'El Xolo']
                  .filter(Boolean)
                  .join(' & ')}{' '}
                still unchecked.
              </div>
            )}
          </div>

          <div className="cmd-expanded-actions">
            <button type="button" className="btn-glass sm" onClick={onOpenPretripList}>
              Open pre-trip list
            </button>
            <button
              type="button"
              className="btn-glass sm accent-tint"
              onClick={() => {
                onSetPreviewLiveDay(activeDay);
                setExpanded(false);
              }}
            >
              <IconSparkle size={13} /> Preview live mode
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
