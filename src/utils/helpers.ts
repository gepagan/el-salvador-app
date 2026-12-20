export const gmapsSearch = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || 'El Salvador')}`;

export const gmapsDir = (origin: string, dest: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}`;

export const wazeSearch = (q: string) =>
  `https://waze.com/ul?q=${encodeURIComponent(q || 'El Salvador')}`;

export const telHref = (num: string) =>
  `tel:${String(num || '').replace(/[^+\d]/g, '')}`;

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/* ==================== EL SALVADOR TIME (FIXED UTC-6 YEAR-ROUND) ==================== */
export function getElSalvadorNow(nowMs = Date.now()) {
  const svDate = new Date(nowMs - 6 * 60 * 60 * 1000);
  const year = svDate.getUTCFullYear();
  const month = svDate.getUTCMonth() + 1;
  const day = svDate.getUTCDate();
  const hours = svDate.getUTCHours();
  const minutes = svDate.getUTCMinutes();
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hr12 = hours % 12 || 12;
  const timeLabel = `${hr12}:${String(minutes).padStart(2, '0')} ${ampm}`;
  return {
    isoDate,
    hours,
    minutes,
    totalMinutes: hours * 60 + minutes,
    timeLabel,
  };
}

export function getMiamiColombiaNow(nowMs = Date.now()) {
  const estDate = new Date(nowMs - 5 * 60 * 60 * 1000);
  const hours = estDate.getUTCHours();
  const minutes = estDate.getUTCMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hr12 = hours % 12 || 12;
  return `${hr12}:${String(minutes).padStart(2, '0')} ${ampm}`;
}

/* ==================== GOLDEN HOUR & SUN ARC (VERIFIED JAN 2027) ==================== */
export interface SunsetArcData {
  sunriseLabel: string;
  sunsetLabel: string;
  goldenLabel: string;
  liveText: string;
  phase: 'pre-dawn' | 'daylight' | 'golden' | 'after-dark';
  progress: number;
  goldenStartProgress: number;
  svTimeLabel: string;
}

export function getSunsetArcData(
  sunsetHHMM: string,
  sunriseHHMM = '06:22',
  nowMs = Date.now()
): SunsetArcData {
  const [sh, sm] = (sunriseHHMM || '06:22').split(':').map(Number);
  const [eh, em] = (sunsetHHMM || '17:45').split(':').map(Number);
  const sunriseMins = sh * 60 + sm;
  const sunsetMins = eh * 60 + em;
  const goldenMins = sunsetMins - 45;
  const totalDayMins = Math.max(1, sunsetMins - sunriseMins);

  const fmt = (total: number) => {
    const hr24 = Math.floor(total / 60);
    const min = total % 60;
    const ampm = hr24 >= 12 ? 'PM' : 'AM';
    const hr12 = hr24 % 12 || 12;
    return `${hr12}:${String(min).padStart(2, '0')} ${ampm}`;
  };

  const sv = getElSalvadorNow(nowMs);
  const nowMins = sv.totalMinutes;
  const diff = sunsetMins - nowMins;
  const rawProgress = (nowMins - sunriseMins) / totalDayMins;
  const progress = Math.max(0, Math.min(1, rawProgress));
  const goldenStartProgress = (goldenMins - sunriseMins) / totalDayMins;

  let phase: SunsetArcData['phase'] = 'daylight';
  let liveText = '';

  if (nowMins < sunriseMins) {
    phase = 'pre-dawn';
    const untilSun = sunriseMins - nowMins;
    const hrs = Math.floor(untilSun / 60);
    const mins = untilSun % 60;
    liveText = `Sunrise in ${hrs}h ${mins}m`;
  } else if (diff <= 0) {
    phase = 'after-dark';
    liveText = 'After dark (SV)';
  } else if (diff <= 45) {
    phase = 'golden';
    liveText = `Golden hour · ${diff}m left`;
  } else {
    phase = 'daylight';
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    liveText = `${hrs}h ${mins}m daylight left`;
  }

  return {
    sunriseLabel: fmt(sunriseMins),
    sunsetLabel: fmt(sunsetMins),
    goldenLabel: fmt(goldenMins),
    liveText,
    phase,
    progress,
    goldenStartProgress,
    svTimeLabel: sv.timeLabel,
  };
}

