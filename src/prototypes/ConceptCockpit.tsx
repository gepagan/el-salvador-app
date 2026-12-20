import React, { useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, animate, type PanInfo } from 'framer-motion';
import { useTrip } from '../context/TripContext';
import type { ListCategory, TripPart, TripStop } from '../types/trip';
import {
  EL_SALVADOR_OUTLINE_PATH,
  HIGHLAND_CONTOUR_PATH,
  MAP_HEIGHT,
  MAP_LAKES,
  MAP_VOLCANOES,
  MAP_WIDTH,
  projectCoord,
} from '../data/elSalvadorGeo';
import { getSunsetArcData, gmapsSearch, wazeSearch } from '../utils/helpers';
import { ProtoPlanBSheet, ProtoStopSheet } from './SharedModals';
import { SosSheet } from '../components/widgets/SosSheet';
import {
  IconBolt,
  IconCar,
  IconCheck,
  IconEdit,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSos,
  IconSunset,
} from '../components/icons/CustomIcons';
import './cockpit.css';

const LEGS: { part: TripPart; label: string; dates: string; viewBox: string }[] = [
  { part: 'p1', label: 'San Salvador', dates: 'Jan 5–10', viewBox: '165 110 155 155' },
  { part: 'p2', label: 'Western Loop', dates: 'Jan 10–13', viewBox: '65 92 165 145' },
  { part: 'p3', label: 'Coast & Finale', dates: 'Jan 13–19', viewBox: '130 122 195 160' },
];

type DrawerMode = 'stops' | 'lists' | 'notes';

