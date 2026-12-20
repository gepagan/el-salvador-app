import React, { useEffect, useState } from 'react';
import { useTrip } from '../../context/TripContext';
import { PART_META } from '../../data/defaultTripData';
import type { RouteLeg, TripPart } from '../../types/trip';
import { gmapsDir, gmapsSearch, pluralize, wazeSearch } from '../../utils/helpers';
import { ElSalvadorMap } from '../map/ElSalvadorMap';
import { SunArcWidget } from '../widgets/SunArcWidget';
import { BottomSheet } from '../widgets/BottomSheet';
import { IconCar, IconEdit, IconNavArrow, IconPin, IconPlus } from '../icons/CustomIcons';

interface RouteTabProps {
  activeDay: number;
  onJumpToDay: (day: number) => void;
}

export const RouteTab: React.FC<RouteTabProps> = ({ activeDay, onJumpToDay }) => {
  const { state, upsertRouteLeg, deleteRouteLeg } = useTrip();
  const [sheetState, setSheetState] = useState<{ open: boolean; leg: RouteLeg | null }>({
    open: false,
    leg: null,
  });

  const activeDayObj =
    state.itinerary.find((d) => d.day === activeDay) || state.itinerary[0];

  return (
    <div className="panel-pad">
      <div className="section-header-row">
        <div className="min-w-0">
          <h1 className="page-title">Road-Trip Timeline</h1>
          <div className="page-sub">Golden-hour tracker, offline map &amp; Avis driving progression</div>
        </div>
        <button
          type="button"
          className="btn-accent sm"
          onClick={() => setSheetState({ open: true, leg: null })}
        >
          <IconPlus size={14} /> Add leg
        </button>
      </div>

      {/* Golden-Hour "Beat the Dark" Countdown Widget right on the Road-Trip Timeline Tab */}
      {activeDayObj && (
        <SunArcWidget
          dateLabel={`Day ${activeDayObj.day} · ${activeDayObj.date}`}
          sunriseHHMM={activeDayObj.sunrise}
          sunsetHHMM={activeDayObj.sunset}
          caption="Plan mountain & lake approaches (Santa Teresa, Coatepeque, Cerro Verde) before sunset."
        />
      )}

      {/* Interactive Offline El Salvador Map */}
      <ElSalvadorMap onJumpToDay={onJumpToDay} />

      {/* Vertical Road-Trip Progression Timeline */}
      <div className="timeline-section-label tabular">
        Driving progression ({pluralize(state.route.length, 'leg')})
      </div>

      {state.route.length === 0 ? (
        <div className="glass-card empty-state">
          No route legs yet. Tap <strong>+ Add leg</strong> above to build your timeline.
        </div>
      ) : (
        <div className="timeline">
          {state.route.map((leg, idx) => {
            const meta = PART_META[leg.part];
            const prev = idx > 0 ? state.route[idx - 1] : null;
            const dirHref = prev
              ? gmapsDir(prev.query || prev.name, leg.query || leg.name)
              : gmapsSearch(leg.query || leg.name);

            return (
              <div key={leg.id} className="tl-node">
                <div className="tl-dot" style={{ background: meta.color, color: meta.color }} />
                <div className="glass-card tl-card">
                  <div className="tl-card-head">
                    <div className="min-w-0">
                      <div className="tl-stage" style={{ color: meta.color }}>
                        {leg.stage}
                      </div>
                      <div className="tl-name">{leg.name}</div>
                    </div>
                    <button
                      type="button"
                      className="ctrl-btn"
                      onClick={() => setSheetState({ open: true, leg })}
                      aria-label={`Edit ${leg.name}`}
                    >
                      <IconEdit size={12} />
                    </button>
                  </div>
                  {leg.note && <div className="tl-note">{leg.note}</div>}
                  <div className="map-row">
                    <a
                      className="map-btn map-btn-g"
                      href={dirHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <IconPin size={12} />
                      {prev ? 'Directions from prev' : 'Google Maps'}
                    </a>
                    <a
                      className="map-btn map-btn-w"
                      href={wazeSearch(leg.query || leg.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <IconNavArrow size={12} /> Waze
                    </a>
                    {leg.day && (
                      <button
                        type="button"
                        className="map-btn map-btn-accent"
                        onClick={() => onJumpToDay(leg.day!)}
                      >
                        Day {leg.day} ›
                      </button>
                    )}
                  </div>
                </div>
                {leg.driveToNext && (
                  <div className="tl-connector">
                    <div className="tl-drive-pill">
                      <IconCar size={12} /> <span>{leg.driveToNext}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <RouteLegSheet
        open={sheetState.open}
        leg={sheetState.leg}
        onClose={() => setSheetState({ open: false, leg: null })}
        onSave={(payload, isEdit) => {
          upsertRouteLeg(payload, isEdit);
          setSheetState({ open: false, leg: null });
        }}
        onDelete={(id) => {
          deleteRouteLeg(id);
          setSheetState({ open: false, leg: null });
        }}
      />
    </div>
  );
};

const RouteLegSheet: React.FC<{
  open: boolean;
  leg: RouteLeg | null;
  onClose: () => void;
  onSave: (leg: RouteLeg, isEdit: boolean) => void;
  onDelete: (id: string) => void;
}> = ({ open, leg, onClose, onSave, onDelete }) => {
  const isEdit = Boolean(leg);
  const [name, setName] = useState('');
  const [stage, setStage] = useState('');
  const [part, setPart] = useState<TripPart>('p1');
  const [driveToNext, setDriveToNext] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setName(leg?.name || '');
      setStage(leg?.stage || '');
      setPart(leg?.part || 'p1');
      setDriveToNext(leg?.driveToNext || '');
      setNote(leg?.note || '');
    }
  }, [open, leg]);

  return (
    <BottomSheet open={open} title={isEdit ? 'Edit route leg' : 'Add route leg'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onSave(
            {
              ...(leg || {}),
              id: leg ? leg.id : 'r_' + Date.now(),
              name: name.trim(),
              stage: stage.trim() || 'Stop',
              part,
              driveToNext: driveToNext.trim(),
              note: note.trim(),
              query: leg?.query || name.trim(),
            },
            isEdit
          );
        }}
      >
        <div className="form-group">
          <label>Location name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} enterKeyHint="next" required />
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Stage / dates</label>
            <input type="text" value={stage} onChange={(e) => setStage(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Trip part</label>
            <select value={part} onChange={(e) => setPart(e.target.value as TripPart)}>
              <option value="p1">Part 1 (Indigo)</option>
              <option value="p2">Part 2 (Emerald)</option>
              <option value="p3">Part 3 (Cyan)</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Drive time to next stop</label>
          <input
            type="text"
            value={driveToNext}
            onChange={(e) => setDriveToNext(e.target.value)}
            placeholder="e.g. ~50 min E"
            enterKeyHint="next"
          />
        </div>
        <div className="form-group">
          <label>Notes</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-sheet-save">
            {isEdit ? 'Save leg' : 'Add leg'}
          </button>
        </div>
        {isEdit && leg && (
          <button type="button" className="btn-sheet-delete" onClick={() => onDelete(leg.id)}>
            Delete leg
          </button>
        )}
      </form>
    </BottomSheet>
  );
};
