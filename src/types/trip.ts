export type TripPart = 'p1' | 'p2' | 'p3';
export type ThemeMode = 'dark' | 'light';
export type TabKey = 'itinerary' | 'route' | 'lists' | 'bases' | 'logistics';
export type ListCategory = 'pretrip' | 'places' | 'eat' | 'foods' | 'malls';
export type ChecklistRegion =
  | 'capital'
  | 'flores'
  | 'coatepeque'
  | 'santa_ana'
  | 'coast'
  | 'suchitoto'
  | 'nationwide';

export interface StopOptionChoice {
  id: 'A' | 'B';
  badge: string;
  title: string;
  drive?: string;
  notes: string;
  gmaps: string;
  waze: string;
}

export interface TripStop {
  id: string;
  time: string;
  drive: string;
  tag: string;
  title: string;
  notes: string;
  gmaps: string;
  waze: string;
  done?: boolean;
  isPlanB?: boolean;
  options?: StopOptionChoice[];
  selectedOption?: 'A' | 'B' | null;
}

export interface PlanBItem {
  id: string;
  tag: string;
  title: string;
  note: string;
  q: string;
}

export interface TripDay {
  day: number;
  isoDate: string; // YYYY-MM-DD
  date: string;
  dow: string;
  part: TripPart;
  sunrise: string; // HH:MM 24h SV time (verified Jan 2027)
  sunset: string; // HH:MM 24h SV time (verified Jan 2027)
  title: string;
  overnight: string;
  driving: string;
  travelers: string;
  notes: string;
  planB: PlanBItem[];
  stops: TripStop[];
}

export interface RouteLeg {
  id: string;
  part: TripPart;
  stage: string;
  name: string;
  note: string;
  driveToNext: string;
  query: string;
  lat?: number;
  lng?: number;
  day?: number;
}

export interface HomeBase {
  id: string;
  part: TripPart;
  title: string;
  dates: string;
  area: string;
  hotel: string;
  address: string;
  checkin: string;
  checkout: string;
  conf: string;
  notes: string;
  lat?: number;
  lng?: number;
}

export interface EmergencyContact {
  id: string;
  label: string;
  number: string;
  note: string;
}

export interface LogisticsInfo {
  outbound: string;
  returnFlight: string;
  companion: string;
  flightConf: string;
  carCompany: string;
  carLocation: string;
  carConf: string;
  carNotes: string;
}

export interface ListItem {
  id: string;
  group: string;
  region?: ChecklistRegion;
  text: string;
  note: string;
  q?: string;
  done: boolean;
  lat?: number;
  lng?: number;
  part?: TripPart;
}

export interface TripLists {
  pretrip: ListItem[];
  places: ListItem[];
  eat: ListItem[];
  foods: ListItem[];
  malls: ListItem[];
}

export interface TripState {
  version: number;
  theme: ThemeMode;
  emergency: EmergencyContact[];
  itinerary: TripDay[];
  route: RouteLeg[];
  bases: HomeBase[];
  logistics: LogisticsInfo;
  lists: TripLists;
}

export interface ToastPayload {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}
