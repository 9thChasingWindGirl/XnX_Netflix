import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleUser,
  faFilm,
  faMagnifyingGlass,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import type { PrimaryRoute } from '../types/media';

const PRIMARY_NAV: { id: PrimaryRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'discover', label: 'Discover' },
  { id: 'library', label: 'Library' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'addons', label: 'Addons' },
  { id: 'settings', label: 'Settings' },
];

export const TopNav: React.FC = () => {
  const {
    route,
    navigate,
    searchQuery,
    setSearchQuery,
    profile,
    closeDetails,
  } = useApp();

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isImmersiveHome = route === 'home' && !isScrolled;

  const handleNavClick = (id: PrimaryRoute) => {
    closeDetails();
    navigate(id);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    closeDetails();
    navigate('search');
  };

  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 ${
        isImmersiveHome
          ? 'border-b border-transparent bg-gradient-to-b from-[#070707]/85 via-[#0A0A0A]/45 to-transparent backdrop-blur-[4px]'
          : 'border-b border-white/[0.06] bg-gradient-to-b from-[#0B0B0B]/95 to-[#141414]/92 backdrop-blur-xl'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-6 lg:gap-8">
        {/* Zone 1: Netflix-styled Brand Wordmark */}
        <button
          type="button"
          data-spatial-nav="true"
          onClick={() => handleNavClick('home')}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left font-display text-xl font-extrabold tracking-tight text-white transition-opacity hover:opacity-90 focus-visible:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#E50914] text-white shadow-sm">
            <FontAwesomeIcon icon={faFilm} className="text-sm" />
          </span>
          <span>
            <span className="text-[#E50914]">XnX</span> Player
          </span>
        </button>

        {/* Zone 2: Primary Navigation (Home -> Discover -> Library -> Calendar -> Addons -> Settings) */}
        <nav
          aria-label="Primary navigation"
          className="no-scrollbar flex min-w-0 items-center gap-3.5 overflow-x-auto overflow-y-hidden md:gap-5 md:overflow-visible lg:gap-6"
        >
          {PRIMARY_NAV.map((item) => {
            const isActive =
              route === item.id ||
              (item.id === 'addons' && route === 'builtin-addon-config');
            return (
              <button
                key={item.id}
                type="button"
                data-spatial-nav="true"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap py-2 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'font-semibold text-white'
                    : 'text-[#B3B3B3] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="primary-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#E50914]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search + Account Trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3 text-xs text-[#B3B3B3]"
            />
            <input
              type="text"
              role="searchbox"
              aria-label="Search movies and series"
              placeholder="Titles, genres..."
              value={searchQuery}
              onFocus={() => {
                if (route !== 'search') {
                  closeDetails();
                  navigate('search');
                }
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (route !== 'search') {
                  closeDetails();
                  navigate('search');
                }
              }}
              className={`h-9 rounded border bg-[#0B0B0B]/90 pl-8 pr-7 text-sm text-white placeholder-[#808080] transition-all focus:w-52 focus:border-white/50 focus:outline-none lg:focus:w-64 ${
                route === 'search' ? 'w-52 border-white/40 lg:w-64' : 'w-40 border-white/15 lg:w-52'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-xs text-[#B3B3B3] hover:text-white"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            )}
          </form>

          <button
            type="button"
            data-spatial-nav="true"
            onClick={() => {
              closeDetails();
              navigate(profile.isGuest ? 'onboarding' : 'settings');
            }}
            aria-label={profile.isGuest ? 'Sign in or switch profile' : `Profile ${profile.displayName}`}
            className="flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded border border-white/15 bg-[#1F1F1F] px-3 text-xs font-medium text-white transition-colors hover:border-white/35 hover:bg-[#2A2A2A]"
          >
            <FontAwesomeIcon icon={faCircleUser} className="text-sm text-[#E50914]" />
            <span>{profile.isGuest ? 'Guest' : profile.displayName}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
