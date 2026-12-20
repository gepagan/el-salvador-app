import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type {
  TripState,
  TripPart,
  ThemeMode,
  TripStop,
  PlanBItem,
  RouteLeg,
  HomeBase,
  EmergencyContact,
  ListCategory,
  ChecklistRegion,
  ListItem,
  LogisticsInfo,
  ToastPayload,
} from '../types/trip';
import { getDefaultState, STORE_KEY_V4, STORE_KEY_V5 } from '../data/defaultTripData';
import { insertStopChronologically } from '../utils/helpers';
import { getEmptyState, getWorstCaseState } from '../data/worstCaseFixture';

export type DevFixtureMode = 'demo' | 'worst' | 'empty';

export function migrateToV5(raw: unknown): TripState {
  const defaults = getDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;
  const parsed = raw as Partial<TripState>;
  if (!Array.isArray(parsed.itinerary) || !parsed.lists) return defaults;

  const defaultDayMap = new Map(defaults.itinerary.map((d) => [d.day, d]));
  const defaultRouteMap = new Map(defaults.route.map((r) => [r.id, r]));
  const defaultBaseMap = new Map(defaults.bases.map((b) => [b.id, b]));

  const itinerary = parsed.itinerary.map((day) => {
    const defDay = defaultDayMap.get(day.day);
    const defStopMap = new Map((defDay?.stops || []).map((s) => [s.id, s]));
    return {
      ...defDay,
      ...day,
      sunrise: day.sunrise || defDay?.sunrise || '06:22',
      sunset: day.sunset || defDay?.sunset || '17:45',
      isoDate: day.isoDate || defDay?.isoDate || `2027-01-${String(day.day + 4).padStart(2, '0')}`,
      planB: Array.isArray(day.planB) ? day.planB : defDay?.planB || [],
      stops: Array.isArray(day.stops)
        ? day.stops.map((st) => {
            const defSt = defStopMap.get(st.id);
            return {
              ...st,
              done: Boolean(st.done),
              options: st.options || defSt?.options,
              selectedOption: st.selectedOption !== undefined ? st.selectedOption : defSt?.selectedOption ?? null,
            };
          })
        : [],
    };
  });

  const route = Array.isArray(parsed.route)
    ? parsed.route.map((leg) => {
        const defLeg = defaultRouteMap.get(leg.id);
        return {
          ...leg,
          lat: leg.lat ?? defLeg?.lat,
          lng: leg.lng ?? defLeg?.lng,
          day: leg.day ?? defLeg?.day,
        };
      })
    : defaults.route;

  const bases = Array.isArray(parsed.bases)
    ? parsed.bases.map((b) => {
        const defB = defaultBaseMap.get(b.id);
        return {
          ...b,
          lat: b.lat ?? defB?.lat,
          lng: b.lng ?? defB?.lng,
        };
      })
    : defaults.bases;

  const mergeList = (cat: ListCategory): ListItem[] => {
    const incoming = parsed.lists?.[cat];
    const defArr = defaults.lists[cat];
    if (!Array.isArray(incoming)) return defArr;
    const defMap = new Map(defArr.map((i) => [i.id, i]));
    const seenIds = new Set<string>();
    const seenTexts = new Set<string>();

    const merged: ListItem[] = incoming.map((item) => {
      const defItem = defMap.get(item.id);
      seenIds.add(item.id);
      seenTexts.add(item.text.trim().toLowerCase());
      return {
        ...item,
        region: item.region ?? defItem?.region,
        lat: item.lat ?? defItem?.lat,
        lng: item.lng ?? defItem?.lng,
        part: item.part ?? defItem?.part,
      };
    });

    // Append newly researched default items without duplicating or overwriting user edits
    for (const defItem of defArr) {
      if (!seenIds.has(defItem.id) && !seenTexts.has(defItem.text.trim().toLowerCase())) {
        merged.push(defItem);
      }
    }

    return merged;
  };

  return {
    version: 5,
    theme: parsed.theme === 'light' ? 'light' : 'dark',
    emergency:
      Array.isArray(parsed.emergency) && parsed.emergency.length
        ? parsed.emergency
        : defaults.emergency,
    itinerary,
    route,
    bases,
    logistics: { ...defaults.logistics, ...(parsed.logistics || {}) },
    lists: {
      pretrip: mergeList('pretrip'),
      places: mergeList('places'),
      eat: mergeList('eat'),
      foods: mergeList('foods'),
      malls: mergeList('malls'),
    },
  };
}

