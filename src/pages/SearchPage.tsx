import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import { MediaPosterCard } from '../components/MediaPosterCard';
import { PosterGridSkeleton } from '../components/Skeleton';

const QUICK_KEYWORDS = ['Sci-Fi', 'Drama', '4K HDR', 'Series', 'Mystery', 'Dolby'];

export const SearchPage: React.FC = () => {
  const { catalog, searchQuery, setSearchQuery, getPlayableStreams } = useApp();

  const trimmedQuery = searchQuery.trim();
  const [isSearching, setIsSearching] = useState(false);
  const lastQueryRef = useRef(trimmedQuery);

  useEffect(() => {
    if (lastQueryRef.current === trimmedQuery) return;
    lastQueryRef.current = trimmedQuery;
    if (!trimmedQuery) {
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const timer = window.setTimeout(() => setIsSearching(false), 200);
    return () => window.clearTimeout(timer);
  }, [trimmedQuery]);

  const results = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return catalog;
    return catalog.filter((item) => {
      const text = `${item.title} ${item.originalTitle ?? ''} ${item.genres.join(' ')} ${item.tags.join(' ')} ${item.cast.map((c) => c.name).join(' ')}`.toLowerCase();
      return text.includes(q);
    });
  }, [catalog, trimmedQuery]);

  const playableResults = useMemo(
    () => results.filter((m) => getPlayableStreams(m).length > 0),
    [results, getPlayableStreams]
  );

  const informationalResults = useMemo(
    () => results.filter((m) => getPlayableStreams(m).length === 0),
    [results, getPlayableStreams]
  );

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-6 pb-16 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">
            {trimmedQuery ? `Results for "${trimmedQuery}"` : 'Search Catalog'}
          </h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Use the top navigation search bar to filter movies, series, genres, and cast across your configured sources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!trimmedQuery ? (
            QUICK_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => setSearchQuery(kw)}
                className="rounded border border-white/12 bg-[#1F1F1F] px-3 py-1.5 text-xs font-medium text-[#E5E5E5] transition-colors hover:border-white/35 hover:text-white"
              >
                {kw}
              </button>
            ))
          ) : (
            <>
              <span className="font-mono text-xs text-[#B3B3B3]">
                {results.length} match{results.length === 1 ? '' : 'es'}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="flex items-center gap-1.5 rounded border border-white/15 bg-[#222222] px-3 py-1.5 text-xs font-medium text-white hover:border-[#E50914]"
              >
                <FontAwesomeIcon icon={faXmark} />
                <span>Clear Query</span>
              </button>
            </>
          )}
        </div>
      </div>

      {isSearching ? (
        <PosterGridSkeleton count={6} label="Searching media catalog..." />
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#181818] py-16 text-center">
          <FontAwesomeIcon icon={faMagnifyingGlass} className="text-3xl text-[#808080]" />
          <h2 className="mt-4 font-display text-lg font-bold text-[#FFFFFF]">
            No Results for "{trimmedQuery}"
          </h2>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Try another keyword in the top search bar or configure additional media sources in Discover.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-4 rounded bg-white px-4 py-2 text-xs font-bold text-[#141414] hover:bg-white/85"
          >
            Reset Search
          </button>
        </div>
      ) : (
        <>
          {playableResults.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-base font-bold text-[#FFFFFF]">
                Playable in Configured Sources ({playableResults.length})
              </h2>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {playableResults.map((item) => (
                  <MediaPosterCard key={item.id} item={item} sourceTag="search-playable" />
                ))}
              </div>
            </section>
          )}

          {informationalResults.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-base font-bold text-[#B3B3B3]">
                Catalog Matches Without Active Streams ({informationalResults.length})
              </h2>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {informationalResults.map((item) => (
                  <MediaPosterCard key={item.id} item={item} sourceTag="search-info" />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
