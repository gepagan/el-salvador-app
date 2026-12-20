import React, { useEffect, useState } from 'react';
import { useTrip } from '../../context/TripContext';
import { PART_META } from '../../data/defaultTripData';
import type { HomeBase, TripPart } from '../../types/trip';
import { copyText, gmapsSearch, pluralize, wazeSearch } from '../../utils/helpers';
import { BottomSheet } from '../widgets/BottomSheet';
import { IconCopy, IconEdit, IconNavArrow, IconPin, IconPlus } from '../icons/CustomIcons';

export const BasesTab: React.FC = () => {
  const { state, upsertBase, deleteBase, showToast } = useTrip();
  const [sheetState, setSheetState] = useState<{ open: boolean; base: HomeBase | null }>({
    open: false,
    base: null,
  });

  const handleCopy = async (label: string, text: string) => {
    const ok = await copyText(text);
    showToast(ok ? `${label} copied` : 'Copy failed');
  };

  return (
    <div className="panel-pad">
      <div className="section-header-row">
        <div className="min-w-0">
          <h1 className="page-title">Home Bases</h1>
          <div className="page-sub tabular">{pluralize(state.bases.length, 'stay')} across 14 nights</div>
        </div>
        <button
          type="button"
          className="btn-accent sm"
          onClick={() => setSheetState({ open: true, base: null })}
        >
          <IconPlus size={14} /> Add base
        </button>
      </div>

      {state.bases.length === 0 ? (
        <div className="glass-card empty-state">
          No home bases yet. Tap <strong>+ Add base</strong> above to add one.
        </div>
      ) : (
        <div className="stack-md">
          {state.bases.map((b) => {
            const meta = PART_META[b.part];
            const mapQ = b.address ? b.address : `${b.area}, El Salvador`;

            return (
              <article key={b.id} className="glass-card base-card">
                <div className="tl-card-head">
                  <div className="min-w-0">
                    <div className="tl-stage" style={{ color: meta.color }}>
                      {b.dates}
                    </div>
                    <div className="tl-name">
                      {b.title} · {b.area}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-glass xs"
                    onClick={() => setSheetState({ open: true, base: b })}
                  >
                    <IconEdit size={12} /> Edit
                  </button>
                </div>

                <div className="info-grid">
                  <div className="info-box">
                    <div className="info-box-k">Property</div>
                    <div className="info-box-v">{b.hotel || 'TBD'}</div>
                  </div>
                  <div className="info-box">
                    <div className="info-box-k">Confirmation #</div>
                    <div className="info-box-v row-between">
                      <span className="break-anywhere tabular">{b.conf || '—'}</span>
                      {b.conf && (
                        <button
                          type="button"
                          className="mini-copy-btn"
                          onClick={() => handleCopy('Confirmation #', b.conf)}
                          aria-label="Copy confirmation number"
                        >
                          <IconCopy size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="info-box">
                    <div className="info-box-k">Check-in / out</div>
                    <div className="info-box-v tabular">
                      {b.checkin} / {b.checkout}
                    </div>
                  </div>
                  <div className="info-box">
                    <div className="info-box-k">Address</div>
                    <div className="info-box-v row-between">
                      <span className="break-anywhere">{b.address || 'Not set yet'}</span>
                      {b.address && (
                        <button
                          type="button"
                          className="mini-copy-btn"
                          onClick={() => handleCopy('Address', b.address)}
                          aria-label="Copy address"
                        >
                          <IconCopy size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {b.notes && <div className="tl-note">{b.notes}</div>}

                <div className="map-row">
                  <a
                    className="map-btn map-btn-g"
                    href={gmapsSearch(mapQ)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconPin size={12} /> Google Maps
                  </a>
                  <a
                    className="map-btn map-btn-w"
                    href={wazeSearch(mapQ)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconNavArrow size={12} /> Waze
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <BaseFormSheet
        open={sheetState.open}
        base={sheetState.base}
        onClose={() => setSheetState({ open: false, base: null })}
        onSave={(payload, isEdit) => {
          upsertBase(payload, isEdit);
          setSheetState({ open: false, base: null });
        }}
        onDelete={(id) => {
          deleteBase(id);
          setSheetState({ open: false, base: null });
        }}
      />
    </div>
  );
};

const BaseFormSheet: React.FC<{
  open: boolean;
  base: HomeBase | null;
  onClose: () => void;
  onSave: (base: HomeBase, isEdit: boolean) => void;
  onDelete: (id: string) => void;
}> = ({ open, base, onClose, onSave, onDelete }) => {
  const isEdit = Boolean(base);
  const [title, setTitle] = useState('');
  const [part, setPart] = useState<TripPart>('p1');
  const [dates, setDates] = useState('');
  const [area, setArea] = useState('');
  const [hotel, setHotel] = useState('');
  const [address, setAddress] = useState('');
  const [checkin, setCheckin] = useState('3:00 PM');
  const [checkout, setCheckout] = useState('11:00 AM');
  const [conf, setConf] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(base?.title || '');
      setPart(base?.part || 'p1');
      setDates(base?.dates || '');
      setArea(base?.area || '');
      setHotel(base?.hotel || '');
      setAddress(base?.address || '');
      setCheckin(base?.checkin || '3:00 PM');
      setCheckout(base?.checkout || '11:00 AM');
      setConf(base?.conf || '');
      setNotes(base?.notes || '');
    }
  }, [open, base]);

  return (
    <BottomSheet open={open} title={isEdit ? `Edit ${base?.title}` : 'Add home base'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onSave(
            {
              ...(base || {}),
              id: base ? base.id : 'b_' + Date.now(),
              title: title.trim(),
              part,
              dates: dates.trim(),
              area: area.trim(),
              hotel: hotel.trim(),
              address: address.trim(),
              checkin: checkin.trim(),
              checkout: checkout.trim(),
              conf: conf.trim(),
              notes: notes.trim(),
            },
            isEdit
          );
        }}
      >
        <div className="form-row-2">
          <div className="form-group">
            <label>Base title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Airport Hotel" enterKeyHint="next" required />
          </div>
          <div className="form-group">
            <label>Trip part</label>
            <select value={part} onChange={(e) => setPart(e.target.value as TripPart)}>
              <option value="p1">Part 1</option>
              <option value="p2">Part 2</option>
              <option value="p3">Part 3</option>
            </select>
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Dates / nights</label>
            <input type="text" value={dates} onChange={(e) => setDates(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Area / city</label>
            <input type="text" value={area} onChange={(e) => setArea(e.target.value)} enterKeyHint="next" />
          </div>
        </div>
        <div className="form-group">
          <label>Hotel / Airbnb name</label>
          <input type="text" value={hotel} onChange={(e) => setHotel(e.target.value)} enterKeyHint="next" />
        </div>
        <div className="form-group">
          <label>Address</label>
          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} enterKeyHint="next" />
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Check-in</label>
            <input type="text" value={checkin} onChange={(e) => setCheckin(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Check-out</label>
            <input type="text" value={checkout} onChange={(e) => setCheckout(e.target.value)} enterKeyHint="next" />
          </div>
        </div>
        <div className="form-group">
          <label>Confirmation #</label>
          <input type="text" value={conf} onChange={(e) => setConf(e.target.value)} autoCapitalize="characters" enterKeyHint="next" />
        </div>
        <div className="form-group">
          <label>Wi-Fi / parking / laundry notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-sheet-save">
            Save base
          </button>
        </div>
        {isEdit && base && (
          <button type="button" className="btn-sheet-delete" onClick={() => onDelete(base.id)}>
            Delete base
          </button>
        )}
      </form>
    </BottomSheet>
  );
};
