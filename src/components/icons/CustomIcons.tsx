import React from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

const baseProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className,
  'aria-hidden': true as const,
});

/* ==================== NAVIGATION ICONS (DUOTONE) ==================== */
export const IconItinerary: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="5" width="18" height="16" rx="3.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" />
    <path d="M3 10H21" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8 3V6.5M16 3V6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="8.5" cy="14.5" r="1.25" fill="currentColor" />
    <path d="M12.5 14.5H16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="8.5" cy="17.8" r="1.25" fill="currentColor" fillOpacity="0.55" />
    <path d="M12.5 17.8H15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.55" />
  </svg>
);

export const IconRouteMap: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3.5 6.5L9 4L15 6.5L20.5 4V17.5L15 20L9 17.5L3.5 20V6.5Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M9 4V17.5M15 6.5V20" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.55" />
    <circle cx="12" cy="11.5" r="2.2" fill="currentColor" />
  </svg>
);

export const IconLists: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" />
    <path d="M7.5 9.5L9.5 11.5L13 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 9.5H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7.5 15.5H16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.65" />
  </svg>
);

export const IconBases: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3.5 10.5L12 3.5L20.5 10.5V19.5C20.5 20.33 19.83 21 19 21H5C4.17 21 3.5 20.33 3.5 19.5V10.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M9.5 21V14.5C9.5 13.67 10.17 13 11 13H13C13.83 13 14.5 13.67 14.5 14.5V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IconLogistics: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 2.8L19.5 6V11.5C19.5 16.3 16.3 19.9 12 21.3C7.7 19.9 4.5 16.3 4.5 11.5V6L12 2.8Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 8V13M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/* ==================== CUSTOM TRAVEL & CATEGORY DUOTONE ICONS ==================== */
export const IconVolcano: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 19L9.2 8.5H14.8L21 19H3Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M10.2 8.5L12 11L13.8 8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 5.5C12 4.2 13.2 3.5 14.2 3.5M9.8 5.2C9.4 4.3 9.7 3.2 10.6 2.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconWave: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M2.5 15.5C4.5 13.5 6.8 13.5 8.8 15.5C10.8 17.5 13.2 17.5 15.2 15.5C17.2 13.5 19.5 13.5 21.5 15.5V19H2.5V15.5Z" fill="currentColor" fillOpacity="0.18" />
    <path d="M2.5 14C4.5 12 6.8 12 8.8 14C10.8 16 13.2 16 15.2 14C17.2 12 19.5 12 21.5 14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M3.5 18.2C5.2 16.8 7 16.8 8.8 18.2C10.6 19.6 12.6 19.6 14.4 18.2C16.2 16.8 18.2 16.8 20 18.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeOpacity="0.6" />
    <circle cx="17.5" cy="6.8" r="2.3" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const IconHotSprings: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <ellipse cx="12" cy="17.2" rx="8.5" ry="3.3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8.5 12.2C7.6 10.8 9.2 9.2 8.4 7.5M12 11.8C11.1 10.2 12.8 8.5 12 6.5M15.5 12.2C14.6 10.8 16.2 9.2 15.4 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IconCar: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M5 11L6.7 6.5C7.1 5.6 8 5 9 5H15C16 5 16.9 5.6 17.3 6.5L19 11V17C19 17.6 18.6 18 18 18H17C16.4 18 16 17.6 16 17V16H8V17C8 17.6 7.6 18 7 18H6C5.4 18 5 17.6 5 17V11Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M4.5 11H19.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="8" cy="13.5" r="1" fill="currentColor" />
    <circle cx="16" cy="13.5" r="1" fill="currentColor" />
  </svg>
);

export const IconPlane: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 15.5V13.5L13.5 9V4.5C13.5 3.67 12.83 3 12 3C11.17 3 10.5 3.67 10.5 4.5V9L3 13.5V15.5L10.5 13.2V18L8.5 19.5V21L12 20L15.5 21V19.5L13.5 18V13.2L21 15.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
  </svg>
);

export const IconDining: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="7.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" />
    <path d="M9 8V16M9 11.5C10.2 11.5 10.5 10.5 10.5 9.5V8M14.5 8V16M14.5 8C15.8 8.5 16.3 10 16.3 11.5H14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCoffee: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4.5 9.5H16.5V15C16.5 17.5 14.5 19.5 12 19.5H9C6.5 19.5 4.5 17.5 4.5 15V9.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M16.5 10.5H18.2C19.5 10.5 20.5 11.5 20.5 12.8C20.5 14.1 19.5 15 18.2 15H16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M8.5 6.5C8.5 5.4 9.5 5.1 9.5 4M12.5 6.5C12.5 5.4 13.5 5.1 13.5 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconBolt: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M13.2 2.5L5.2 13.2H11.5L10.8 21.5L18.8 10.8H12.5L13.2 2.5Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IconSos: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 7.5V13" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="12" cy="16.3" r="1.15" fill="currentColor" />
  </svg>
);

