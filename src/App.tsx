import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TripProvider, useTrip, type DevFixtureMode } from './context/TripContext';
import type { ListCategory, TabKey } from './types/trip';
import { getTripStatus } from './utils/helpers';
import { ItineraryTab } from './components/tabs/ItineraryTab';
import { RouteTab } from './components/tabs/RouteTab';
import { ListsTab } from './components/tabs/ListsTab';
import { BasesTab } from './components/tabs/BasesTab';
import { LogisticsTab } from './components/tabs/LogisticsTab';
import { SosSheet } from './components/widgets/SosSheet';
import {
  IconBases,
  IconItinerary,
  IconLists,
  IconLogistics,
  IconMoon,
  IconRouteMap,
  IconSos,
  IconSun,
} from './components/icons/CustomIcons';

const NAV_ITEMS: { key: TabKey; label: string; Icon: React.FC<{ size?: number }> }[] = [
  { key: 'itinerary', label: 'Itinerary', Icon: IconItinerary },
  { key: 'route', label: 'Timeline', Icon: IconRouteMap },
  { key: 'lists', label: 'Lists', Icon: IconLists },
  { key: 'bases', label: 'Bases', Icon: IconBases },
  { key: 'logistics', label: 'Safety', Icon: IconLogistics },
];

const AppShell: React.FC = () => {
  const { state, devFixture, setDevFixture, toast, dismissToast, toggleTheme } = useTrip();

  const [activeTab, setActiveTab] = useState<TabKey>('itinerary');
  const [activeDay, setActiveDay] = useState<number>(() => {
    const status = getTripStatus();
    return status.liveDayNumber || 1;
  });
  const [previewLiveDay, setPreviewLiveDay] = useState<number | null>(null);
  const [activeListCat, setActiveListCat] = useState<ListCategory>('pretrip');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [devForceOffline, setDevForceOffline] = useState(false);
  const [sosState, setSosState] = useState<{ open: boolean; mode: 'dial' | 'manage' }>({
    open: false,
    mode: 'dial',
  });

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const effectiveOnline = import.meta.env.DEV && devForceOffline ? false : isOnline;

  const switchTab = (next: TabKey) => {
    setActiveTab(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleJumpToDay = (day: number) => {
    setActiveDay(day);
    setActiveTab('itinerary');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenPretrip = () => {
    setActiveListCat('pretrip');
    setActiveTab('lists');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="app-shell">
      {/* Static Twilight / Volcanic Ambient Glow Backdrop (Zero infinite motion loops) */}
      <div className="ambient-bg" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      {/* Floating Bottom Toast (Never obscures sticky header; supports Undo) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 10, x: '-50%' }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Sticky Frosted-Glass Header */}
      <header className="top-header">
        <div className="brand-wrap">
          <img
            src="./icons/icon-192.png"
            alt=""
            className="brand-emblem"
            width={34}
            height={34}
          />
          <div className="min-w-0">
            <div className="brand-title">El Salvador &apos;27</div>
            <div className="brand-sub">Jan 5–19 · 15-Day Road Trip</div>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="sos-pill"
            onClick={() => setSosState({ open: true, mode: 'dial' })}
            aria-label="Quick Dial and Safety"
          >
            <IconSos size={13} />
            <span>SOS</span>
          </button>

          <div
            className={`status-pill ${!effectiveOnline ? 'offline' : ''}`}
            title={effectiveOnline ? 'Online' : 'Offline ready'}
          >
            <span className="status-dot" />
            <span className="status-label">{effectiveOnline ? 'Online' : 'Offline'}</span>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle Light or Dark Mode"
          >
            {state.theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
          </button>
        </div>
      </header>

      {/* Main Content — Instant 0ms tab switches (zero exit-wait delay or CLS) */}
      <main className="main-content">
        {activeTab === 'itinerary' && (
          <ItineraryTab
            activeDay={activeDay}
            setActiveDay={setActiveDay}
            previewLiveDay={previewLiveDay}
            setPreviewLiveDay={setPreviewLiveDay}
            onOpenPretripList={handleOpenPretrip}
          />
        )}
        {activeTab === 'route' && (
          <RouteTab activeDay={activeDay} onJumpToDay={handleJumpToDay} />
        )}
        {activeTab === 'lists' && (
          <ListsTab activeCat={activeListCat} setActiveCat={setActiveListCat} />
        )}
        {activeTab === 'bases' && <BasesTab />}
        {activeTab === 'logistics' && (
          <LogisticsTab
            onOpenSosManager={() => setSosState({ open: true, mode: 'manage' })}
          />
        )}
      </main>

      {/* Floating Frosted-Glass 5-Tab Pill Navigation */}
      <div className="floating-nav-wrap">
        <nav className="floating-nav" aria-label="Main Navigation">
          {NAV_ITEMS.map(({ key, label, Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => switchTab(key)}
                aria-current={active ? 'page' : undefined}
              >
                {active && (
                  <motion.span
                    layoutId="floating-nav-pill"
                    className="nav-active-bg"
                    transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
                  />
                )}
                <span className="nav-item-inner">
                  <Icon size={20} />
                  <span>{label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Global Quick-Dial SOS Drawer */}
      <SosSheet
        open={sosState.open}
        initialMode={sosState.mode}
        onClose={() => setSosState((s) => ({ ...s, open: false }))}
      />

      {/* Dev-Only `break-ui` Fixture Toggle (Tree-shaken completely out of production dist/) */}
      {import.meta.env.DEV && (
        <div className="dev-break-bar" role="region" aria-label="Dev UI stress test toggle">
          {(['demo', 'worst', 'empty'] as DevFixtureMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`dev-break-btn ${devFixture === m ? 'active' : ''}`}
              onClick={() => setDevFixture(m)}
            >
              {m === 'demo' ? 'Demo' : m === 'worst' ? 'Worst case' : 'Empty'}
            </button>
          ))}
          <button
            type="button"
            className={`dev-break-btn ${devForceOffline ? 'active' : ''}`}
            onClick={() => setDevForceOffline((v) => !v)}
          >
            {devForceOffline ? 'Offline ON' : 'Offline'}
          </button>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <TripProvider>
    <AppShell />
  </TripProvider>
);

export default App;