function getInitialDevFixture(): DevFixtureMode {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'demo';
  const param = new URLSearchParams(window.location.search).get('data');
  if (param === 'worst' || param === 'empty') return param;
  return 'demo';
}

function loadInitialState(): TripState {
  try {
    const v5 = localStorage.getItem(STORE_KEY_V5);
    if (v5) return migrateToV5(JSON.parse(v5));
    const v4 = localStorage.getItem(STORE_KEY_V4);
    if (v4) return migrateToV5(JSON.parse(v4));
  } catch {
    // ignore storage errors
  }
  return getDefaultState();
}

interface TripContextValue {
  state: TripState;
  devFixture: DevFixtureMode;
  setDevFixture: (mode: DevFixtureMode) => void;
  toast: ToastPayload | null;
  showToast: (message: string, opts?: { undoLabel?: string; onUndo?: () => void }) => void;
  dismissToast: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;

  toggleStopDone: (dayNum: number, stopId: string) => void;
  selectStopOption: (dayNum: number, stopId: string, choice: 'A' | 'B' | null) => void;
  moveStop: (dayNum: number, index: number, dir: -1 | 1) => void;
  reorderStops: (dayNum: number, orderedStops: TripStop[]) => void;
  upsertStop: (dayNum: number, stop: TripStop, isEdit: boolean) => void;
  deleteStop: (dayNum: number, stopId: string) => void;
  updateDayMeta: (
    dayNum: number,
    patch: Partial<{ title: string; part: TripPart; travelers: string; overnight: string; driving: string; notes: string }>
  ) => void;

  upsertPlanB: (dayNum: number, pb: PlanBItem, isEdit: boolean) => void;
  deletePlanB: (dayNum: number, pbId: string) => void;
  swapPlanBIntoDay: (dayNum: number, pb: PlanBItem, replaceStopId: string | null) => void;

  upsertRouteLeg: (leg: RouteLeg, isEdit: boolean) => void;
  deleteRouteLeg: (legId: string) => void;

  toggleListItem: (cat: ListCategory, itemId: string) => void;
  addListItem: (cat: ListCategory, text: string, note: string, region?: ChecklistRegion) => void;
  updateListItem: (
    cat: ListCategory,
    itemId: string,
    patch: Partial<Pick<ListItem, 'text' | 'note' | 'region' | 'group'>>
  ) => void;
  deleteListItem: (cat: ListCategory, itemId: string) => void;

  upsertBase: (base: HomeBase, isEdit: boolean) => void;
  deleteBase: (baseId: string) => void;

  updateLogistics: (patch: Partial<LogisticsInfo>) => void;
  upsertEmergency: (em: EmergencyContact, isEdit: boolean) => void;
  deleteEmergency: (emId: string) => void;

  importBackupJSON: (jsonText: string) => { ok: boolean; error?: string };
  resetToDefaults: () => void;
}

const TripContext = createContext<TripContextValue | null>(null);