export const ConceptCockpit: React.FC = () => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    updateDayMeta,
    toggleListItem,
    showToast,
  } = useTrip();

  const [activePart, setActivePart] = useState<TripPart>('p1');
  const [activeDay, setActiveDay] = useState(1);
  const [drawerExpanded, setDrawerExpanded] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerMode>('stops');
  const [listCat, setListCat] = useState<ListCategory>('pretrip');
  const [selectedLegId, setSelectedLegId] = useState<string | null>(null);

  const [editStop, setEditStop] = useState<{ open: boolean; stop: TripStop | null }>({
    open: false,
    stop: null,
  });
  const [planBOpen, setPlanBOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  const dragY = useMotionValue(0);
  const noteTimer = useRef<number | null>(null);

  const legDays = state.itinerary.filter((d) => d.part === activePart);
  const dayObj = legDays.find((d) => d.day === activeDay) || legDays[0] || state.itinerary[0];
  const currentLeg = LEGS.find((l) => l.part === activePart) || LEGS[0];
  const sun = getSunsetArcData(dayObj.sunset, dayObj.sunrise);

  const selectLeg = (part: TripPart) => {
    setActivePart(part);
    const first = state.itinerary.find((d) => d.part === part);
    if (first) setActiveDay(first.day);
  };

  const handleDrawerDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!drawerExpanded && (info.offset.y < -55 || info.velocity.y < -350)) {
      setDrawerExpanded(true);
    } else if (drawerExpanded && (info.offset.y > 55 || info.velocity.y > 350)) {
      setDrawerExpanded(false);
    }
    animate(dragY, 0, { type: 'spring', bounce: 0, duration: 0.28, velocity: info.velocity.y });
  };

  const routePoints = useMemo(
    () =>
      state.route
        .filter((r) => r.lat != null && r.lng != null)
        .map((r, i) => ({
          ...r,
          order: i + 1,
          ...projectCoord(r.lat!, r.lng!),
        })),
    [state.route]
  );

  const selectedRoutePin = routePoints.find((p) => p.id === selectedLegId) || null;

  return (
    <div className="ck-root">
      {/* Persistent Route-Leg Header Bar */}
      <header className="ck-header">
        <div className="ck-leg-bar" role="tablist" aria-label="Route legs">
          {LEGS.map((l) => (
            <button
              key={l.part}
              type="button"
              role="tab"
              aria-selected={activePart === l.part}
              className={`ck-leg-btn ${activePart === l.part ? 'active' : ''}`}
              onClick={() => selectLeg(l.part)}
            >
              <span className="ck-leg-title">{l.label}</span>
              <span className="ck-leg-dates tabular">{l.dates}</span>
            </button>
          ))}
        </div>

        {/* High-Contrast Beat-the-Dark Telemetry Bar + SOS */}
        <div className="ck-telemetry">
          <div className="ck-tel-item">
            <IconSunset size={14} />
            <span className="ck-tel-k">Sunset</span>
            <strong className="tabular">{sun.sunsetLabel}</strong>
          </div>
          <div className="ck-tel-divider" />
          <div className="ck-tel-item">
            <span className="ck-tel-k">Golden</span>
            <strong className="tabular">{sun.goldenLabel}</strong>
          </div>
          <div className="ck-tel-divider" />
          <div className="ck-tel-status tabular">{sun.liveText}</div>
          <button
            type="button"
            className="ck-sos-btn"
            onClick={() => setSosOpen(true)}
            aria-label="Emergency Quick Dial"
          >
            <IconSos size={13} /> SOS
          </button>
        </div>
      </header>

      {/* Map-First Full-Bleed Topographic GPS Viewport */}
      <div className={`ck-map-stage ${drawerExpanded ? 'dimmed' : ''}`}>
        <svg viewBox={currentLeg.viewBox} className="ck-map-svg" role="img" aria-label="Tactical GPS route map">
          {/* Topographic Grid */}
          {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((g) => (
            <g key={g} opacity="0.16">
              <line x1={g} y1="0" x2={g} y2={MAP_HEIGHT} stroke="#94A3B8" strokeWidth="0.4" />
              <line x1="0" y1={g} x2={MAP_WIDTH} y2={g} stroke="#94A3B8" strokeWidth="0.4" />
            </g>
          ))}
          <path d={EL_SALVADOR_OUTLINE_PATH} fill="#0F141D" stroke="rgba(245, 158, 11, 0.35)" strokeWidth="0.9" />
          <path d={HIGHLAND_CONTOUR_PATH} fill="rgba(245, 158, 11, 0.04)" stroke="rgba(148, 163, 184, 0.22)" strokeWidth="0.6" strokeDasharray="2 2" />
          {MAP_LAKES.map((lk) => (
            <path key={lk.id} d={lk.path} fill="rgba(56, 189, 248, 0.22)" stroke="rgba(56, 189, 248, 0.6)" strokeWidth="0.6" />
          ))}
          {MAP_VOLCANOES.map((v) => (
            <polygon
              key={v.id}
              points={`${v.x},${v.y - 2.6} ${v.x - 2.2},${v.y + 1.8} ${v.x + 2.2},${v.y + 1.8}`}
              fill="#FF5E3A"
              opacity="0.7"
            />
          ))}
          {/* Route polyline */}
          {routePoints.slice(0, -1).map((pt, i) => {
            const next = routePoints[i + 1];
            const isActiveLeg = next.part === activePart || pt.part === activePart;
            return (
              <line
                key={pt.id}
                x1={pt.x}
                y1={pt.y}
                x2={next.x}
                y2={next.y}
                stroke={isActiveLeg ? '#F59E0B' : '#475569'}
                strokeWidth={isActiveLeg ? 1.7 : 0.9}
                strokeDasharray="3 2"
              />
            );
          })}
          {/* Waypoint pins */}
          {routePoints.map((pt) => {
            const active = pt.part === activePart;
            const selected = pt.id === selectedLegId;
            return (
              <g
                key={pt.id}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setSelectedLegId(pt.id);
                  if (pt.day) {
                    setActivePart(pt.part);
                    setActiveDay(pt.day);
                  }
                }}
              >
                {selected && <circle cx={pt.x} cy={pt.y} r="9" fill="#FF5E3A" opacity="0.28" />}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={active ? 5.2 : 3.5}
                  fill={selected ? '#FF5E3A' : active ? '#F59E0B' : '#334155'}
                  stroke="#05070A"
                  strokeWidth="1"
                />
                <text
                  x={pt.x}
                  y={pt.y + 1.9}
                  textAnchor="middle"
                  fill="#05070A"
                  fontSize="4.6"
                  fontWeight="800"
                  style={{ pointerEvents: 'none' }}
                >
                  {pt.order}
                </text>
              </g>
            );
          })}
        </svg>

        {selectedRoutePin && (
          <div className="ck-pin-chip">
            <div className="min-w-0">
              <div className="ck-pin-k tabular">WP {selectedRoutePin.order} · {selectedRoutePin.driveToNext || 'Final leg'}</div>
              <div className="ck-pin-t">{selectedRoutePin.name}</div>
            </div>
            <a
              className="ck-pin-go"
              href={wazeSearch(selectedRoutePin.query)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconNavArrow size={12} /> Waze
            </a>
          </div>
        )}
      </div>

      {/* Expandable 1:1 Draggable Split Cockpit Drawer */}
      <motion.section
        className={`ck-drawer ${drawerExpanded ? 'expanded' : ''}`}
        style={{ y: dragY }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.18}
        dragMomentum={false}
        onDragEnd={handleDrawerDragEnd}
      >
        <div
          className="ck-drawer-handle-bar"
          onClick={() => setDrawerExpanded((v) => !v)}
          role="button"
          tabIndex={0}
          aria-label={drawerExpanded ? 'Collapse drawer to show map' : 'Expand drawer full screen'}
        >
          <div className="ck-handle-pill" />
          <div className="ck-drawer-top-row">
            <div className="min-w-0">
              <div className="ck-day-eyebrow tabular">
                Day {dayObj.day} · {dayObj.dow} {dayObj.date} · {dayObj.driving || 'Local'}
              </div>
              <h1 className="ck-day-title">{dayObj.title}</h1>
            </div>
            <span className="ck-expand-hint">{drawerExpanded ? 'Show map ↓' : 'Expand ↑'}</span>
          </div>
        </div>

        {/* Day Pills for Active Leg + Quick Plan B */}
        <div className="ck-day-strip">
          {legDays.map((d) => (
            <button
              key={d.day}
              type="button"
              className={`ck-day-pill tabular ${d.day === dayObj.day ? 'active' : ''}`}
              onClick={() => setActiveDay(d.day)}
            >
              D{d.day} · {d.date}
            </button>
          ))}
          <button
            type="button"
            className="ck-planb-chip"
            onClick={() => setPlanBOpen(true)}
          >
            <IconBolt size={12} /> Plan B ({dayObj.planB.length})
          </button>
        </div>

        {/* Drawer Sub-Tabs */}
        <div className="ck-drawer-tabs">
          <button
            type="button"
            className={drawerTab === 'stops' ? 'active' : ''}
            onClick={() => setDrawerTab('stops')}
          >
            Stops ({dayObj.stops.length})
          </button>
          <button
            type="button"
            className={drawerTab === 'lists' ? 'active' : ''}
            onClick={() => setDrawerTab('lists')}
          >
            Checklists
          </button>
          <button
            type="button"
            className={drawerTab === 'notes' ? 'active' : ''}
            onClick={() => setDrawerTab('notes')}
          >
            Notes
          </button>
          <button
            type="button"
            className="ck-add-mini"
            onClick={() => setEditStop({ open: true, stop: null })}
          >
            <IconPlus size={12} /> Stop
          </button>
        </div>

        {/* Scrollable Drawer Body */}
        <div className="ck-drawer-body" onPointerDownCapture={(e) => e.stopPropagation()}>
          {drawerTab === 'stops' && (
            <div className="ck-stop-list">
              {dayObj.stops.map((st) => {
                const hasOpts = Array.isArray(st.options) && st.options.length === 2;
                return (
                  <div key={st.id} className={`ck-stop-row ${st.done ? 'done' : ''}`}>
                    <div className="ck-stop-top">
                      <button
                        type="button"
                        className={`ck-chk ${st.done ? 'checked' : ''}`}
                        onClick={() => toggleStopDone(dayObj.day, st.id)}
                      >
                        {st.done && <IconCheck size={12} />}
                      </button>
                      <span className="ck-time tabular">{st.time || 'FLEX'}</span>
                      {st.drive && (
                        <span className="ck-drive tabular">
                          <IconCar size={11} /> {st.drive}
                        </span>
                      )}
                      <button
                        type="button"
                        className="ck-edit-btn"
                        onClick={() => setEditStop({ open: true, stop: st })}
                        aria-label={`Edit ${st.title}`}
                      >
                        <IconEdit size={12} />
                      </button>
                    </div>
                    <div className="ck-stop-title">{st.title}</div>
                    {st.notes && !hasOpts && <div className="ck-stop-notes">{st.notes}</div>}
                    {hasOpts && st.options && (
                      <div className="ck-opts">
                        {st.options.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`ck-opt ${st.selectedOption === opt.id ? 'selected' : ''}`}
                            onClick={() =>
                              selectStopOption(
                                dayObj.day,
                                st.id,
                                st.selectedOption === opt.id ? null : opt.id
                              )
                            }
                          >
                            <strong>Option {opt.id}</strong> · {opt.title}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="ck-nav-links">
                      <a href={wazeSearch(st.waze || st.title)} target="_blank" rel="noopener noreferrer">
                        <IconNavArrow size={11} /> Waze
                      </a>
                      <a href={gmapsSearch(st.gmaps || st.title)} target="_blank" rel="noopener noreferrer">
                        <IconPin size={11} /> Maps
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {drawerTab === 'lists' && (
            <div>
              <div className="ck-list-cats">
                {(
                  [
                    ['pretrip', 'Pre-Trip'],
                    ['places', 'Places'],
                    ['eat', 'Restaurants'],
                    ['foods', 'Foods'],
                  ] as [ListCategory, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={listCat === k ? 'active' : ''}
                    onClick={() => setListCat(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="ck-stop-list">
                {(state.lists[listCat] || []).map((item) => (
                  <div
                    key={item.id}
                    className={`ck-check-row ${item.done ? 'done' : ''}`}
                    onClick={() => toggleListItem(listCat, item.id)}
                  >
                    <span className={`ck-chk ${item.done ? 'checked' : ''}`}>
                      {item.done && <IconCheck size={12} />}
                    </span>
                    <div className="min-w-0">
                      <div className="ck-check-t">{item.text}</div>
                      {item.note && <div className="ck-check-n">{item.note}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {drawerTab === 'notes' && (
            <div className="ck-notes-pane">
              <div className="ck-day-eyebrow">Day {dayObj.day} cockpit log (auto-saved offline)</div>
              <textarea
                key={dayObj.day}
                className="ck-textarea"
                defaultValue={dayObj.notes}
                placeholder="Log parking codes, Avis odometer, fuel stops, or quick reminders..."
                onChange={(e) => {
                  const val = e.target.value;
                  if (noteTimer.current) window.clearTimeout(noteTimer.current);
                  noteTimer.current = window.setTimeout(() => {
                    updateDayMeta(dayObj.day, { notes: val });
                    showToast('Cockpit log saved');
                  }, 600);
                }}
              />
            </div>
          )}
        </div>
      </motion.section>

      <ProtoStopSheet
        open={editStop.open}
        dayNum={dayObj.day}
        stop={editStop.stop}
        onClose={() => setEditStop({ open: false, stop: null })}
      />
      <ProtoPlanBSheet open={planBOpen} dayObj={dayObj} onClose={() => setPlanBOpen(false)} />
      <SosSheet open={sosOpen} onClose={() => setSosOpen(false)} />
    </div>
  );
};
