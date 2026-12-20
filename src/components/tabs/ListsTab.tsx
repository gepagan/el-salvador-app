import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTrip } from '../../context/TripContext';
import type { ListCategory, ListItem } from '../../types/trip';
import { gmapsSearch } from '../../utils/helpers';
import { IconCheck, IconClose, IconPin, IconPlus, IconSearch } from '../icons/CustomIcons';

const LIST_TABS: { key: ListCategory; label: string }[] = [
  { key: 'pretrip', label: 'Pre-Trip' },
  { key: 'places', label: 'Places' },
  { key: 'eat', label: 'Restaurants' },
  { key: 'foods', label: 'Foods & Drinks' },
  { key: 'malls', label: 'Malls & Prep' },
];

interface ListsTabProps {
  activeCat: ListCategory;
  setActiveCat: (cat: ListCategory) => void;
}

export const ListsTab: React.FC<ListsTabProps> = ({ activeCat, setActiveCat }) => {
  const { state, toggleListItem, addListItem, deleteListItem } = useTrip();
  const [search, setSearch] = useState('');
  const [newText, setNewText] = useState('');

  const allItems = state.lists[activeCat] || [];
  const total = allItems.length;
  const doneCount = allItems.filter((i) => i.done).length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const visible = q
      ? allItems.filter(
          (i) =>
            i.text.toLowerCase().includes(q) ||
            (i.note || '').toLowerCase().includes(q) ||
            (i.group || '').toLowerCase().includes(q)
        )
      : allItems;

    const map = new Map<string, ListItem[]>();
    visible.forEach((item) => {
      const g = item.group || 'General';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(item);
    });
    return Array.from(map.entries());
  }, [allItems, search]);

  const showMapBtn = ['places', 'eat', 'malls'].includes(activeCat);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newText.trim();
    if (!raw) return;
    const [text, note] = raw.split('|').map((s) => s.trim());
    if (!text) return;
    addListItem(activeCat, text, note || '');
    setNewText('');
  };

  return (
    <div className="panel-pad">
      <div className="section-header-row">
        <div>
          <h1 className="page-title">Split Checklists</h1>
          <div className="page-sub">Pre-trip readiness, places, restaurants &amp; traditional foods</div>
        </div>
      </div>

      <div className="subtab-strip" role="tablist">
        {LIST_TABS.map((t) => {
          const active = activeCat === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`seg-btn ${active ? 'active' : ''}`}
              onClick={() => {
                setActiveCat(t.key);
                setSearch('');
              }}
            >
              {active && (
                <motion.span
                  layoutId="lists-subtab-pill"
                  className="seg-btn-bg"
                  transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
                />
              )}
              <span className="seg-btn-label">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="glass-card progress-card">
        <div className="progress-top">
          <span className="progress-pct tabular">{pct}%</span>
          <span className="progress-txt tabular">
            {doneCount} of {total} checked
          </span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="search-wrap">
        <span className="search-icon">
          <IconSearch size={15} />
        </span>
        <input
          type="search"
          enterKeyHint="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${LIST_TABS.find((x) => x.key === activeCat)?.label}...`}
          aria-label="Search current list"
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            onClick={() => setSearch('')}
            aria-label="Clear search"
          >
            <IconClose size={13} />
          </button>
        )}
      </div>

      <form className="inline-add" onSubmit={handleAdd}>
        <input
          type="text"
          enterKeyHint="done"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add item (use | for optional note)..."
          autoComplete="off"
        />
        <button type="submit" className="btn-accent sm">
          <IconPlus size={14} /> Add
        </button>
      </form>

      {grouped.length === 0 ? (
        <div className="glass-card empty-state">No matching items found.</div>
      ) : (
        grouped.map(([groupName, items]) => (
          <div key={groupName} className="list-group-block">
            <div className="group-heading tabular">
              {groupName} ({items.filter((x) => x.done).length}/{items.length})
            </div>
            <div className="glass-card list-card">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`check-row ${item.done ? 'done' : ''}`}
                  onClick={() => toggleListItem(activeCat, item.id)}
                  role="checkbox"
                  aria-checked={item.done}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleListItem(activeCat, item.id);
                    }
                  }}
                >
                  <div className="chk-box">{item.done && <IconCheck size={12} />}</div>
                  <div className="chk-content">
                    <div className="chk-text">{item.text}</div>
                    {item.note && <div className="chk-note">{item.note}</div>}
                  </div>
                  <div className="chk-actions" onClick={(e) => e.stopPropagation()}>
                    {showMapBtn && (
                      <a
                        className="chk-map"
                        href={gmapsSearch(item.q || `${item.text}, El Salvador`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.text} in Google Maps`}
                      >
                        <IconPin size={13} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="chk-del"
                      onClick={() => deleteListItem(activeCat, item.id)}
                      aria-label={`Delete ${item.text}`}
                    >
                      <IconClose size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
