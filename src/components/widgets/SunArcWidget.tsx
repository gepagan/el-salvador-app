import React, { useEffect, useState } from 'react';
import { getSunsetArcData } from '../../utils/helpers';
import { IconSunset } from '../icons/CustomIcons';

interface SunArcWidgetProps {
  dateLabel: string;
  sunriseHHMM?: string;
  sunsetHHMM: string;
  caption?: string;
}

function pointOnArc(t: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const p0 = { x: 22, y: 54 };
  const p1 = { x: 140, y: -14 };
  const p2 = { x: 258, y: 54 };
  const inv = 1 - clamped;
  const x = inv * inv * p0.x + 2 * inv * clamped * p1.x + clamped * clamped * p2.x;
  const y = inv * inv * p0.y + 2 * inv * clamped * p1.y + clamped * clamped * p2.y;
  return { x, y };
}

export const SunArcWidget: React.FC<SunArcWidgetProps> = ({
  dateLabel,
  sunriseHHMM = '06:22',
  sunsetHHMM,
  caption,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const sun = getSunsetArcData(sunsetHHMM, sunriseHHMM, nowMs);
  const sunPos = pointOnArc(sun.progress);
  const goldenPos = pointOnArc(sun.goldenStartProgress);

  const isDark = sun.phase === 'after-dark' || sun.phase === 'pre-dawn';
  const isGolden = sun.phase === 'golden';
  const dashTotal = 260;
  const dashOffset = dashTotal * (1 - Math.max(0.03, sun.progress));

  return (
    <div className={`sun-arc-card phase-${sun.phase}`}>
      <div className="sun-arc-top">
        <div className="sun-arc-title-row">
          <span className="sun-arc-icon">
            <IconSunset size={15} />
          </span>
          <span className="sun-arc-k">Beat the dark · {dateLabel}</span>
        </div>
        <div className={`sun-live-pill tabular ${isDark ? 'dark' : isGolden ? 'golden' : ''}`}>
          <span className="sun-live-dot" />
          <span>{sun.liveText}</span>
        </div>
      </div>

      {caption && <div className="sun-arc-caption">{caption}</div>}

      <div className="sun-arc-svg-wrap">
        <svg viewBox="0 0 280 68" className="sun-arc-svg" aria-hidden="true">
          <defs>
            <linearGradient id="sunArcTrack" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.48" />
              <stop offset="68%" stopColor="#F59E0B" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#FB7185" stopOpacity="0.95" />
            </linearGradient>
            <radialGradient id="sunHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isDark ? '#818CF8' : '#F59E0B'} stopOpacity="0.85" />
              <stop offset="100%" stopColor={isDark ? '#818CF8' : '#FB7185'} stopOpacity="0" />
            </radialGradient>
          </defs>

          <line
            x1="12"
            y1="54"
            x2="268"
            y2="54"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          <path
            d="M 22 54 Q 140 -14 258 54"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <path
            d="M 22 54 Q 140 -14 258 54"
            fill="none"
            stroke="url(#sunArcTrack)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray={dashTotal}
            strokeDashoffset={dashOffset}
          />

          <circle cx={goldenPos.x} cy={goldenPos.y} r="2.6" fill="#F59E0B" opacity="0.9" />

          <g>
            <circle
              cx={sunPos.x}
              cy={sunPos.y}
              r="12"
              fill="url(#sunHalo)"
              opacity={isDark ? 0.5 : 0.78}
            />
            <circle
              cx={sunPos.x}
              cy={sunPos.y}
              r="5"
              fill={isDark ? '#A5B4FC' : isGolden ? '#FB7185' : '#FDE68A'}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>

      <div className="sun-arc-footer">
        <div className="sun-meta-item">
          <span className="sun-meta-k">Golden hour</span>
          <span className="sun-meta-v tabular">{sun.goldenLabel}</span>
        </div>
        <div className="sun-meta-item center">
          <span className="sun-meta-k">SV local time</span>
          <span className="sun-meta-v tabular">{sun.svTimeLabel}</span>
        </div>
        <div className="sun-meta-item right">
          <span className="sun-meta-k">Sunset</span>
          <span className="sun-meta-v tabular accent-amber">{sun.sunsetLabel}</span>
        </div>
      </div>
    </div>
  );
};
