/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheckCircle, faCircleInfo, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { AppProvider, useApp } from './context/AppContext';
import { TopNav } from './components/TopNav';
import { DetailsOverlay } from './components/DetailsOverlay';
import { MediaSourceModal } from './components/MediaSourceModal';
import { ContextMenu } from './components/ContextMenu';
import { ExternalLinkModal } from './components/ExternalLinkModal';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { LibraryPage } from './pages/LibraryPage';
import { CalendarPage } from './pages/CalendarPage';
import { SearchPage } from './pages/SearchPage';
import { AddonsPage } from './pages/AddonsPage';
import { BuiltinAddonConfigPage } from './pages/BuiltinAddonConfigPage';
import { SettingsPage } from './pages/SettingsPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PlayerPage } from './pages/PlayerPage';
import { NotFoundPage } from './pages/NotFoundPage';

const AppShell: React.FC = () => {
  const { route, notice, playerSession, detailsState } = useApp();

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'discover':
        return <DiscoverPage />;
      case 'library':
        return <LibraryPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'search':
        return <SearchPage />;
      case 'addons':
        return <AddonsPage />;
      case 'builtin-addon-config':
        return <BuiltinAddonConfigPage />;
      case 'settings':
        return <SettingsPage />;
      case 'onboarding':
        return <OnboardingPage />;
      case 'not-found':
      default:
        return <NotFoundPage />;
    }
  };

  return (
    <LayoutGroup>
      <div className="min-h-screen bg-[#141414] text-white">
        {route !== 'onboarding' && <TopNav />}

        <main className={playerSession ? 'pointer-events-none select-none' : ''}>
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Seamless One-Shot Details & Player Morph Layers */}
        <AnimatePresence>
          {playerSession ? (
            <PlayerPage key="player-stage" />
          ) : detailsState !== 'closed' ? (
            <DetailsOverlay key={`details-${detailsState}`} />
          ) : null}
        </AnimatePresence>

        {/* Global Overlays */}
        <MediaSourceModal />
        <ContextMenu />
        <ExternalLinkModal />

        {/* Notice Toast */}
        <AnimatePresence>
          {notice && (
            <motion.div
              key={notice.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              role="status"
              className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-lg border border-white/15 bg-[#1F1F1F] px-4 py-2.5 text-xs font-medium text-white shadow-2xl"
            >
              <FontAwesomeIcon
                icon={
                  notice.tone === 'success'
                    ? faCheckCircle
                    : notice.tone === 'error'
                    ? faTriangleExclamation
                    : faCircleInfo
                }
                className={
                  notice.tone === 'success'
                    ? 'text-emerald-400'
                    : notice.tone === 'error'
                    ? 'text-[#E50914]'
                    : 'text-[#E50914]'
                }
              />
              <span>{notice.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <AppShell />
      </AppProvider>
    </MotionConfig>
  );
}