export const TripProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persistedState, setPersistedState] = useState<TripState>(loadInitialState);
  const [devFixture, setDevFixtureState] = useState<DevFixtureMode>(getInitialDevFixture);
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const toastTimer = useRef<number | null>(null);

  const state: TripState =
    import.meta.env.DEV && devFixture === 'worst'
      ? { ...getWorstCaseState(), theme: persistedState.theme }
      : import.meta.env.DEV && devFixture === 'empty'
      ? { ...getEmptyState(), theme: persistedState.theme }
      : persistedState;

  const setDevFixture = useCallback((mode: DevFixtureMode) => {
    if (!import.meta.env.DEV) return;
    setDevFixtureState(mode);
    const url = new URL(window.location.href);
    if (mode === 'demo') url.searchParams.delete('data');
    else url.searchParams.set('data', mode);
    window.history.replaceState({}, '', url.toString());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY_V5, JSON.stringify(persistedState));
    } catch {
      // ignore storage errors
    }
  }, [persistedState]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', persistedState.theme);
    const color = persistedState.theme === 'dark' ? '#06080E' : '#F2F5FA';
    const meta = document.getElementById('theme-color-meta');
    if (meta) meta.setAttribute('content', color);
  }, [persistedState.theme]);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
  }, []);

  const showToast = useCallback(
    (message: string, opts?: { undoLabel?: string; onUndo?: () => void }) => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      setToast({
        id: Date.now(),
        message,
        undoLabel: opts?.undoLabel,
        onUndo: opts?.onUndo,
      });
      toastTimer.current = window.setTimeout(() => {
        setToast(null);
      }, opts?.onUndo ? 4500 : 2100);
    },
    []
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setPersistedState((s) => ({ ...s, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPersistedState((s) => {
      const next: ThemeMode = s.theme === 'dark' ? 'light' : 'dark';
      showToast(next === 'dark' ? 'Twilight dark mode' : 'Crisp light mode');
      return { ...s, theme: next };
    });
  }, [showToast]);

  const toggleStopDone = useCallback((dayNum: number, stopId: string) => {
    setPersistedState((s) => ({
      ...s,
      itinerary: s.itinerary.map((d) =>
        d.day !== dayNum
          ? d
          : {
              ...d,
              stops: d.stops.map((st) => (st.id === stopId ? { ...st, done: !st.done } : st)),
            }
      ),
    }));
  }, []);

  const selectStopOption = useCallback(
    (dayNum: number, stopId: string, choice: 'A' | 'B' | null) => {
      setPersistedState((s) => ({
        ...s,
        itinerary: s.itinerary.map((d) =>
          d.day !== dayNum
            ? d
            : {
                ...d,
                stops: d.stops.map((st) =>
                  st.id === stopId ? { ...st, selectedOption: choice } : st
                ),
              }
        ),
      }));
      if (choice) showToast(`Locked in Option ${choice}`);
    },
    [showToast]
  );

  const moveStop = useCallback(
    (dayNum: number, index: number, dir: -1 | 1) => {
      setPersistedState((s) => ({
        ...s,
        itinerary: s.itinerary.map((d) => {
          if (d.day !== dayNum) return d;
          const target = index + dir;
          if (target < 0 || target >= d.stops.length) return d;
          const next = [...d.stops];
          [next[index], next[target]] = [next[target], next[index]];
          return { ...d, stops: next };
        }),
      }));
      showToast('Reordered stop');
    },
    [showToast]
  );

  const reorderStops = useCallback((dayNum: number, orderedStops: TripStop[]) => {
    setPersistedState((s) => ({
      ...s,
      itinerary: s.itinerary.map((d) =>
        d.day !== dayNum ? d : { ...d, stops: orderedStops }
      ),
    }));
  }, []);

  const upsertStop = useCallback(
    (dayNum: number, stop: TripStop, isEdit: boolean) => {
      setPersistedState((s) => ({
        ...s,
        itinerary: s.itinerary.map((d) => {
          if (d.day !== dayNum) return d;
          if (isEdit) {
            const prev = d.stops.find((x) => x.id === stop.id);
            const updated: TripStop = prev ? { ...prev, ...stop } : stop;
            // Re-slot chronologically only if the user actually changed the time
            if (prev && (prev.time || '').trim() !== (stop.time || '').trim()) {
              const without = d.stops.filter((x) => x.id !== stop.id);
              return { ...d, stops: insertStopChronologically(without, updated) };
            }
            return {
              ...d,
              stops: d.stops.map((x) => (x.id === stop.id ? updated : x)),
            };
          }
          return {
            ...d,
            stops: insertStopChronologically(d.stops, { ...stop, done: false }),
          };
        }),
      }));
      showToast(isEdit ? 'Stop updated' : 'Stop added');
    },
    [showToast]
  );

  const deleteStop = useCallback(
    (dayNum: number, stopId: string) => {
      let snapshot: TripStop[] | null = null;
      setPersistedState((s) => {
        const dayObj = s.itinerary.find((d) => d.day === dayNum);
        if (dayObj) snapshot = [...dayObj.stops];
        return {
          ...s,
          itinerary: s.itinerary.map((d) =>
            d.day !== dayNum ? d : { ...d, stops: d.stops.filter((x) => x.id !== stopId) }
          ),
        };
      });
      showToast('Stop removed', {
        undoLabel: 'Undo',
        onUndo: () => {
          if (!snapshot) return;
          const restored = snapshot;
          setPersistedState((s) => ({
            ...s,
            itinerary: s.itinerary.map((d) => (d.day !== dayNum ? d : { ...d, stops: restored })),
          }));
          dismissToast();
        },
      });
    },
    [showToast, dismissToast]
  );

  const updateDayMeta = useCallback(
    (
      dayNum: number,
      patch: Partial<{ title: string; part: TripPart; travelers: string; overnight: string; driving: string; notes: string }>
    ) => {
      setPersistedState((s) => ({
        ...s,
        itinerary: s.itinerary.map((d) => (d.day !== dayNum ? d : { ...d, ...patch })),
      }));
    },
    []
  );

  const upsertPlanB = useCallback(
    (dayNum: number, pb: PlanBItem, isEdit: boolean) => {
      setPersistedState((s) => ({
        ...s,
        itinerary: s.itinerary.map((d) => {
          if (d.day !== dayNum) return d;
          const planB = isEdit
            ? d.planB.map((x) => (x.id === pb.id ? pb : x))
            : [...d.planB, pb];
          return { ...d, planB };
        }),
      }));
      showToast(isEdit ? 'Backup updated' : 'Backup added');
    },
    [showToast]
  );

  const deletePlanB = useCallback(
    (dayNum: number, pbId: string) => {
      setPersistedState((s) => ({
        ...s,
        itinerary: s.itinerary.map((d) =>
          d.day !== dayNum ? d : { ...d, planB: d.planB.filter((x) => x.id !== pbId) }
        ),
      }));
      showToast('Backup removed');
    },
    [showToast]
  );

  const swapPlanBIntoDay = useCallback(
    (dayNum: number, pb: PlanBItem, replaceStopId: string | null) => {
      let previousStops: TripStop[] | null = null;

      setPersistedState((s) => {
        const dayObj = s.itinerary.find((d) => d.day === dayNum);
        if (dayObj) previousStops = [...dayObj.stops];

        return {
          ...s,
          itinerary: s.itinerary.map((d) => {
            if (d.day !== dayNum) return d;

            if (replaceStopId) {
              const target = d.stops.find((st) => st.id === replaceStopId);
              const replacement: TripStop = {
                id: 'pb_swap_' + Date.now(),
                time: target?.time || 'Flexible',
                drive: '',
                tag: `Plan B · ${pb.tag || 'Backup'}`,
                title: pb.title,
                notes: pb.note ? `• ${pb.note}` : '',
                gmaps: pb.q || `${pb.title}, El Salvador`,
                waze: pb.q || `${pb.title}, El Salvador`,
                done: false,
                isPlanB: true,
              };
              return {
                ...d,
                stops: d.stops.map((st) => (st.id === replaceStopId ? replacement : st)),
              };
            }

            const inserted: TripStop = {
              id: 'pb_add_' + Date.now(),
              time: 'Flex / Plan B',
              drive: '',
              tag: `Plan B · ${pb.tag || 'Backup'}`,
              title: pb.title,
              notes: pb.note ? `• ${pb.note}` : '',
              gmaps: pb.q || `${pb.title}, El Salvador`,
              waze: pb.q || `${pb.title}, El Salvador`,
              done: false,
              isPlanB: true,
            };
            return { ...d, stops: [...d.stops, inserted] };
          }),
        };
      });

      showToast(replaceStopId ? `Swapped in "${pb.title}"` : `Added Plan B "${pb.title}"`, {
        undoLabel: 'Undo',
        onUndo: () => {
          if (!previousStops) return;
          const restored = previousStops;
          setPersistedState((s) => ({
            ...s,
            itinerary: s.itinerary.map((d) => (d.day !== dayNum ? d : { ...d, stops: restored })),
          }));
          showToast('Restored original plan');
        },
      });
    },
    [showToast]
  );

  const upsertRouteLeg = useCallback(
    (leg: RouteLeg, isEdit: boolean) => {
      setPersistedState((s) => ({
        ...s,
        route: isEdit ? s.route.map((r) => (r.id === leg.id ? { ...r, ...leg } : r)) : [...s.route, leg],
      }));
      showToast(isEdit ? 'Route updated' : 'Leg added');
    },
    [showToast]
  );

  const deleteRouteLeg = useCallback(
    (legId: string) => {
      setPersistedState((s) => ({ ...s, route: s.route.filter((r) => r.id !== legId) }));
      showToast('Leg deleted');
    },
    [showToast]
  );

  const toggleListItem = useCallback((cat: ListCategory, itemId: string) => {
    setPersistedState((s) => ({
      ...s,
      lists: {
        ...s.lists,
        [cat]: s.lists[cat].map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)),
      },
    }));
  }, []);

  const addListItem = useCallback(
    (cat: ListCategory, text: string, note: string, region?: ChecklistRegion) => {
      setPersistedState((s) => ({
        ...s,
        lists: {
          ...s.lists,
          [cat]: [
            ...s.lists[cat],
            {
              id: 'li_' + Date.now(),
              group: cat === 'pretrip' ? 'Custom Added' : 'Custom',
              region: cat === 'pretrip' ? undefined : region || 'nationwide',
              text,
              note,
              q: `${text}, El Salvador`,
              done: false,
            },
          ],
        },
      }));
      showToast('Item added');
    },
    [showToast]
  );

  const updateListItem = useCallback(
    (
      cat: ListCategory,
      itemId: string,
      patch: Partial<Pick<ListItem, 'text' | 'note' | 'region' | 'group'>>
    ) => {
      setPersistedState((s) => ({
        ...s,
        lists: {
          ...s.lists,
          [cat]: s.lists[cat].map((item) =>
            item.id === itemId ? { ...item, ...patch } : item
          ),
        },
      }));
      showToast('Item updated');
    },
    [showToast]
  );

  const deleteListItem = useCallback(
    (cat: ListCategory, itemId: string) => {
      setPersistedState((s) => ({
        ...s,
        lists: {
          ...s.lists,
          [cat]: s.lists[cat].filter((i) => i.id !== itemId),
        },
      }));
      showToast('Item removed');
    },
    [showToast]
  );

  const upsertBase = useCallback(
    (base: HomeBase, isEdit: boolean) => {
      setPersistedState((s) => ({
        ...s,
        bases: isEdit ? s.bases.map((b) => (b.id === base.id ? { ...b, ...base } : b)) : [...s.bases, base],
      }));
      showToast('Base saved');
    },
    [showToast]
  );

  const deleteBase = useCallback(
    (baseId: string) => {
      setPersistedState((s) => ({ ...s, bases: s.bases.filter((b) => b.id !== baseId) }));
      showToast('Base deleted');
    },
    [showToast]
  );

  const updateLogistics = useCallback(
    (patch: Partial<LogisticsInfo>) => {
      setPersistedState((s) => ({ ...s, logistics: { ...s.logistics, ...patch } }));
      showToast('Logistics updated');
    },
    [showToast]
  );

  const upsertEmergency = useCallback(
    (em: EmergencyContact, isEdit: boolean) => {
      setPersistedState((s) => ({
        ...s,
        emergency: isEdit ? s.emergency.map((x) => (x.id === em.id ? em : x)) : [...s.emergency, em],
      }));
      showToast('Contact saved');
    },
    [showToast]
  );

  const deleteEmergency = useCallback(
    (emId: string) => {
      setPersistedState((s) => ({ ...s, emergency: s.emergency.filter((x) => x.id !== emId) }));
      showToast('Contact deleted');
    },
    [showToast]
  );

  const importBackupJSON = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText.trim());
        if (!parsed || !Array.isArray(parsed.itinerary) || !parsed.lists) {
          return { ok: false, error: 'Invalid backup structure. Expects itinerary and lists.' };
        }
        const migrated = migrateToV5(parsed);
        setPersistedState(migrated);
        showToast('Backup restored');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON. Please check the file or text.' };
      }
    },
    [showToast]
  );

  const resetToDefaults = useCallback(() => {
    setPersistedState(getDefaultState());
    showToast('Reset to verified defaults');
  }, [showToast]);

  return (
    <TripContext.Provider
      value={{
        state,
        devFixture,
        setDevFixture,
        toast,
        showToast,
        dismissToast,
        setTheme,
        toggleTheme,
        toggleStopDone,
        selectStopOption,
        moveStop,
        reorderStops,
        upsertStop,
        deleteStop,
        updateDayMeta,
        upsertPlanB,
        deletePlanB,
        swapPlanBIntoDay,
        upsertRouteLeg,
        deleteRouteLeg,
        toggleListItem,
        addListItem,
        updateListItem,
        deleteListItem,
        upsertBase,
        deleteBase,
        updateLogistics,
        upsertEmergency,
        deleteEmergency,
        importBackupJSON,
        resetToDefaults,
      }}
    >
      {children}
    </TripContext.Provider>
  );
};

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
}
