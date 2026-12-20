import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TripProvider, useTrip } from '../context/TripContext';
import { ConceptPassbookV2 } from './ConceptPassbookV2';
import { ConceptChronograph } from './ConceptChronograph';
import { ConceptIslandDeck } from './ConceptIslandDeck';
import '../prototypes/picker.css';

const VARIANTS = [
  { id: 'passbook-v2', label: 'D · Passbook 2.0', short: 'D' },
  { id: 'chronograph', label: 'E · Chronograph', short: 'E' },
  { id: 'island-deck', label: 'F · Island Deck', short: 'F' },
] as const;

function getInitialIndex(): number {
  if (typeof window === 'undefined') return 0;
  const v = parseInt(new URLSearchParams(window.location.search).get('v') || '', 10);
  if (v >= 1 && v <= VARIANTS.length) return v - 1;
  return 0;
}

const PickerV2Stage: React.FC = () => {
  const { toast, dismissToast } = useTrip();
  const [current, setCurrent] = useState<number>(getInitialIndex);
  const [replayKey, setReplayKey] = useState(0);
  const [ready, setReady] = useState(false);

  const pickerRef = useRef<HTMLElement | null>(null);
  const highlightRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveHighlight = useCallback((idx: number) => {
    const btn = itemRefs.current[idx];
    const hl = highlightRef.current;
    if (!btn || !hl) return;
    hl.style.width = `${btn.offsetWidth}px`;
    hl.style.transform = `translateX(${btn.offsetLeft}px)`;
  }, []);

  const selectVariant = useCallback((idx: number) => {
    if (idx < 0 || idx >= VARIANTS.length) return;
    setCurrent(idx);
    setReplayKey((k) => k + 1);
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(idx + 1));
    window.history.replaceState(null, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useLayoutEffect(() => {
    moveHighlight(current);
  }, [current, moveHighlight]);

  useEffect(() => {
    const onResize = () => moveHighlight(current);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [current, moveHighlight]);

  // Enable highlight slide transition only after first paint (PICKER.md contract)
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  // Sync page backdrop color so desktop outer margins match each concept seamlessly
  useEffect(() => {
    const bg = current === 0 ? '#E4E2DC' : current === 1 ? '#0A0908' : '#ECEAE3';
    document.body.style.backgroundColor = bg;
    document.documentElement.style.backgroundColor = bg;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', current === 0 ? '#F2F1EC' : current === 1 ? '#110F0E' : '#F9F8F4');
    }
  }, [current]);

  // Keyboard shortcuts: 1-3 (or D/E/F), ArrowLeft/ArrowRight, R
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= VARIANTS.length) {
        selectVariant(num - 1);
      } else if (e.key === 'd' || e.key === 'D') {
        selectVariant(0);
      } else if (e.key === 'e' || e.key === 'E') {
        selectVariant(1);
      } else if (e.key === 'f' || e.key === 'F') {
        selectVariant(2);
      } else if (e.key === 'ArrowRight') {
        selectVariant((current + 1) % VARIANTS.length);
      } else if (e.key === 'ArrowLeft') {
        selectVariant((current - 1 + VARIANTS.length) % VARIANTS.length);
      } else if (e.key === 'r' || e.key === 'R') {
        setReplayKey((k) => k + 1);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [current, selectVariant]);

  return (
    <>
      {/* Verbatim PICKER.md Floating Top Toggle Bar (D | E | F) */}
      <nav
        ref={pickerRef}
        className="proto-picker"
        data-position="top"
        data-ready={ready ? '' : undefined}
        aria-label="Round 2 prototype variants"
      >
        <span ref={highlightRef} className="proto-picker-highlight" aria-hidden="true" />
        {VARIANTS.map((v, i) => (
          <button
            key={v.id}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            className="proto-picker-item"
            data-active={current === i ? '' : undefined}
            aria-current={current === i ? 'true' : undefined}
            aria-label={v.label}
            title={v.label}
            onClick={() => selectVariant(i)}
          >
            {v.short}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay variant (R)"
          onClick={() => setReplayKey((k) => k + 1)}
        >
          ↻
        </button>
      </nav>

      {/* Instant-Swap Full-Size Prototype Stage */}
      <div id="stage" key={`${current}-${replayKey}`}>
        {current === 0 && <ConceptPassbookV2 />}
        {current === 1 && <ConceptChronograph />}
        {current === 2 && <ConceptIslandDeck />}
      </div>

      {/* Shared Toast for Plan B Swap / Undo / Offline Notes */}
      {toast && (
        <div
          className="toast"
          style={{ transform: 'translateX(-50%)' }}
          role="status"
          aria-live="polite"
        >
          <span className="toast-dot" />
          <span className="toast-msg">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              className="toast-undo-btn"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
            >
              {toast.undoLabel || 'Undo'}
            </button>
          )}
        </div>
      )}
    </>
  );
};

export const PrototypePickerV2App: React.FC = () => (
  <TripProvider>
    <PickerV2Stage />
  </TripProvider>
);
