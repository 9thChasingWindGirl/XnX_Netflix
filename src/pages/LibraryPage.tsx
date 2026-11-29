import React, { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookmark,
  faCloudArrowUp,
  faMagnifyingGlass,
  faPlus,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import { MediaPosterCard } from '../components/MediaPosterCard';
import { PosterGridSkeleton } from '../components/Skeleton';

export const LibraryPage: React.FC = () => {
  const {
    catalog,
    favorites,
    toggleFavorite,
    profile,
    navigate,
    openSourceConfigModal,
    triggerSyncNow,
  } = useApp();

  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'series'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'year'>('recent');
  const [query, setQuery] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = () => {
    setIsSyncing(true);
    triggerSyncNow();
    window.setTimeout(() => setIsSyncing(false), 420);
  };

  const items = useMemo(() => {
    const favItems = favorites
      .map((id) => catalog.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => m !== undefined);

    const filtered = favItems.filter((m) => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return m.title.toLowerCase().includes(q) || m.genres.join(' ').toLowerCase().includes(q);
      }
      return true;
    });

    if (sortBy === 'title') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'year') {
      return [...filtered].sort((a, b) => b.year - a.year);
    }
    return filtered;
  }, [catalog, favorites, typeFilter, sortBy, query]);

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pb-16 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">Library</h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Cross-library collection of stream favorites across all configured media sources. Works offline without login.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {profile.isGuest ? (
            <button
              type="button"
              onClick={() => navigate('onboarding')}
              className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#202020] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:border-[#E50914]"
            >
              <FontAwesomeIcon icon={faCloudArrowUp} className="text-[#E50914]" />
              <span>Sign In for Cross-Device Sync</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSync}
              className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#202020] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:border-white/30"
            >
              <FontAwesomeIcon icon={faCloudArrowUp} className="text-[#E50914]" />
              <span>{isSyncing ? 'Syncing...' : 'Sync Library'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#181818] p-1 border border-white/10">
            {(['all', 'movie', 'series'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === t
                    ? 'bg-[#E50914] text-white'
                    : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
                }`}
              >
                {t === 'all' ? 'All Saved' : t === 'movie' ? 'Movies' : 'Series'}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort library"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'year')}
            className="h-9 rounded-lg border border-white/10 bg-[#181818] px-3 text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="title">Sort: Title A–Z</option>
            <option value="year">Sort: Release Year</option>
          </select>

          <div className="relative">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3 top-2.5 text-xs text-[#B3B3B3]"
            />
            <input
              type="search"
              aria-label="Search library favorites"
              placeholder="Filter library..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-52 rounded-lg border border-white/10 bg-[#181818] pl-8 pr-3 text-xs text-[#FFFFFF] placeholder-[#808080] focus:border-[#E50914] focus:outline-none"
            />
          </div>
        </div>

        {favorites.length > 0 && (
          <button
            type="button"
            onClick={() => favorites.forEach((id) => toggleFavorite(id))}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#B3B3B3] hover:border-red-500/40 hover:text-red-300"
          >
            <FontAwesomeIcon icon={faTrash} />
            <span>Clear Favorites</span>
          </button>
        )}
      </div>

      {/* Grid or Empty State */}
      {isSyncing ? (
        <PosterGridSkeleton
          count={Math.max(4, Math.min(favorites.length || 6, 6))}
          label="Syncing saved Library titles..."
        />
      ) : items.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => (
            <MediaPosterCard key={item.id} item={item} sourceTag="library-grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#181818] px-6 py-16 text-center">
          <FontAwesomeIcon icon={faBookmark} className="text-3xl text-[#808080]" />
          <h2 className="mt-4 font-display text-lg font-bold text-[#FFFFFF]">
            {favorites.length === 0
              ? 'Your Cross-Library Collection Is Empty'
              : 'No Saved Titles Match Your Filter'}
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#B3B3B3]">
            Save movies or series from Discover or Home to build a unified cross-source replay collection, or sign in to sync favorites across devices.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                navigate('discover');
                openSourceConfigModal();
              }}
              className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
            >
              <FontAwesomeIcon icon={faPlus} />
              <span>Add Media Source</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('onboarding')}
              className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#242424] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
            >
              <FontAwesomeIcon icon={faCloudArrowUp} />
              <span>Log In for Sync</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
