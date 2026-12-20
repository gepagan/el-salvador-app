import React, { useState, useEffect } from 'react';
import { useTrip } from '../../context/TripContext';
import type { EmergencyContact } from '../../types/trip';
import { telHref } from '../../utils/helpers';
import { BottomSheet } from './BottomSheet';
import { IconPhone, IconEdit, IconClose, IconPlus } from '../icons/CustomIcons';

interface SosSheetProps {
  open: boolean;
  initialMode?: 'dial' | 'manage';
  onClose: () => void;
}

export const SosSheet: React.FC<SosSheetProps> = ({ open, initialMode = 'dial', onClose }) => {
  const { state, upsertEmergency, deleteEmergency } = useTrip();
  const [mode, setMode] = useState<'dial' | 'manage' | 'edit'>(initialMode);
  const [editing, setEditing] = useState<EmergencyContact | null>(null);
  const [label, setLabel] = useState('');
  const [number, setNumber] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  const startEdit = (em: EmergencyContact | null) => {
    setEditing(em);
    setLabel(em?.label || '');
    setNumber(em?.number || '');
    setNote(em?.note || '');
    setMode('edit');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    upsertEmergency(
      {
        id: editing ? editing.id : 'em_' + Date.now(),
        label: label.trim(),
        number: number.trim(),
        note: note.trim(),
      },
      Boolean(editing)
    );
    setMode('manage');
  };

  const title =
    mode === 'dial'
      ? 'Quick dial & safety'
      : mode === 'manage'
      ? 'Manage emergency contacts'
      : editing
      ? 'Edit contact'
      : 'Add quick-dial contact';

  return (
    <BottomSheet
      open={open}
      title={title}
      subtitle={
        mode === 'dial'
          ? 'Tap any number to dial immediately via cellular (works offline).'
          : undefined
      }
      onClose={onClose}
    >
      {mode === 'dial' && (
        <>
          {state.emergency.length === 0 ? (
            <div className="empty-state">No emergency contacts yet. Tap Edit / + Add below.</div>
          ) : (
            <div className="tel-grid">
              {state.emergency.map((em) => {
                const hasNum = Boolean(em.number.trim());
                return hasNum ? (
                  <a key={em.id} className="tel-card" href={telHref(em.number)}>
                    <span className="tel-icon">
                      <IconPhone size={15} />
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
                    onClick={() => startEdit(em)}
                  >
                    <span className="tel-icon amber">
                      <IconPlus size={15} />
                    </span>
                    <span className="tel-lbl">{em.label}</span>
                    <span className="tel-num">Tap to add number</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-sheet-save" onClick={() => setMode('manage')}>
              Edit / + Add
            </button>
          </div>
        </>
      )}

      {mode === 'manage' && (
        <>
          <div className="stack-sm">
            {state.emergency.map((em) => (
              <div key={em.id} className="manage-row">
                <div className="manage-row-info">
                  <div className="manage-row-title">{em.label}</div>
                  <div className="manage-row-sub tabular">{em.number || 'No number set'}</div>
                </div>
                <div className="stop-controls">
                  <button
                    type="button"
                    className="ctrl-btn"
                    onClick={() => startEdit(em)}
                    aria-label={`Edit ${em.label}`}
                  >
                    <IconEdit size={13} />
                  </button>
                  <button
                    type="button"
                    className="ctrl-btn del"
                    onClick={() => deleteEmergency(em.id)}
                    aria-label={`Delete ${em.label}`}
                  >
                    <IconClose size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={() => setMode('dial')}>
              Back
            </button>
            <button type="button" className="btn-sheet-save" onClick={() => startEdit(null)}>
              + Add contact
            </button>
          </div>
        </>
      )}

      {mode === 'edit' && (
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Contact label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Avis SAL Roadside"
              enterKeyHint="next"
              required
            />
          </div>
          <div className="form-group">
            <label>Phone number (+503 for local)</label>
            <input
              type="tel"
              inputMode="tel"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="e.g. +503 2339-9268"
              enterKeyHint="next"
            />
          </div>
          <div className="form-group">
            <label>Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="WhatsApp / 24-hr desk"
              enterKeyHint="done"
            />
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn-sheet-cancel" onClick={() => setMode('manage')}>
              Back
            </button>
            <button type="submit" className="btn-sheet-save">
              Save contact
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
};