export const IconSunset: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 17H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7.5 17A4.5 4.5 0 0 1 16.5 17" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 5V8M5.8 9.2L7.7 11.1M18.2 9.2L16.3 11.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M8 20.5H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.55" />
  </svg>
);

export const IconPin: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 21C12 21 18.5 15.2 18.5 10C18.5 6.4 15.6 3.5 12 3.5C8.4 3.5 5.5 6.4 5.5 10C5.5 15.2 12 21 12 21Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="10" r="2.3" fill="currentColor" />
  </svg>
);

export const IconNavArrow: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3.5 11.2L20.5 3.5L13 20.5L11.2 12.8L3.5 11.2Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IconSun: React.FC<IconProps> = ({ size = 17, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2.5V4.8M12 19.2V21.5M4.8 12H2.5M21.5 12H19.2M5.6 5.6L7.2 7.2M16.8 16.8L18.4 18.4M18.4 5.6L16.8 7.2M7.2 16.8L5.6 18.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IconMoon: React.FC<IconProps> = ({ size = 17, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M20.4 14.2A8.5 8.5 0 1 1 9.8 3.6A6.8 6.8 0 0 0 20.4 14.2Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IconClock: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 7.5V12L15 13.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconUsers: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="9.5" cy="8.5" r="3" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" />
    <path d="M4 18.5C4 15.8 6.4 14 9.5 14C12.6 14 15 15.8 15 18.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="16.3" cy="9.5" r="2.2" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.7" />
    <path d="M16.5 14.3C18.5 14.6 20 16 20 18.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.7" />
  </svg>
);

export const IconSwap: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M16 4L20 8L16 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 8H20" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M8 20L4 16L8 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M20 16H4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconCopy: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" />
    <path d="M15.5 8.5V6.5C15.5 5.4 14.6 4.5 13.5 4.5H6.5C5.4 4.5 4.5 5.4 4.5 6.5V13.5C4.5 14.6 5.4 15.5 6.5 15.5H8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IconPhone: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6.8 3.5H9.6L11 7.6L9 9.2C10.1 11.5 12.5 13.9 14.8 15L16.4 13L20.5 14.4V17.2C20.5 18.8 19.1 20 17.5 19.8C10.6 19.1 4.9 13.4 4.2 6.5C4 4.9 5.2 3.5 6.8 3.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IconCompass: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
    <path d="M15.4 8.6L13.5 13.5L8.6 15.4L10.5 10.5L15.4 8.6Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const IconSparkle: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 3L13.8 8.8L19.5 10.5L13.8 12.2L12 18L10.2 12.2L4.5 10.5L10.2 8.8L12 3Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M18.5 16L19.2 17.8L21 18.5L19.2 19.2L18.5 21L17.8 19.2L16 18.5L17.8 17.8L18.5 16Z" fill="currentColor" />
  </svg>
);

export const IconSearch: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="11" cy="11" r="6.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.8" />
    <path d="M16 16L20.5 20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M5 12.5L9.5 17L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconEdit: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M11 4H5C3.9 4 3 4.9 3 6V19C3 20.1 3.9 21 5 21H18C19.1 21 20 20.1 20 19V13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M18.2 2.8C19 2 20.2 2 21 2.8C21.8 3.6 21.8 4.8 21 5.6L12 14.6L8.2 15.6L9.2 11.8L18.2 2.8Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IconPlus: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IconChevronUp: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 15L12 9L18 15" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconChevronDown: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconChevronLeft: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M15 6L9 12L15 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconChevronRight: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconDownload: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 4V15M12 15L7.5 10.5M12 15L16.5 10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 18.5H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconUpload: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 15V4M12 4L7.5 8.5M12 4L16.5 8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 18.5H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconSplit: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M16 4H20V8M4 4H8V8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 20V12.5C12 11 11.4 9.6 10.3 8.5L5.2 4.4M12 12.5C12 11 12.6 9.6 13.7 8.5L18.8 4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export function getTagIcon(tag: string): React.ReactNode {
  const t = (tag || '').toLowerCase();
  if (t.includes('flight') || t.includes('airport')) return <IconPlane size={13} />;
  if (t.includes('drive') || t.includes('road') || t.includes('car')) return <IconCar size={13} />;
  if (t.includes('volcano') || t.includes('nature') || t.includes('adventure')) return <IconVolcano size={13} />;
  if (t.includes('hot spring') || t.includes('relax')) return <IconHotSprings size={13} />;
  if (t.includes('coast') || t.includes('beach') || t.includes('lake') || t.includes('sunset')) return <IconWave size={13} />;
  if (t.includes('dinner') || t.includes('lunch') || t.includes('festival') || t.includes('market')) return <IconDining size={13} />;
  if (t.includes('coffee') || t.includes('slow') || t.includes('rest')) return <IconCoffee size={13} />;
  if (t.includes('plan b')) return <IconBolt size={13} />;
  if (t.includes('pick') || t.includes('decision') || t.includes('option')) return <IconSplit size={13} />;
  return <IconCompass size={13} />;
}
