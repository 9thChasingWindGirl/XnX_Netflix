import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFilter,
  faFolderOpen,
  faPlus,
  faRotate,
  faServer,
  faSliders,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import { filterDiscoverItems } from '../utils/transportUrl';
import { MediaPosterCard } from '../components/MediaPosterCard';
import { FilterSheetModal } from '../components/FilterSheetModal';
import { PosterGridSkeleton } from '../components/Skeleton';

export const DiscoverPage: React.FC = () => {
  const {
    catalog,
    sources,
    openSourceConfigModal,
    refreshTick,
  } = useApp();

  // Dimension 1: Origin (Media Source & Catalog)
  const [selectedSourceId, setSelectedSourceId] = useState<string>('all');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('all');

  // Dimension 2: Content Filters (separate from Origin!)
  const [filters, setFilters] = useState<{
    type: 'all' | 'movie' | 'series';
    genre: string;
    year: string;
    keyword: string;
  }>({
    type: 'all',
    genre: 'all',
    year: 'all',
    keyword: '',
  });
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [isLoadingOrigin, setIsLoadingOrigin] = useState(false);
  const originTimerRef = useRef<number | null>(null);

  const triggerOriginSkeleton = (ms = 340) => {
    if (originTimerRef.current !== null) {
      window.clearTimeout(originTimerRef.current);
    }
    setIsLoadingOrigin(true);
    originTimerRef.current = window.setTimeout(() => {
      setIsLoadingOrigin(false);
      originTimerRef.current = null;
    }, ms);
  };

  useEffect(() => {
    return () => {
      if (originTimerRef.current !== null) {
        window.clearTimeout(originTimerRef.current);
      }
    };
  }, []);

  const enabledSources = useMemo(
    () => sources.filter((s) => s.enabled),
    [sources]
  );

  const availableCatalogs = useMemo(() => {
    const set = new Set<string>();
    const activeList =
      selectedSourceId === 'all'
        ? enabledSources
        : enabledSources.filter((s) => s.id === selectedSourceId);
    activeList.forEach((s) => s.catalogs.forEach((c) => set.add(c)));
    return Array.from(set);
  }, [enabledSources, selectedSourceId]);

  const availableGenres = useMemo(
    () => Array.from(new Set(catalog.flatMap((m) => m.genres))).sort(),
    [catalog]
  );

  const availableYears = useMemo(
    () => Array.from(new Set(catalog.map((m) => String(m.year)))).sort((a, b) => Number(b) - Number(a)),
    [catalog]
  );

  const items = useMemo(
    () =>
      filterDiscoverItems(
        catalog,
        sources,
        { sourceId: selectedSourceId, catalogId: selectedCatalogId },
        filters
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, sources, selectedSourceId, selectedCatalogId, filters, refreshTick]
  );

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pb-16 pt-8">
      {/* Page Header + Persistent Media Source Configuration Entry */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">Discover</h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Playable poster wall backed by your configured media sources. Every title here has at least one active stream.
          </p>
        </div>

        <button
          type="button"
          data-spatial-nav="true"
          onClick={() => openSourceConfigModal()}
          className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F40612]"
        >
          <FontAwesomeIcon icon={faSliders} />
          <span>Configure Media Sources</span>
        </button>
      </div>

      {/* Dimension 1: Media Source & Catalog Selection (Content Origin) */}
      <section
        aria-label="Media Source and Catalog Origin"
        className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#181818] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5E5E5]">
            <FontAwesomeIcon icon={faServer} className="text-[#E50914]" />
            <span>Media Source Origin</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[#B3B3B3]">
              {enabledSources.length} active source{enabledSources.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => triggerOriginSkeleton(420)}
              className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#242424] px-2.5 py-1 text-[11px] font-medium text-[#E5E5E5] transition-colors hover:border-white/25 hover:text-white"
            >
              <FontAwesomeIcon icon={faRotate} spin={isLoadingOrigin} className="text-[10px]" />
              <span>Refresh Feed</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedSourceId('all');
              setSelectedCatalogId('all');
              triggerOriginSkeleton(300);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedSourceId === 'all'
                ? 'bg-[#E50914] text-white'
                : 'border border-white/10 bg-[#242424] text-[#E5E5E5] hover:border-white/25'
            }`}
          >
            All Sources
          </button>
          {enabledSources.map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => {
                setSelectedSourceId(src.id);
                setSelectedCatalogId('all');
                triggerOriginSkeleton(300);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedSourceId === src.id
                  ? 'bg-[#E50914] text-white'
                  : 'border border-white/10 bg-[#242424] text-[#E5E5E5] hover:border-white/25'
              }`}
            >
              {src.name} ({src.kind.toUpperCase()})
            </button>
          ))}
        </div>

        {availableCatalogs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
            <span className="text-xs text-[#B3B3B3]">Catalog:</span>
            <button
              type="button"
              onClick={() => {
                setSelectedCatalogId('all');
                triggerOriginSkeleton(260);
              }}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                selectedCatalogId === 'all'
                  ? 'bg-white/15 text-[#FFFFFF]'
                  : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
              }`}
            >
              All Catalogs
            </button>
            {availableCatalogs.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCatalogId(cat);
                  triggerOriginSkeleton(260);
                }}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  selectedCatalogId === cat
                    ? 'bg-white/15 text-[#FFFFFF]'
                    : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Dimension 2: Content Filters (Separate from Origin!) */}
      <section
        aria-label="Content Filters"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#181818] px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#242424] p-1">
            {(['all', 'movie', 'series'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, type: t }))}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  filters.type === t
                    ? 'bg-[#333333] text-[#FFFFFF]'
                    : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
                }`}
              >
                {t === 'all' ? 'All Types' : t === 'movie' ? 'Movies' : 'Series'}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by genre"
            value={filters.genre}
            onChange={(e) => setFilters((prev) => ({ ...prev, genre: e.target.value }))}
            className="h-8 rounded-lg border border-white/10 bg-[#242424] px-2.5 text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
          >
            <option value="all">All Genres</option>
            {availableGenres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <input
            type="search"
            aria-label="Filter by keyword"
            placeholder="Filter by keyword..."
            value={filters.keyword}
            onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value }))}
            className="h-8 w-48 rounded-lg border border-white/10 bg-[#242424] px-3 text-xs text-[#FFFFFF] placeholder-[#808080] focus:border-[#E50914] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#B3B3B3]">
            {items.length} playable item{items.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#242424] px-3 py-1.5 text-xs font-medium text-[#FFFFFF] hover:border-white/30"
          >
            <FontAwesomeIcon icon={faFilter} className="text-[#E50914]" />
            <span>Filter Sheet</span>
          </button>
        </div>
      </section>

      {/* Playable Poster Wall (with Skeleton transition on slow/origin switch) */}
      {isLoadingOrigin ? (
        <PosterGridSkeleton count={6} label="Loading playable titles from media sources..." />
      ) : items.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => (
            <MediaPosterCard key={item.id} item={item} sourceTag="discover-grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#181818] px-6 py-16 text-center">
          <FontAwesomeIcon icon={faFolderOpen} className="text-3xl text-[#808080]" />
          <h2 className="mt-4 font-display text-lg font-bold text-[#FFFFFF]">
            No Playable Titles Match Current Source &amp; Filters
          </h2>
          <p className="mt-1.5 max-w-md text-xs text-[#B3B3B3]">
            {enabledSources.length === 0
              ? 'All media sources are disabled or removed. Add or enable a media source to populate Discover.'
              : 'Adjust your content filters or configure an additional media source.'}
          </p>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedSourceId('all');
                setSelectedCatalogId('all');
                setFilters({ type: 'all', genre: 'all', year: 'all', keyword: '' });
              }}
              className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#242424] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
            >
              <FontAwesomeIcon icon={faRotate} />
              <span>Reset Selection</span>
            </button>
            <button
              type="button"
              onClick={() => openSourceConfigModal()}
              className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
            >
              <FontAwesomeIcon icon={faPlus} />
              <span>Add Media Source</span>
            </button>
          </div>
        </div>
      )}

      <FilterSheetModal
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        genres={availableGenres}
        years={availableYears}
        filters={filters}
        onChange={setFilters}
      />
    </div>
  );
};
