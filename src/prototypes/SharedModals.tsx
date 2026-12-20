import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTrip } from '../context/TripContext';
import type { ChecklistRegion, ListCategory, ListItem, PlanBItem, TripDay, TripStop } from '../types/trip';
import { gmapsSearch, wazeSearch } from '../utils/helpers';
import { BottomSheet } from '../components/widgets/BottomSheet';
import {
  IconCheck,
  IconClose,
  IconEdit,
  IconNavArrow,
  IconPin,
  IconPlus,
  IconSwap,
} from '../components/icons/CustomIcons';
import './regionalLists.css';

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

/* ==================== SHARED REGIONAL CHECKLISTS SHEET ==================== */
const CATS: { key: ListCategory; label: string }[] = [
  { key: 'pretrip', label: 'Pre-Trip' },
  { key: 'places', label: 'Places' },
  { key: 'eat', label: 'Restaurants' },
  { key: 'foods', label: 'Foods' },
];

const REGION_META: {
  key: ChecklistRegion;
  short: string;
  divider: string;
}[] = [
  { key: 'capital', short: 'Capital', divider: 'CAPITAL · SAN SALVADOR' },
  { key: 'flores', short: 'Flores', divider: 'RUTA DE LAS FLORES' },
  { key: 'coatepeque', short: 'Coatepeque', divider: 'LAKE COATEPEQUE' },
  { key: 'santa_ana', short: 'Santa Ana', divider: 'SANTA ANA & CERRO VERDE' },
  { key: 'coast', short: 'Coast', divider: 'COAST · TUNCO / ZONTE' },
  { key: 'suchitoto', short: 'Suchitoto', divider: 'SUCHITOTO' },
  { key: 'nationwide', short: 'Anywhere', divider: 'ANYWHERE / NATIONWIDE' },
];

const REGION_SHORT_MAP: Record<ChecklistRegion, string> = {
  capital: 'Capital',
  flores: 'Flores',
  coatepeque: 'Coatepeque',
  santa_ana: 'Santa Ana',
  coast: 'Coast',
  suchitoto: 'Suchitoto',
  nationwide: 'Anywhere',
};

