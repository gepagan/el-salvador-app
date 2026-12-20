import React, { useRef, useState } from 'react';
import { useTrip } from '../context/TripContext';
import type { TripPart, TripStop } from '../types/trip';
import { getSunsetArcData, gmapsSearch, pluralize, wazeSearch } from '../utils/helpers';
import { ProtoListsSheet, ProtoPlanBSheet, ProtoStopSheet } from './SharedModals';
import { SosSheet } from '../components/widgets/SosSheet';
import { BottomSheet } from '../components/widgets/BottomSheet';
import { SunArcWidget } from '../components/widgets/SunArcWidget';
import {
  IconBolt,
  IconCar,
  IconCheck,
  IconEdit,
  IconLists,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSos,
  IconSunset,
} from '../components/icons/CustomIcons';
import './passbook.css';

const PASS_LEGS: {
  part: TripPart;
  code: string;
  route: string;
  title: string;
  dates: string;
  nights: string;
}[] = [
  {
    part: 'p1',
    code: 'LEG 01',
    route: 'SAL → SSV',
    title: 'San Salvador Base',
    dates: 'Jan 5 – 10',
    nights: '5 Nights · L arrives Jan 7',
  },
  {
    part: 'p2',
    code: 'LEG 02',
    route: 'JUA → COA',
    title: 'Western Highlands & Lake',
    dates: 'Jan 10 – 13',
    nights: '3 Nights · Termales & Coatepeque',
  },
  {
    part: 'p3',
    code: 'LEG 03',
    route: 'TUN → SAL',
    title: 'Coast, Suchitoto & Finale',
    dates: 'Jan 13 – 19',
    nights: '6 Nights · L departs Jan 18',
  },
];

