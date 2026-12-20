import React, { useState } from 'react';
import { useTrip } from '../../context/TripContext';
import { CRITICAL_RULES, EXCLUDED_SPOTS, STORE_KEY_V5 } from '../../data/defaultTripData';
import { copyText, telHref } from '../../utils/helpers';
import { BottomSheet } from '../widgets/BottomSheet';
import {
  IconBolt,
  IconCar,
  IconCopy,
  IconDownload,
  IconEdit,
  IconPhone,
  IconPlane,
  IconPlus,
  IconSos,
  IconUpload,
} from '../icons/CustomIcons';

interface LogisticsTabProps {
  onOpenSosManager: () => void;
}

export const LogisticsTab: React.FC<LogisticsTabProps> = ({ onOpenSosManager }) => {
  const { state, updateLogistics, importBackupJSON, resetToDefaults, showToast } = useTrip();
  const L = state.logistics;

  const [flightsSheetOpen, setFlightsSheetOpen] = useState(false);
  const [carSheetOpen, setCarSheetOpen] = useState(false);
  const [importSheetOpen, setImportSheetOpen] = useState(false);
  const [resetSheetOpen, setResetSheetOpen] = useState(false);

  const [fOut, setFOut] = useState(L.outbound);
  const [fRet, setFRet] = useState(L.returnFlight);
  const [fComp, setFComp] = useState(L.companion);
  const [fConf, setFConf] = useState(L.flightConf);

  const [cCo, setCCo] = useState(L.carCompany);
  const [cLoc, setCLoc] = useState(L.carLocation);
  const [cConf, setCConf] = useState(L.carConf);
  const [cNotes, setCNotes] = useState(L.carNotes);

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const handleExport = () => {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'el-salvador-27-backup.json';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('JSON backup exported');
    } catch {
      showToast('Export failed');
    }
  };

  const handleCopyJson = async () => {
    const ok = await copyText(JSON.stringify(state, null, 2));
    showToast(ok ? 'JSON copied to clipboard' : 'Copy failed');
  };

  const handleCopyField = async (label: string, value: string) => {
    const ok = await copyText(value);
    showToast(ok ? `${label} copied` : 'Copy failed');
  };

  return (
    <div className="panel-pad">
      <div className="section-header-row">
        <div>
          <h1 className="page-title">Logistics &amp; Safety</h1>
          <div className="page-sub">Offline quick-dial, flights, Avis car, road rules &amp; backup</div>
        </div>
      </div>

      {/* Editable Offline Emergency & Quick-Dial Bento Card */}
      <div className="glass-card">
        <div className="tl-card-head">
          <div className="card-heading-icon rose">
            <IconSos size={16} />
            <span>Offline Emergency &amp; Quick Dial</span>
          </div>
          <button type="button" className="btn-glass xs" onClick={onOpenSosManager}>
            <IconEdit size={12} /> Edit / + Add
          </button>
        </div>
        <div className="page-sub">Verified El Salvador numbers — tap any tile to dial via cellular.</div>

        {state.emergency.length === 0 ? (
          <div className="empty-state">No emergency contacts yet. Tap Edit / + Add above.</div>
        ) : (
          <div className="tel-grid">
            {state.emergency.map((em) => {
              const hasNum = Boolean(em.number.trim());
              return hasNum ? (
                <a key={em.id} className="tel-card" href={telHref(em.number)}>
                  <span className="tel-icon">
                    <IconPhone size={14} />
                  </span>
                  <span className="tel-lbl">{em.label}</span>
                  <span className="tel-num tabular">{em.number}</span>
                  {em.note && <span className="tel-note">{em.note}</span>}
                </a>
              ) : (
                <button
                  key={em.id}
                  type="button"
                  className="tel-card placeholder"
                  onClick={onOpenSosManager}
                >
                  <span className="tel-icon amber">
                    <IconPlus size={14} />
                  </span>
                  <span className="tel-lbl">{em.label}</span>
                  <span className="tel-num">Tap to add</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Flights & Entry */}
      <div className="glass-card">
        <div className="tl-card-head">
          <div className="card-heading-icon">
            <IconPlane size={16} />
            <span>Flights &amp; L&apos;s Entry</span>
          </div>
          <button
            type="button"
            className="btn-glass xs"
            onClick={() => {
              setFOut(L.outbound);
              setFRet(L.returnFlight);
              setFComp(L.companion);
              setFConf(L.flightConf);
              setFlightsSheetOpen(true);
            }}
          >
            <IconEdit size={12} /> Edit
          </button>
        </div>

        <div className="flight-row">
          <div className="flight-top">
            <span>Outbound</span>
            <span className="pill pill-time tabular">AV311</span>
          </div>
          <div className="flight-sub">{L.outbound}</div>
        </div>
        <div className="flight-row">
          <div className="flight-top">
            <span>Return</span>
            <span className="pill pill-time tabular">AV310</span>
          </div>
          <div className="flight-sub">{L.returnFlight}</div>
        </div>
        <div className="flight-row">
          <div className="flight-top">
            <span>L&apos;s window &amp; Colombia entry</span>
            {L.flightConf && (
              <button
                type="button"
                className="mini-copy-pill tabular"
                onClick={() => handleCopyField('Flight Conf #', L.flightConf)}
              >
                <IconCopy size={11} /> {L.flightConf}
              </button>
            )}
          </div>
          <div className="flight-sub">
            {L.companion}
            <br />
            Passport (6+ mos) · Yellow Fever Cert (≥10 days) · Return ticket · Check-MIG.
          </div>
        </div>
      </div>

      {/* Avis Rental Car */}
      <div className="glass-card">
        <div className="tl-card-head">
          <div className="card-heading-icon">
            <IconCar size={16} />
            <span>{L.carCompany}</span>
          </div>
          <button
            type="button"
            className="btn-glass xs"
            onClick={() => {
              setCCo(L.carCompany);
              setCLoc(L.carLocation);
              setCConf(L.carConf);
              setCNotes(L.carNotes);
              setCarSheetOpen(true);
            }}
          >
            <IconEdit size={12} /> Edit
          </button>
        </div>

        <div className="info-grid">
          <div className="info-box">
            <div className="info-box-k">Location &amp; desk</div>
            <div className="info-box-v">{L.carLocation}</div>
          </div>
          <div className="info-box">
            <div className="info-box-k">Confirmation #</div>
            <div className="info-box-v row-between">
              <span className="break-anywhere tabular">{L.carConf || 'Not set'}</span>
              {L.carConf && (
                <button
                  type="button"
                  className="mini-copy-btn"
                  onClick={() => handleCopyField('Avis Conf #', L.carConf)}
                  aria-label="Copy Avis confirmation number"
                >
                  <IconCopy size={12} />
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="tl-note compact">{L.carNotes}</div>
      </div>

      {/* Verified Road Rules */}
      <div className="glass-card">
        <div className="card-heading-icon amber" style={{ marginBottom: 6 }}>
          <IconBolt size={16} />
          <span>Critical Road Rules &amp; Driving Tips</span>
        </div>
        {CRITICAL_RULES.map((r) => (
          <div key={r.title} className="rule-item">
            <strong>{r.title}:</strong> {r.body}
          </div>
        ))}
      </div>

      {/* Intentionally Excluded (No strenuous hikes) */}
      <div className="glass-card">
        <div className="tl-name">Intentionally excluded</div>
        <div className="page-sub" style={{ marginTop: 2 }}>
          Strenuous hikes &amp; detours skipped by design:
        </div>
        <div className="excluded-pills">
          {EXCLUDED_SPOTS.map((spot) => (
            <span key={spot} className="ex-pill">
              {spot}
            </span>
          ))}
        </div>
      </div>

      {/* Offline Backup & Share */}
      <div className="glass-card">
        <div className="tl-name">Offline data backup &amp; share</div>
        <div className="page-sub" style={{ marginTop: 3 }}>
          Saved locally under <code>{STORE_KEY_V5}</code> (supports V4 &amp; V5 JSON backups).
        </div>
        <div className="backup-grid">
          <button type="button" className="btn-glass sm" onClick={handleExport}>
            <IconDownload size={13} /> Export
          </button>
          <button type="button" className="btn-glass sm" onClick={handleCopyJson}>
            <IconCopy size={13} /> Copy
          </button>
          <button
            type="button"
            className="btn-glass sm"
            onClick={() => {
              setImportText('');
              setImportError('');
              setImportSheetOpen(true);
            }}
          >
            <IconUpload size={13} /> Import
          </button>
        </div>
        <button
          type="button"
          className="btn-danger-outline"
          onClick={() => setResetSheetOpen(true)}
        >
          Reset to verified defaults
        </button>
      </div>

      <BottomSheet open={flightsSheetOpen} title="Edit flights" onClose={() => setFlightsSheetOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateLogistics({
              outbound: fOut.trim(),
              returnFlight: fRet.trim(),
              companion: fComp.trim(),
              flightConf: fConf.trim(),
            });
            setFlightsSheetOpen(false);
          }}
        >
          <div className="form-group">
            <label>Outbound</label>
            <input type="text" value={fOut} onChange={(e) => setFOut(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Return</label>
            <input type="text" value={fRet} onChange={(e) => setFRet(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>L&apos;s window</label>
            <input type="text" value={fComp} onChange={(e) => setFComp(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Confirmation #</label>
            <input type="text" value={fConf} onChange={(e) => setFConf(e.target.value)} autoCapitalize="characters" enterKeyHint="done" />
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={() => setFlightsSheetOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-sheet-save">
              Save flights
            </button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={carSheetOpen} title="Edit rental car" onClose={() => setCarSheetOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateLogistics({
              carCompany: cCo.trim(),
              carLocation: cLoc.trim(),
              carConf: cConf.trim(),
              carNotes: cNotes.trim(),
            });
            setCarSheetOpen(false);
          }}
        >
          <div className="form-group">
            <label>Company</label>
            <input type="text" value={cCo} onChange={(e) => setCCo(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Location &amp; phone</label>
            <input type="text" value={cLoc} onChange={(e) => setCLoc(e.target.value)} enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Confirmation #</label>
            <input type="text" value={cConf} onChange={(e) => setCConf(e.target.value)} autoCapitalize="characters" enterKeyHint="next" />
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea value={cNotes} onChange={(e) => setCNotes(e.target.value)} />
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={() => setCarSheetOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-sheet-save">
              Save car
            </button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={importSheetOpen} title="Import JSON backup" onClose={() => setImportSheetOpen(false)}>
        <div className="form-group">
          <label>Upload .json file (V4 or V5)</label>
          <input
            type="file"
            accept=".json,application/json"
            className="file-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => setImportText(String(reader.result || ''));
              reader.readAsText(f);
            }}
          />
        </div>
        <div className="form-group">
          <label>Or paste JSON</label>
          <textarea
            className="json-ta"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"theme":"dark","itinerary":[...]}'
          />
        </div>
        {importError && <div className="form-error">{importError}</div>}
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={() => setImportSheetOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-sheet-save"
            onClick={() => {
              const res = importBackupJSON(importText);
              if (res.ok) setImportSheetOpen(false);
              else setImportError(res.error || 'Invalid JSON');
            }}
          >
            Restore
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={resetSheetOpen} title="Reset to verified defaults?" onClose={() => setResetSheetOpen(false)}>
        <div className="tl-note" style={{ fontSize: 14, marginBottom: 16 }}>
          This restores all 15 days, verified Jan 2027 sunsets, Avis SAL phone &amp; driving notes, bases, checklists, and emergency numbers to defaults.
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn-sheet-cancel" onClick={() => setResetSheetOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-sheet-save danger"
            onClick={() => {
              resetToDefaults();
              setResetSheetOpen(false);
            }}
          >
            Reset everything
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