export const ProtoListsSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { state, toggleListItem, addListItem, updateListItem, deleteListItem } = useTrip();
  const [cat, setCat] = useState<ListCategory>('pretrip');
  const [activeRegion, setActiveRegion] = useState<'all' | ChecklistRegion>('all');
  const [draft, setDraft] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [draftRegion, setDraftRegion] = useState<ChecklistRegion>('capital');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editRegion, setEditRegion] = useState<ChecklistRegion>('capital');

  const items = state.lists[cat] || [];
  const isRegional = cat !== 'pretrip';
  const doneTotal = items.filter((i) => i.done).length;

  // Reset filter & edit state when switching top-level category
  useEffect(() => {
    setActiveRegion('all');
    setEditingId(null);
  }, [cat]);

  // Keep add-item region dropdown synced when user filters to a specific region
  useEffect(() => {
    if (activeRegion !== 'all') {
      setDraftRegion(activeRegion);
    }
  }, [activeRegion]);

  // Compute regional sections & counts for Places / Restaurants / Foods
  const regionStats = useMemo(() => {
    if (!isRegional) return [];
    return REGION_META.map((meta) => {
      const groupItems = items.filter((i) => (i.region || 'nationwide') === meta.key);
      const doneCount = groupItems.filter((i) => i.done).length;
      return { ...meta, items: groupItems, doneCount };
    }).filter((sec) => sec.items.length > 0);
  }, [items, isRegional]);

  // Compute logical groups for Pre-Trip
  const pretripGroups = useMemo(() => {
    if (isRegional) return [];
    const map = new Map<string, ListItem[]>();
    for (const item of items) {
      const g = item.group || 'General';
      const arr = map.get(g) || [];
      arr.push(item);
      map.set(g, arr);
    }
    return Array.from(map.entries()).map(([label, groupItems]) => ({
      key: label,
      divider: label.toUpperCase(),
      items: groupItems,
      doneCount: groupItems.filter((i) => i.done).length,
    }));
  }, [items, isRegional]);

  const visibleSections = useMemo(() => {
    if (!isRegional) return pretripGroups;
    if (activeRegion === 'all') return regionStats;
    return regionStats.filter((s) => s.key === activeRegion);
  }, [isRegional, pretripGroups, regionStats, activeRegion]);

  const startEdit = (item: ListItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditNote(item.note || '');
    setEditRegion(item.region || 'nationwide');
  };

  const renderItem = (item: ListItem) => {
    if (editingId === item.id) {
      return (
        <div key={item.id} className="rl-edit-card">
          <input
            type="text"
            className="rl-add-input"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            placeholder="Item title"
          />
          <input
            type="text"
            className="rl-note-input"
            value={editNote}
            onChange={(e) => setEditNote(e.target.value)}
            placeholder="1-line tip, market, or parking note..."
          />
          {isRegional && (
            <select
              className="rl-region-select"
              value={editRegion}
              onChange={(e) => setEditRegion(e.target.value as ChecklistRegion)}
              aria-label="Item region"
            >
              {REGION_META.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.short}
                </option>
              ))}
            </select>
          )}
          <div className="rl-edit-actions">
            <button
              type="button"
              className="rl-btn-del"
              onClick={() => {
                deleteListItem(cat, item.id);
                setEditingId(null);
              }}
            >
              Delete
            </button>
            <div className="rl-edit-right">
              <button type="button" className="rl-btn-ghost" onClick={() => setEditingId(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="rl-btn-save"
                onClick={() => {
                  if (!editText.trim()) return;
                  updateListItem(cat, item.id, {
                    text: editText.trim(),
                    note: editNote.trim(),
                    region: isRegional ? editRegion : undefined,
                  });
                  setEditingId(null);
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      );
    }

    const itemRegion = item.region || 'nationwide';

    return (
      <div key={item.id} className={`rl-item ${item.done ? 'done' : ''}`}>
        <button
          type="button"
          className={`rl-chk-btn ${item.done ? 'checked' : ''}`}
          onClick={() => toggleListItem(cat, item.id)}
          role="checkbox"
          aria-checked={item.done}
          aria-label={item.done ? `Uncheck ${item.text}` : `Check ${item.text}`}
        >
          {item.done && <IconCheck size={12} />}
        </button>

        <div className="rl-item-body" onClick={() => toggleListItem(cat, item.id)}>
          <div className="rl-item-head">
            <span className="rl-item-title">{item.text}</span>
            {isRegional && activeRegion === 'all' && (
              <span className="rl-region-tag">{REGION_SHORT_MAP[itemRegion]}</span>
            )}
          </div>
          {item.note && <div className="rl-item-note">{item.note}</div>}
        </div>

        <button
          type="button"
          className="rl-item-edit-btn"
          onClick={() => startEdit(item)}
          aria-label={`Edit ${item.text}`}
        >
          <IconEdit size={13} />
        </button>
      </div>
    );
  };

  return (
    <BottomSheet
      open={open}
      title="Trip Checklists"
      subtitle={`${doneTotal} of ${items.length} checked · Auto-saved offline`}
      onClose={onClose}
    >
      {/* Exact 4 Top-Level Checklists */}
      <div className="rl-top-tabs" role="tablist" aria-label="Checklist categories">
        {CATS.map((c) => {
          const active = cat === c.key;
          return (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rl-top-tab ${active ? 'active' : ''}`}
              onClick={() => setCat(c.key)}
            >
              {active && (
                <motion.span
                  layoutId="rl-top-tab-pill"
                  className="rl-top-tab-pill"
                  transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
                />
              )}
              <span className="rl-top-tab-lbl">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Slim Horizontal Region Jump-Strip (Places, Restaurants & Foods) */}
      {isRegional && (
        <div className="rl-region-strip" role="tablist" aria-label="Filter by region">
          <button
            type="button"
            role="tab"
            aria-selected={activeRegion === 'all'}
            className={`rl-region-pill ${activeRegion === 'all' ? 'active' : ''}`}
            onClick={() => setActiveRegion('all')}
          >
            <span>All</span>
            <span className="rl-pill-count">
              {doneTotal}/{items.length}
            </span>
          </button>
          {regionStats.map((sec) => (
            <button
              key={sec.key}
              type="button"
              role="tab"
              aria-selected={activeRegion === sec.key}
              className={`rl-region-pill ${activeRegion === sec.key ? 'active' : ''}`}
              onClick={() => setActiveRegion(sec.key)}
            >
              <span>{sec.short}</span>
              <span className="rl-pill-count">
                {sec.doneCount}/{sec.items.length}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Compact Add Form */}
      <form
        className="rl-add-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          addListItem(cat, draft.trim(), draftNote.trim(), isRegional ? draftRegion : undefined);
          setDraft('');
          setDraftNote('');
        }}
      >
        <div className="rl-add-row">
          <input
            type="text"
            className="rl-add-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Add to ${CATS.find((x) => x.key === cat)?.label}...`}
          />
          <button type="submit" className="rl-add-btn">
            <IconPlus size={13} /> Add
          </button>
        </div>
        {draft.trim().length > 0 && (
          <div className="rl-add-meta-row">
            {isRegional && (
              <select
                className="rl-region-select"
                value={draftRegion}
                onChange={(e) => setDraftRegion(e.target.value as ChecklistRegion)}
                aria-label="Region for new item"
              >
                {REGION_META.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.short}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              className="rl-note-input"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Optional tip or neighborhood..."
            />
          </div>
        )}
      </form>

      {/* Thin Regional Divider Sections */}
      <div>
        {visibleSections.map((sec) => (
          <section key={sec.key} className="rl-section" aria-label={sec.divider}>
            <div className="rl-divider">
              <span className="rl-divider-label">{sec.divider}</span>
              <span className="rl-divider-line" aria-hidden="true" />
              <span className="rl-divider-count">
                {sec.doneCount}/{sec.items.length}
              </span>
            </div>
            {sec.items.map(renderItem)}
          </section>
        ))}
      </div>
    </BottomSheet>
  );
};
