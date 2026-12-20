import React from 'react';
import type { TripPart } from '../../types/trip';

interface RegionHeroArtProps {
  part: TripPart;
}

/**
 * Instant-switch regional SVG landscape banner (zero AnimatePresence delay or CLS
 * when rapidly tapping through days in the sticky day strip).
 */
export const RegionHeroArt: React.FC<RegionHeroArtProps> = ({ part }) => {
  return (
    <div className="region-art-wrap" aria-hidden="true">
      {part === 'p1' && (
        <svg viewBox="0 0 420 130" preserveAspectRatio="xMidYMid slice" className="region-art-svg">
          <defs>
            <linearGradient id="p1Sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" stopOpacity="0.82" />
              <stop offset="55%" stopColor="#312E81" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#EA580C" stopOpacity="0.34" />
            </linearGradient>
            <radialGradient id="p1Sun" cx="78%" cy="36%" r="38%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.72" />
              <stop offset="48%" stopColor="#FB923C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="420" height="130" fill="url(#p1Sky)" />
          <circle cx="330" cy="44" r="82" fill="url(#p1Sun)" />
          <circle cx="56" cy="24" r="1.2" fill="#E0E7FF" opacity="0.6" />
          <circle cx="118" cy="18" r="1" fill="#E0E7FF" opacity="0.45" />
          <circle cx="194" cy="28" r="1.4" fill="#FDE68A" opacity="0.7" />
          <path
            d="M0 105 L68 62 L112 72 L176 34 L208 42 L248 37 L318 76 L372 58 L420 82 L420 130 L0 130 Z"
            fill="#0D1322"
            fillOpacity="0.82"
          />
          <path d="M176 34 L208 42 L248 37" fill="none" stroke="#FDBA74" strokeWidth="1.4" strokeOpacity="0.55" />
          <path
            d="M0 112 H36 V96 H52 V112 H76 V88 H94 V112 H112 V100 H130 V112 H168 V92 H182 V82 H198 V112 H222 V98 H246 V112 H284 V90 H304 V112 H334 V96 H356 V112 H420 V130 H0 Z"
            fill="#070A12"
            fillOpacity="0.94"
          />
          <g fill="#FBBF24" opacity="0.6">
            <rect x="81" y="94" width="3" height="3" rx="0.5" />
            <rect x="87" y="100" width="3" height="3" rx="0.5" />
            <rect x="186" y="88" width="3" height="3" rx="0.5" />
            <rect x="191" y="95" width="3" height="3" rx="0.5" />
            <rect x="290" y="96" width="3" height="3" rx="0.5" />
            <rect x="342" y="101" width="3" height="3" rx="0.5" />
          </g>
        </svg>
      )}

      {part === 'p2' && (
        <svg viewBox="0 0 420 130" preserveAspectRatio="xMidYMid slice" className="region-art-svg">
          <defs>
            <linearGradient id="p2Sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064E3B" stopOpacity="0.74" />
              <stop offset="55%" stopColor="#0F3D3E" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.26" />
            </linearGradient>
            <radialGradient id="p2Mist" cx="32%" cy="32%" r="48%">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.44" />
              <stop offset="55%" stopColor="#2DD4BF" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="p2Lake" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
              <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          <rect width="420" height="130" fill="url(#p2Sky)" />
          <circle cx="136" cy="40" r="95" fill="url(#p2Mist)" />
          <path
            d="M0 95 L55 58 L112 78 L168 38 L224 72 L292 28 L354 68 L420 52 L420 130 L0 130 Z"
            fill="#0B2226"
            fillOpacity="0.76"
          />
          <path
            d="M0 102 Q90 78 182 94 T364 88 L420 96 L420 130 L0 130 Z"
            fill="#06141A"
            fillOpacity="0.92"
          />
          <ellipse cx="215" cy="112" rx="165" ry="15" fill="url(#p2Lake)" />
          <path d="M110 110 Q168 106 226 111 T325 109" fill="none" stroke="#6EE7B7" strokeWidth="1.2" strokeOpacity="0.6" />
          <path d="M52 64 Q82 54 116 62" fill="none" stroke="#A7F3D0" strokeWidth="1.2" strokeOpacity="0.35" strokeLinecap="round" />
          <path d="M250 48 Q290 36 332 47" fill="none" stroke="#99F6E4" strokeWidth="1.2" strokeOpacity="0.35" strokeLinecap="round" />
        </svg>
      )}

      {part === 'p3' && (
        <svg viewBox="0 0 420 130" preserveAspectRatio="xMidYMid slice" className="region-art-svg">
          <defs>
            <linearGradient id="p3Sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0C4A6E" stopOpacity="0.74" />
              <stop offset="52%" stopColor="#1E3A5F" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#EA580C" stopOpacity="0.38" />
            </linearGradient>
            <radialGradient id="p3Sun" cx="68%" cy="62%" r="44%">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.78" />
              <stop offset="42%" stopColor="#FB7185" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#06080E" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="p3Ocean" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0369A1" stopOpacity="0.56" />
              <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.34" />
            </linearGradient>
          </defs>
          <rect width="420" height="130" fill="url(#p3Sky)" />
          <circle cx="288" cy="76" r="90" fill="url(#p3Sun)" />
          <circle cx="288" cy="74" r="19" fill="#FDE68A" fillOpacity="0.76" />
          <path d="M72 94 L82 64 L96 58 L108 70 L118 94 Z" fill="#07101E" fillOpacity="0.92" />
          <path d="M0 90 L38 78 L64 94 H0 Z" fill="#0A1628" fillOpacity="0.84" />
          <rect x="0" y="90" width="420" height="40" fill="#061222" fillOpacity="0.9" />
          <path d="M0 94 Q70 86 140 94 T280 94 T420 94 V130 H0 Z" fill="url(#p3Ocean)" />
          <path d="M20 104 Q95 96 170 104 T320 104 T410 102" fill="none" stroke="#7DD3FC" strokeWidth="1.5" strokeOpacity="0.6" strokeLinecap="round" />
          <path d="M235 96 H340 M254 103 H324 M268 110 H310" stroke="#FDE68A" strokeWidth="1.3" strokeOpacity="0.55" strokeLinecap="round" />
        </svg>
      )}
      <div className="region-art-fade" />
    </div>
  );
};
