import React, { useRef, useState } from 'react';
import { useTrip } from '../context/TripContext';
import type { ListCategory, TripPart, TripStop } from '../types/trip';
import {
  getSunsetArcData,
  gmapsDir,
  gmapsSearch,
  pluralize,
  telHref,
  wazeSearch,
} from '../utils/helpers';
import { ProtoPlanBSheet, ProtoStopSheet } from './SharedModals';
import { SosSheet } from '../components/widgets/SosSheet';
import {
  IconBolt,
  IconCar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconEdit,
  IconNavArrow,
  IconPhone,
  IconPin,
  IconPlus,
  IconSunset,
} from '../components/icons/CustomIcons';
import './editorial.css';

type EdTab = 'today' | 'route' | 'lists' | 'sos';

const PART_CHAPTER: Record<TripPart, { roman: string; name: string; plateCaption: string }> = {
  p1: {
    roman: 'Chapter I',
    name: 'San Salvador & Volcano Rim',
    plateCaption: 'San Benito · Centro Histórico · El Boquerón',
  },
  p2: {
    roman: 'Chapter II',
    name: 'Western Highlands & Caldera',
    plateCaption: 'Juayúa · Termales Santa Teresa · Lake Coatepeque',
  },
  p3: {
    roman: 'Chapter III',
    name: 'Pacific Coast & Colonial Finale',
    plateCaption: 'Surf City · El Tunco · Suchitoto · El Zonte',
  },
};

