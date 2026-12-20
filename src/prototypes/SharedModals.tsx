import React, { useEffect, useState } from 'react';
import { useTrip } from '../context/TripContext';
import type { ListCategory, PlanBItem, TripDay, TripStop } from '../types/trip';
import { gmapsSearch, wazeSearch } from '../utils/helpers';
import { BottomSheet } from '../components/widgets/BottomSheet';
import {
  IconCheck,
  IconClose,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSwap,
} from '../components/icons/CustomIcons';

/* ==================== SHARED STOP EDIT SHEET ==================== */
export const ProtoStopSheet: React.FC<{
  open: boolean;
  dayNum: number;
  stop: TripStop | null;
  onClose: () => void;
}> = ({ open, dayNum, stop, onClose }) => {
  const { upsertStop, deleteStop } = useTrip();
  const isEdit = Boolean(stop);
  const [time, setTime] = useState('');
  const [drive, setDrive] = useState('');
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [notes, setNotes] = useState('');
  const [gmaps, setGmaps] = useState('');

  useEffect(() => {
    if (open) {
      setTime(stop?.time || '');
      setDrive(stop?.drive || '');
      setTitle(stop?.title || '');
      setTag(stop?.tag || '');
      setNotes(stop?.notes || '');
      setGmaps(stop?.gmaps || '');
    }
  }, [open, stop]);

  return (
    <BottomSheet open={open} title={isEdit ? 'Edit stop' : `Add stop · Day ${dayNum}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const gm = gmaps.trim() || title.trim();
          upsertStop(
            dayNum,
            {
              ...(stop || {}),
              id: stop ? stop.id : 'st_' + Date.now(),
              time: time.trim(),
              drive: drive.trim(),
              tag: tag.trim(),
              title: title.trim(),
              notes: notes.trim(),
              gmaps: gm,
              waze: gm,
              done: stop?.done || false,
            },
            isEdit
          );
          onClose();
        }}
      >
        <div className="form-row-2">
          <div className="form-group">
            <label>Time</label>
            <input type="text" value={time} onChange={(e) => setTime(e.target.value)} placeholder="09:00 AM" />
          </div>
          <div className="form-group">
            <label>Drive</label>
            <input type="text" value={drive} onChange={(e) => setDrive(e.target.value)} placeholder="~45 min" />
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Tag</label>
            <input type="text" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Volcano, Dinner" />
          </div>
        </div>
        <div className="form-group">
          <label>Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Maps / Waze query</label>
          <input type="text" value={gmaps} onChange={(e) => setGmaps(e.target.value)} />
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-sheet-save">{isEdit ? 'Save stop' : 'Add stop'}</button>
        </div>
        {isEdit && stop && (
          <button
            type="button"
            className="btn-sheet-delete"
            onClick={() => {
              deleteStop(dayNum, stop.id);
              onClose();
            }}
          >
            Delete stop
          </button>
        )}
      </form>
    </BottomSheet>
  );
};

/* ==================== SHARED PLAN B SWAP SHEET ==================== */
export const ProtoPlanBSheet: React.FC<{
  open: boolean;
  dayObj: TripDay;
  onClose: () => void;
}> = ({ open, dayObj, onClose }) => {
  const { swapPlanBIntoDay, upsertPlanB, deletePlanB } = useTrip();
  const [swapItem, setSwapItem] = useState<PlanBItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) {
      setSwapItem(null);
      setAdding(false);
    }
  }, [open]);

  return (
    <BottomSheet
      open={open}
      title={adding ? `Add Plan B · Day ${dayObj.day}` : `Plan B · Day ${dayObj.day}`}
      subtitle={adding ? undefined : `Pre-vetted backups for ${dayObj.overnight}`}
      onClose={onClose}
    >
      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            upsertPlanB(
              dayObj.day,
              {
                id: 'pb_' + Date.now(),
                title: title.trim(),
                tag: tag.trim() || 'Backup',
                note: note.trim(),
                q: `${title.trim()}, El Salvador`,
              },
              false
            );
            setTitle('');
            setTag('');
            setNote('');
            setAdding(false);
          }}
        >
          <div className="form-row-2">
            <div className="form-group">
              <label>Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Tag</label>
              <input type="text" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Traffic, Rain" />
            </div>
          </div>
          <div className="form-group">
            <label>Details</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={() => setAdding(false)}>Back</button>
            <button type="submit" className="btn-sheet-save">Save backup</button>
          </div>
        </form>
      ) : swapItem ? (
        <div className="stack-xs">
          <div className="swap-picker-banner">
            <div className="swap-picker-k">Swapping into Day {dayObj.day}</div>
            <div className="swap-picker-title">{swapItem.title}</div>
          </div>
          <button
            type="button"
            className="swap-target-btn add-new"
            onClick={() => {
              swapPlanBIntoDay(dayObj.day, swapItem, null);
              onClose();
            }}
          >
            <span className="swap-target-badge">Add new</span>
            <span className="swap-target-title">Append to Day {dayObj.day}</span>
          </button>
          {dayObj.stops.map((st) => (
            <button
              key={st.id}
              type="button"
              className="swap-target-btn"
              onClick={() => {
                swapPlanBIntoDay(dayObj.day, swapItem, st.id);
                onClose();
              }}
            >
              <span className="swap-target-badge replace">Replace</span>
              <span className="swap-target-meta">
                <span className="swap-target-title">{st.title}</span>
                <span className="swap-target-time">{st.time || 'Flexible'}</span>
              </span>
            </button>
          ))}
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={() => setSwapItem(null)}>Back</button>
          </div>
        </div>
      ) : (
        <>
          <div className="stack-sm">
            {dayObj.planB.length === 0 ? (
              <div className="empty-state">No Plan B backups yet for Day {dayObj.day}.</div>
            ) : (
              dayObj.planB.map((pb) => (
                <div key={pb.id} className="planb-card">
                  <div className="planb-head">
                    <div className="min-w-0">
                      {pb.tag && <span className="pill pill-tag">{pb.tag}</span>}
                      <div className="planb-card-title">{pb.title}</div>
                    </div>
                    <button
                      type="button"
                      className="ctrl-btn del"
                      onClick={() => deletePlanB(dayObj.day, pb.id)}
                      aria-label="Delete backup"
                    >
                      <IconClose size={13} />
                    </button>
                  </div>
                  {pb.note && <div className="stop-notes compact">{pb.note}</div>}
                  <div className="planb-footer">
                    <div className="map-row">
                      <a className="map-btn map-btn-g" href={gmapsSearch(pb.q || pb.title)} target="_blank" rel="noopener noreferrer">
                        <IconPin size={12} /> Maps
                      </a>
                      <a className="map-btn map-btn-w" href={wazeSearch(pb.q || pb.title)} target="_blank" rel="noopener noreferrer">
                        <IconNavArrow size={12} /> Waze
                      </a>
                    </div>
                    <button type="button" className="btn-swap-in" onClick={() => setSwapItem(pb)}>
                      <IconSwap size={13} /> Swap into day
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={onClose}>Done</button>
            <button type="button" className="btn-sheet-save" onClick={() => setAdding(true)}>+ Add backup</button>
          </div>
        </>
      )}
    </BottomSheet>
  );
};

/* ==================== SHARED COMPACT CHECKLISTS SHEET ==================== */
const CATS: { key: ListCategory; label: string }[] = [
  { key: 'pretrip', label: 'Pre-Trip' },
  { key: 'places', label: 'Places' },
  { key: 'eat', label: 'Restaurants' },
  { key: 'foods', label: 'Foods' },
];

export const ProtoListsSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { state, toggleListItem, addListItem } = useTrip();
  const [cat, setCat] = useState<ListCategory>('pretrip');
  const [draft, setDraft] = useState('');
  const items = state.lists[cat] || [];
  const done = items.filter((i) => i.done).length;

  return (
    <BottomSheet
      open={open}
      title="Trip Checklists"
      subtitle={`${done} of ${items.length} checked · Auto-saved offline`}
      onClose={onClose}
    >
      <div className="subtab-strip" style={{ marginBottom: 10 }}>
        {CATS.map((c) => (
          <button
            key={c.key}
            type="button"
            className={`seg-btn ${cat === c.key ? 'active' : ''}`}
            style={cat === c.key ? { background: 'var(--accent)', color: '#fff' } : undefined}
            onClick={() => setCat(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <form
        className="inline-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          addListItem(cat, draft.trim(), '');
          setDraft('');
        }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Add to ${CATS.find((x) => x.key === cat)?.label}...`}
        />
        <button type="submit" className="btn-accent sm">
          <IconPlus size={14} /> Add
        </button>
      </form>

      <div className="stack-xs">
        {items.map((item) => (
          <div
            key={item.id}
            className={`check-row ${item.done ? 'done' : ''}`}
            onClick={() => toggleListItem(cat, item.id)}
            role="checkbox"
            aria-checked={item.done}
            tabIndex={0}
          >
            <div className="chk-box">{item.done && <IconCheck size={12} />}</div>
            <div className="chk-content">
              <div className="chk-text">{item.text}</div>
              {item.note && <div className="chk-note">{item.note}</div>}
            </div>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
};