/* ==================== TRIP COUNTDOWN & LIVE MODE ==================== */
export const TRIP_START_MS = Date.UTC(2027, 0, 5, 19, 45, 0);
export const TRIP_END_MS = Date.UTC(2027, 0, 19, 17, 0, 0);

export interface TripStatus {
  mode: 'pre-trip' | 'live' | 'post-trip';
  daysLeft: number;
  hoursLeft: number;
  minsLeft: number;
  liveDayNumber: number | null;
}

export function getTripStatus(nowMs = Date.now()): TripStatus {
  const sv = getElSalvadorNow(nowMs);
  if (sv.isoDate >= '2027-01-05' && sv.isoDate <= '2027-01-19') {
    const dayNum = Number(sv.isoDate.slice(-2)) - 4;
    return {
      mode: 'live',
      daysLeft: 0,
      hoursLeft: 0,
      minsLeft: 0,
      liveDayNumber: Math.max(1, Math.min(15, dayNum)),
    };
  }
  if (nowMs > TRIP_END_MS) {
    return { mode: 'post-trip', daysLeft: 0, hoursLeft: 0, minsLeft: 0, liveDayNumber: null };
  }
  const diff = Math.max(0, TRIP_START_MS - nowMs);
  const daysLeft = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hoursLeft = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minsLeft = Math.floor((diff / (1000 * 60)) % 60);
  return {
    mode: 'pre-trip',
    daysLeft,
    hoursLeft,
    minsLeft,
    liveDayNumber: null,
  };
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * Parse a stop's time string (e.g., "09:00 AM", "9 AM", "2:30 PM – 4 PM", "14:30", "Morning", "Evening")
 * into minutes from midnight so newly added stops auto-slot chronologically.
 * Returns null for "Flexible" or unrecognized free-text strings.
 */
export function parseStopTimeToMinutes(raw: string | undefined): number | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (!s || s === 'flexible') return null;

  // Match first 12h clock time like "9:00 am", "9am", "02:30 pm"
  const m12 = s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (m12) {
    let hr = parseInt(m12[1], 10);
    const min = m12[2] ? parseInt(m12[2], 10) : 0;
    const ap = m12[3];
    if (hr >= 1 && hr <= 12 && min >= 0 && min < 60) {
      if (ap === 'am' && hr === 12) hr = 0;
      if (ap === 'pm' && hr !== 12) hr += 12;
      return hr * 60 + min;
    }
  }

  // Match 24h clock time like "09:00", "14:30"
  const m24 = s.match(/\b(\d{1,2}):(\d{2})\b/);
  if (m24) {
    const hr = parseInt(m24[1], 10);
    const min = parseInt(m24[2], 10);
    if (hr >= 0 && hr <= 23 && min >= 0 && min < 60) {
      return hr * 60 + min;
    }
  }

  // Natural time-of-day keywords
  if (s.includes('early morning') || s.includes('dawn') || s.includes('sunrise')) return 6 * 60 + 30;
  if (s.includes('morning') || s.includes('breakfast')) return 9 * 60;
  if (s.includes('noon') || s.includes('midday') || s.includes('lunch')) return 12 * 60 + 30;
  if (s.includes('afternoon')) return 15 * 60;
  if (s.includes('sunset') || s.includes('golden')) return 17 * 60 + 30;
  if (s.includes('evening') || s.includes('dinner')) return 19 * 60;
  if (s.includes('night') || s.includes('late')) return 21 * 60;

  return null;
}

/**
 * Insert a stop into an existing list at its chronological position based on start time,
 * preserving the relative order of all other stops (including any manual drag reordering).
 */
export function insertStopChronologically<T extends { time?: string }>(
  existing: T[],
  newStop: T
): T[] {
  const newMins = parseStopTimeToMinutes(newStop.time);
  if (newMins === null) return [...existing, newStop];

  let insertAt = existing.length;
  for (let i = 0; i < existing.length; i++) {
    const curMins = parseStopTimeToMinutes(existing[i].time);
    if (curMins !== null && newMins < curMins) {
      insertAt = i;
      break;
    }
  }
  const next = [...existing];
  next.splice(insertAt, 0, newStop);
  return next;
}