export const ConceptEditorial: React.FC = () => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    updateDayMeta,
    toggleListItem,
    addListItem,
    showToast,
  } = useTrip();

  const [tab, setTab] = useState<EdTab>('today');
  const [dayNum, setDayNum] = useState(1);
  const [listCat, setListCat] = useState<ListCategory>('pretrip');
  const [newListDraft, setNewListDraft] = useState('');

  const [editStop, setEditStop] = useState<{ open: boolean; stop: TripStop | null }>({
    open: false,
    stop: null,
  });
  const [planBOpen, setPlanBOpen] = useState(false);
  const [sosEditOpen, setSosEditOpen] = useState(false);

  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const noteTimer = useRef<number | null>(null);

  const dayObj = state.itinerary.find((d) => d.day === dayNum) || state.itinerary[0];
  const chapter = PART_CHAPTER[dayObj.part];
  const sun = getSunsetArcData(dayObj.sunset, dayObj.sunrise);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && dayNum < state.itinerary.length) setDayNum((d) => d + 1);
      else if (dx > 0 && dayNum > 1) setDayNum((d) => d - 1);
    }
  };

  return (
    <div className="ed-root" data-ed-part={dayObj.part}>
      {/* Editorial Masthead */}
      <header className="ed-masthead">
        <div className="ed-masthead-meta">
          <span>El Salvador · Jan 5–19, 2027</span>
          <span className="tabular">Avis SAL · {dayObj.travelers}</span>
        </div>
        <div className="ed-masthead-rule" />
      </header>

      <main className="ed-main">
        {tab === 'today' && (
          <div className="ed-story-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            {/* Full-bleed Photography-Frame Story Plate */}
            <article className="ed-story-card">
              <div className="ed-plate">
                <EditorialPlate part={dayObj.part} />
                <div className="ed-plate-caption">
                  <span>{chapter.roman} — {chapter.name}</span>
                  <span>{chapter.plateCaption}</span>
                </div>
              </div>

              {/* Story Header */}
              <div className="ed-story-head">
                <div className="ed-day-nav-row">
                  <button
                    type="button"
                    className="ed-arrow-btn"
                    disabled={dayNum <= 1}
                    onClick={() => setDayNum((d) => Math.max(1, d - 1))}
                    aria-label="Previous day"
                  >
                    <IconChevronLeft size={16} />
                  </button>
                  <div className="ed-day-counter tabular">
                    Day {String(dayObj.day).padStart(2, '0')} / 15 · {dayObj.dow}, {dayObj.date}
                  </div>
                  <button
                    type="button"
                    className="ed-arrow-btn"
                    disabled={dayNum >= state.itinerary.length}
                    onClick={() => setDayNum((d) => Math.min(state.itinerary.length, d + 1))}
                    aria-label="Next day"
                  >
                    <IconChevronRight size={16} />
                  </button>
                </div>

                <h1 className="ed-h1">{dayObj.title}</h1>

                {/* Clean Editorial Metadata Strip */}
                <div className="ed-meta-strip">
                  <div>
                    <span className="ed-meta-k">Base</span>
                    <span className="ed-meta-v">{dayObj.overnight}</span>
                  </div>
                  <div>
                    <span className="ed-meta-k">Drive</span>
                    <span className="ed-meta-v tabular">{dayObj.driving || 'Local'}</span>
                  </div>
                  <div>
                    <span className="ed-meta-k">Sunset</span>
                    <span className="ed-meta-v tabular ed-terracotta">{sun.sunsetLabel}</span>
                  </div>
                </div>

                {/* Golden Hour Editorial Ribbon */}
                <div className="ed-sunset-ribbon">
                  <div className="ed-sunset-left">
                    <IconSunset size={15} />
                    <span>
                      Golden hour <strong>{sun.goldenLabel}</strong> · {sun.liveText}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ed-planb-link"
                    onClick={() => setPlanBOpen(true)}
                  >
                    <IconBolt size={13} /> Plan B ({dayObj.planB.length})
                  </button>
                </div>
              </div>

              {/* Scannable Day Scrubber Dots */}
              <div className="ed-day-dots" role="tablist" aria-label="Jump to day">
                {state.itinerary.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    className={`ed-dot-btn ${d.day === dayObj.day ? 'active' : ''} part-${d.part}`}
                    onClick={() => setDayNum(d.day)}
                    aria-label={`Day ${d.day}: ${d.date}`}
                  >
                    <span className="tabular">{d.day}</span>
                  </button>
                ))}
              </div>

              {/* Editorial Itinerary Entries */}
              <div className="ed-entries-head">
                <h2 className="ed-h2">Field Schedule</h2>
                <button
                  type="button"
                  className="ed-text-action"
                  onClick={() => setEditStop({ open: true, stop: null })}
                >
                  <IconPlus size={13} /> Add stop
                </button>
              </div>

              <div className="ed-entries">
                {dayObj.stops.map((stop) => {
                  const hasOpts = Array.isArray(stop.options) && stop.options.length === 2;
                  return (
                    <div key={stop.id} className={`ed-entry ${stop.done ? 'done' : ''}`}>
                      <div className="ed-entry-top">
                        <button
                          type="button"
                          className={`ed-check ${stop.done ? 'checked' : ''}`}
                          onClick={() => toggleStopDone(dayObj.day, stop.id)}
                          aria-label={`Toggle ${stop.title}`}
                        >
                          {stop.done && <IconCheck size={12} />}
                        </button>
                        <div className="ed-entry-time tabular">
                          {stop.time || 'Flexible'}
                          {stop.drive ? ` · ${stop.drive}` : ''}
                        </div>
                        <button
                          type="button"
                          className="ed-icon-edit"
                          onClick={() => setEditStop({ open: true, stop })}
                          aria-label={`Edit ${stop.title}`}
                        >
                          <IconEdit size={13} />
                        </button>
                      </div>

                      <h3 className="ed-entry-title">{stop.title}</h3>
                      {stop.notes && !hasOpts && <p className="ed-entry-notes">{stop.notes}</p>}

                      {hasOpts && stop.options && (
                        <div className="ed-options">
                          {stop.options.map((opt) => {
                            const selected = stop.selectedOption === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                className={`ed-opt-card ${selected ? 'selected' : ''}`}
                                onClick={() =>
                                  selectStopOption(dayObj.day, stop.id, selected ? null : opt.id)
                                }
                              >
                                <div className="ed-opt-k">
                                  Option {opt.id} · {opt.badge}
                                  {selected ? ' ✓' : ''}
                                </div>
                                <div className="ed-opt-t">{opt.title}</div>
                                <div className="ed-opt-n">{opt.notes}</div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="ed-entry-links">
                        <a
                          href={gmapsSearch(stop.gmaps || stop.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <IconPin size={12} /> Google Maps
                        </a>
                        <a
                          href={wazeSearch(stop.waze || stop.gmaps || stop.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <IconNavArrow size={12} /> Waze
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Editorial Journal Notes */}
              <div className="ed-notes-box">
                <label className="ed-notes-label" htmlFor="ed-day-notes">
                  Field notes · Day {dayObj.day} (saved offline)
                </label>
                <textarea
                  id="ed-day-notes"
                  className="ed-textarea"
                  key={dayObj.day}
                  defaultValue={dayObj.notes}
                  placeholder="Confirmation numbers, favorite pupusa spots, parking notes..."
                  onChange={(e) => {
                    const val = e.target.value;
                    if (noteTimer.current) window.clearTimeout(noteTimer.current);
                    noteTimer.current = window.setTimeout(() => {
                      updateDayMeta(dayObj.day, { notes: val });
                      showToast('Field note saved');
                    }, 600);
                  }}
                />
              </div>
            </article>
          </div>
        )}

        {tab === 'route' && (
          <section className="ed-section">
            <h1 className="ed-h1">The 15-Day Route</h1>
            <p className="ed-lead">
              San Salvador base (Jan 5–10) → Western Highlands loop (Jan 10–13) → Coast &amp; Suchitoto (Jan 13–19).
            </p>
            <div className="ed-route-list">
              {state.route.map((leg, i) => {
                const prev = i > 0 ? state.route[i - 1] : null;
                return (
                  <div key={leg.id} className="ed-route-item">
                    <div className="ed-route-num tabular">{String(i + 1).padStart(2, '0')}</div>
                    <div className="min-w-0" style={{ flex: 1 }}>
                      <div className="ed-route-stage">{leg.stage}</div>
                      <h3 className="ed-entry-title">{leg.name}</h3>
                      <p className="ed-entry-notes">{leg.note}</p>
                      {leg.driveToNext && (
                        <div className="ed-route-drive">
                          <IconCar size={12} /> Next: {leg.driveToNext}
                        </div>
                      )}
                      <div className="ed-entry-links">
                        <a
                          href={prev ? gmapsDir(prev.query, leg.query) : gmapsSearch(leg.query)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <IconPin size={12} /> {prev ? 'Directions' : 'Map'}
                        </a>
                        {leg.day && (
                          <button
                            type="button"
                            className="ed-inline-jump"
                            onClick={() => {
                              setDayNum(leg.day!);
                              setTab('today');
                            }}
                          >
                            Open Day {leg.day} →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'lists' && (
          <section className="ed-section">
            <h1 className="ed-h1">Packing &amp; Index</h1>
            <div className="ed-list-tabs">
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
                  className={`ed-list-tab ${listCat === k ? 'active' : ''}`}
                  onClick={() => setListCat(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <form
              className="ed-add-row"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newListDraft.trim()) return;
                addListItem(listCat, newListDraft.trim(), '');
                setNewListDraft('');
              }}
            >
              <input
                type="text"
                className="ed-input"
                value={newListDraft}
                onChange={(e) => setNewListDraft(e.target.value)}
                placeholder="Add new checklist item..."
              />
              <button type="submit" className="ed-btn-dark">
                Add
              </button>
            </form>

            <div className="ed-check-list">
              {(state.lists[listCat] || []).map((item) => (
                <div
                  key={item.id}
                  className={`ed-check-row ${item.done ? 'done' : ''}`}
                  onClick={() => toggleListItem(listCat, item.id)}
                  role="checkbox"
                  aria-checked={item.done}
                  tabIndex={0}
                >
                  <span className={`ed-check ${item.done ? 'checked' : ''}`}>
                    {item.done && <IconCheck size={12} />}
                  </span>
                  <div className="min-w-0" style={{ flex: 1 }}>
                    <div className="ed-check-title">{item.text}</div>
                    {item.note && <div className="ed-check-note">{item.note}</div>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'sos' && (
          <section className="ed-section">
            <div className="ed-entries-head">
              <h1 className="ed-h1">Safety &amp; Dial</h1>
              <button type="button" className="ed-text-action" onClick={() => setSosEditOpen(true)}>
                <IconEdit size={13} /> Edit
              </button>
            </div>
            <p className="ed-lead">
              Verified offline El Salvador numbers. Tap any card to dial immediately via cellular.
            </p>
            <div className="ed-sos-grid">
              {state.emergency.map((em) => (
                <a key={em.id} className="ed-sos-card" href={telHref(em.number)}>
                  <div className="ed-sos-label">{em.label}</div>
                  <div className="ed-sos-num tabular">
                    <IconPhone size={14} /> {em.number || 'Tap Edit to add'}
                  </div>
                  {em.note && <div className="ed-sos-note">{em.note}</div>}
                </a>
              ))}
            </div>

            <div className="ed-avis-card">
              <div className="ed-opt-k">Avis Rental · SAL Airport</div>
              <div className="ed-opt-t">{state.logistics.carLocation}</div>
              <p className="ed-entry-notes">{state.logistics.carNotes}</p>
            </div>
          </section>
        )}
      </main>

      {/* Fixed Floating Editorial Bottom Pill Dock (Today | Route | Lists | SOS) */}
      <nav className="ed-dock-wrap" aria-label="Editorial navigation">
        <div className="ed-dock">
          {(
            [
              ['today', 'Today'],
              ['route', 'Route'],
              ['lists', 'Lists'],
              ['sos', 'SOS'],
            ] as [EdTab, string][]
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={`ed-dock-btn ${tab === k ? 'active' : ''}`}
              onClick={() => {
                setTab(k);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </nav>

      <ProtoStopSheet
        open={editStop.open}
        dayNum={dayObj.day}
        stop={editStop.stop}
        onClose={() => setEditStop({ open: false, stop: null })}
      />
      <ProtoPlanBSheet open={planBOpen} dayObj={dayObj} onClose={() => setPlanBOpen(false)} />
      <SosSheet open={sosEditOpen} initialMode="manage" onClose={() => setSosEditOpen(false)} />
    </div>
  );
};

/* Subtle Photography-Frame Editorial Travel Plates */
const EditorialPlate: React.FC<{ part: TripPart }> = ({ part }) => {
  if (part === 'p1') {
    return (
      <svg viewBox="0 0 420 180" preserveAspectRatio="xMidYMid slice" className="ed-plate-svg">
        <defs>
          <linearGradient id="edP1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6D5C3" />
            <stop offset="55%" stopColor="#D6A984" />
            <stop offset="100%" stopColor="#7C4D3A" />
          </linearGradient>
        </defs>
        <rect width="420" height="180" fill="url(#edP1)" />
        <circle cx="318" cy="56" r="24" fill="#FFF7ED" opacity="0.82" />
        <path d="M0 142 L95 86 L158 106 L222 52 L262 66 L305 58 L420 124 V180 H0 Z" fill="#3B2A24" opacity="0.85" />
        <path d="M0 158 Q110 132 230 148 T420 142 V180 H0 Z" fill="#1C1917" />
      </svg>
    );
  }
  if (part === 'p2') {
    return (
      <svg viewBox="0 0 420 180" preserveAspectRatio="xMidYMid slice" className="ed-plate-svg">
        <defs>
          <linearGradient id="edP2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D9E4DD" />
            <stop offset="58%" stopColor="#8BA89B" />
            <stop offset="100%" stopColor="#2F4F4F" />
          </linearGradient>
        </defs>
        <rect width="420" height="180" fill="url(#edP2)" />
        <path d="M0 130 L78 78 L142 108 L215 48 L296 98 L368 68 L420 102 V180 H0 Z" fill="#264038" opacity="0.82" />
        <ellipse cx="215" cy="154" rx="175" ry="18" fill="#5D8C85" opacity="0.88" />
        <path d="M0 162 Q120 148 240 164 T420 158 V180 H0 Z" fill="#182924" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 420 180" preserveAspectRatio="xMidYMid slice" className="ed-plate-svg">
      <defs>
        <linearGradient id="edP3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2DFC9" />
          <stop offset="52%" stopColor="#E09F7D" />
          <stop offset="100%" stopColor="#1B4965" />
        </linearGradient>
      </defs>
      <rect width="420" height="180" fill="url(#edP3)" />
      <circle cx="290" cy="104" r="26" fill="#FEF3C7" opacity="0.9" />
      <path d="M68 134 L82 94 L100 88 L116 106 L128 134 Z" fill="#1F2937" />
      <rect x="0" y="130" width="420" height="50" fill="#13384F" />
      <path d="M0 144 Q90 132 180 144 T360 144 T420 140" fill="none" stroke="#E0F2FE" strokeWidth="1.6" opacity="0.55" />
    </svg>
  );
};
