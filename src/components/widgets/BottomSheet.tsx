import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  useDragControls,
  useReducedMotion,
  animate,
  type PanInfo,
} from 'framer-motion';
import { IconClose } from '../icons/CustomIcons';

interface BottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Native iOS 1:1 finger-tracking Bottom Sheet (gestures + apple-design + mobile-native):
 * - Portaled to document.body (z-index: 150) so it always sits cleanly above header & bottom dock
 * - Track phase: `useMotionValue(0)` moves 1:1 with finger; dedicated scrim fades 1:1 via `useTransform`
 * - Release phase: dismisses on distance (>110px) OR flick velocity (>500px/s); otherwise
 *   velocity-seeded spring snap-back
 * - Button open/close: critically damped (`bounce: 0`), zero artificial overshoot
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
}) => {
  const y = useMotionValue(0);
  const scrimDragOpacity = useTransform(y, [0, 340], [1, 0]);
  const dragControls = useDragControls();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    y.set(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, y]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 500) {
      onClose();
    } else {
      animate(y, 0, {
        type: 'spring',
        duration: prefersReduced ? 0.15 : 0.35,
        bounce: prefersReduced ? 0 : 0.16,
        velocity: info.velocity.y,
      });
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Separate drag-linked scrim so animate opacity and drag opacity never conflict */}
          <motion.div
            className="sheet-scrim"
            style={{ opacity: scrimDragOpacity }}
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            className="sheet-panel"
            style={{ y }}
            initial={prefersReduced ? { opacity: 0 } : { y: '100%' }}
            animate={prefersReduced ? { opacity: 1 } : { y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { y: '100%' }}
            transition={
              prefersReduced
                ? { duration: 0.16 }
                : { type: 'spring', bounce: 0, duration: 0.34 }
            }
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.08, bottom: 0.35 }}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
          >
            <div
              className="sheet-drag-header"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                dragControls.start(e);
              }}
            >
              <div className="sheet-handle-zone">
                <div className="sheet-handle" />
              </div>
              <div className="sheet-header">
                <div className="sheet-title-wrap">
                  <div className="sheet-title">{title}</div>
                  {subtitle && <div className="sheet-sub">{subtitle}</div>}
                </div>
                <button
                  className="icon-btn"
                  onClick={onClose}
                  aria-label="Close drawer"
                  type="button"
                >
                  <IconClose size={15} />
                </button>
              </div>
            </div>

            <div className="sheet-body">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