export const ConceptPassbook: React.FC = () => {
  const {
    state,
    toggleStopDone,
    selectStopOption,
    updateDayMeta,
    showToast,
  } = useTrip();

  const [openLeg, setOpenLeg] = useState<TripPart | null>('p1');
  const [activeDay, setActiveDay] = useState(1);

  const [listsOpen, setListsOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [sunsetOpen, setSunsetOpen] = useState(false);
  const [planBDay, setPlanBDay] = useState<number | null>(null);
  const [editStop, setEditStop] = useState<{ open: boolean; dayNum: number; stop: TripStop | null }>({
    open: false,
    dayNum: 1,
    stop: null,
  });

  const noteTimer = useRef<number | null>(null);

  const activeDayObj = state.itinerary.find((d) => d.day === activeDay) || state.itinerary[0];
  const sun = getSunsetArcData(activeDayObj.sunset, activeDayObj.sunrise);
  const planBDayObj =
    planBDay !== null ? state.itinerary.find((d) => d.day === planBDay) || activeDayObj : activeDayObj;

  const legDays = openLeg ? state.itinerary.filter((d) => d.part === openLeg) : [];

  return (
    <div className="pb-root">
      {/* Crisp Monocle / Wallet Header with Quick-Access Top-Right Pills */}
      <header className="pb-header">
        <div className="min-w-0">
          <div className="pb-brand">El Salvador &apos;27</div>
          <div className="pb-sub tabular">Jan 5–19 · 15-Day Passbook</div>
        </div>
        <div className="pb-quick-pills">
          <button type="button" className="pb-pill" onClick={() => setSunsetOpen(true)}>
            <IconSunset size={13} /> <span className="tabular">{sun.sunsetLabel}</span>
          </button>
          <button type="button" className="pb-pill" onClick={() => setListsOpen(true)}>
            <IconLists size={13} /> Lists
          </button>
          <button type="button" className="pb-pill sos" onClick={() => setSosOpen(true)}>
            <IconSos size={13} /> SOS
          </button>
        </div>
      </header>

      <main className="pb-main">
        {/* Stacked Apple-Wallet Leg Deck (Tap any leg to fan out its days) */}
        <section className="pb-wallet-stack" aria-label="Trip legs wallet stack">
          {PASS_LEGS.map((leg) => {
            const isExpanded = openLeg === leg.part;
            const daysInLeg = state.itinerary.filter((d) => d.part === leg.part);
            const totalStops = daysInLeg.reduce((acc, d) => acc + d.stops.length, 0);
            const doneStops = daysInLeg.reduce(
              (acc, d) => acc + d.stops.filter((s) => s.done).length,
              0
            );
            return (
              <button
                key={leg.part}
                type="button"
                className={`pb-leg-pass leg-${leg.part} ${isExpanded ? 'expanded' : 'stacked'}`}
                onClick={() => {
                  if (isExpanded) {
                    setOpenLeg(null);
                  } else {
                    setOpenLeg(leg.part);
                    if (daysInLeg[0]) setActiveDay(daysInLeg[0].day);
                  }
                }}
              >
                <div className="pb-leg-top">
                  <span className="pb-leg-code tabular">{leg.code}</span>
                  <span className="pb-leg-route tabular">{leg.route}</span>
                  <span className="pb-leg-dates tabular">{leg.dates}</span>
                </div>
                <div className="pb-leg-main">
                  <div className="pb-leg-title">{leg.title}</div>
                  <div className="pb-leg-sub">
                    {leg.nights} · {doneStops}/{totalStops} stops
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Fanned-Out Horizontal Boarding-Pass Card Deck for the Selected Leg */}
        {openLeg ? (
          <section className="pb-deck-section">
            <div className="pb-deck-header">
              <span className="pb-deck-label">
                Swipe day passes ({legDays.length} days)
              </span>
              <div className="pb-deck-jump-dots">
                {legDays.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    className={`pb-mini-day tabular ${d.day === activeDay ? 'active' : ''}`}
                    onClick={() => {
                      setActiveDay(d.day);
                      document
                        .getElementById(`pb-pass-${d.day}`)
                        ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                    }}
                  >
                    D{d.day}
                  </button>
                ))}
              </div>
            </div>

            <div className="pb-horizontal-deck">
              {legDays.map((day) => {
                const daySun = getSunsetArcData(day.sunset, day.sunrise);
                return (
                  <article
                    key={day.day}
                    id={`pb-pass-${day.day}`}
                    className={`pb-boarding-pass band-${day.part}`}
                    onClick={() => setActiveDay(day.day)}
                  >
                    {/* Color-coded Boarding Pass Header Band */}
                    <div className="pb-pass-band">
                      <div className="pb-band-row">
                        <span className="pb-band-code tabular">
                          DAY {String(day.day).padStart(2, '0')} · {day.dow.toUpperCase()} {day.date.toUpperCase()}
                        </span>
                        <span className="pb-band-sunset tabular">
                          <IconSunset size={12} /> {daySun.sunsetLabel}
                        </span>
                      </div>
                      <h2 className="pb-pass-title">{day.title}</h2>
                      <div className="pb-pass-chips">
                        <span className="pb-chip">{day.overnight}</span>
                        <span className="pb-chip tabular">
                          <IconCar size={11} /> {day.driving || 'Local'}
                        </span>
                        <span className="pb-chip">{day.travelers}</span>
                      </div>
                    </div>

                    {/* Boarding-Pass Perforation Tear Line with Side Notches */}
                    <div className="pb-perf" aria-hidden="true">
                      <span className="pb-notch left" />
                      <span className="pb-dash-line" />
                      <span className="pb-notch right" />
                    </div>

                    {/* Ultra-Scannable Stop Stubs */}
                    <div className="pb-pass-body">
                      <div className="pb-body-bar">
                        <span className="pb-body-k tabular">
                          {pluralize(day.stops.length, 'stop')}
                        </span>
                        <div className="pb-body-actions">
                          <button
                            type="button"
                            className="pb-inline-btn amber"
                            onClick={() => setPlanBDay(day.day)}
                          >
                            <IconBolt size={11} /> Plan B ({day.planB.length})
                          </button>
                          <button
                            type="button"
                            className="pb-inline-btn"
                            onClick={() => setEditStop({ open: true, dayNum: day.day, stop: null })}
                          >
                            <IconPlus size={11} /> Stop
                          </button>
                        </div>
                      </div>

                      <div className="pb-stops">
                        {day.stops.map((st) => {
                          const hasOpts = Array.isArray(st.options) && st.options.length === 2;
                          return (
                            <div key={st.id} className={`pb-stop-item ${st.done ? 'done' : ''}`}>
                              <div className="pb-stop-row">
                                <button
                                  type="button"
                                  className={`pb-chk ${st.done ? 'checked' : ''}`}
                                  onClick={() => toggleStopDone(day.day, st.id)}
                                  aria-label={`Toggle ${st.title}`}
                                >
                                  {st.done && <IconCheck size={11} />}
                                </button>
                                <div className="min-w-0" style={{ flex: 1 }}>
                                  <div className="pb-stop-chips">
                                    {st.time && <span className="pb-tag time tabular">{st.time}</span>}
                                    {st.drive && <span className="pb-tag drive tabular">{st.drive}</span>}
                                    {st.tag && <span className="pb-tag">{st.tag}</span>}
                                  </div>
                                  <div className="pb-stop-title">{st.title}</div>
                                  {st.notes && !hasOpts && (
                                    <div className="pb-stop-note">{st.notes}</div>
                                  )}
                                  {hasOpts && st.options && (
                                    <div className="pb-opt-row">
                                      {st.options.map((opt) => (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          className={`pb-opt-chip ${
                                            st.selectedOption === opt.id ? 'selected' : ''
                                          }`}
                                          onClick={() =>
                                            selectStopOption(
                                              day.day,
                                              st.id,
                                              st.selectedOption === opt.id ? null : opt.id
                                            )
                                          }
                                        >
                                          <strong>{opt.id}:</strong> {opt.badge}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  <div className="pb-stop-links">
                                    <a
                                      href={gmapsSearch(st.gmaps || st.title)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <IconPin size={11} /> Maps
                                    </a>
                                    <a
                                      href={wazeSearch(st.waze || st.title)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <IconNavArrow size={11} /> Waze
                                    </a>
                                    <button
                                      type="button"
                                      className="pb-edit-inline"
                                      onClick={() =>
                                        setEditStop({ open: true, dayNum: day.day, stop: st })
                                      }
                                    >
                                      <IconEdit size={11} /> Edit
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Boarding Pass Footer Notes */}
                      <div className="pb-notes-stub">
                        <input
                          type="text"
                          className="pb-note-input"
                          defaultValue={day.notes}
                          placeholder={`Quick note for Day ${day.day} (auto-saved)...`}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (noteTimer.current) window.clearTimeout(noteTimer.current);
                            noteTimer.current = window.setTimeout(() => {
                              updateDayMeta(day.day, { notes: v });
                              showToast(`Day ${day.day} note saved`);
                            }, 600);
                          }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="pb-collapsed-hint">
            Tap any leg pass above to fan out its daily boarding passes.
          </div>
        )}
      </main>

      {/* Quick-Access Sheets */}
      <ProtoListsSheet open={listsOpen} onClose={() => setListsOpen(false)} />
      <SosSheet open={sosOpen} onClose={() => setSosOpen(false)} />
      <ProtoPlanBSheet
        open={planBDay !== null}
        dayObj={planBDayObj}
        onClose={() => setPlanBDay(null)}
      />
      <ProtoStopSheet
        open={editStop.open}
        dayNum={editStop.dayNum}
        stop={editStop.stop}
        onClose={() => setEditStop((s) => ({ ...s, open: false }))}
      />
      <BottomSheet
        open={sunsetOpen}
        title={`Golden Hour · Day ${activeDayObj.day} (${activeDayObj.date})`}
        subtitle="Verified mid-January 2027 El Salvador solar window (UTC-6)"
        onClose={() => setSunsetOpen(false)}
      >
        <SunArcWidget
          dateLabel={`Day ${activeDayObj.day} · ${activeDayObj.date}`}
          sunriseHHMM={activeDayObj.sunrise}
          sunsetHHMM={activeDayObj.sunset}
          caption="Arrive at Termales de Santa Teresa & Lake Coatepeque before sunset."
        />
      </BottomSheet>
    </div>
  );
};
