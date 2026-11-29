import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookmark as faBookmarkSolid,
  faClapperboard,
  faEllipsisVertical,
  faPlay,
  faTv,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import type { MediaItem } from '../types/media';
import { ProgressiveImage } from './Skeleton';

interface MediaPosterCardProps {
  item: MediaItem;
  sourceTag: string;
  compact?: boolean;
  progressPercent?: number;
  episodeLabel?: string;
  episodeId?: string;
}

export const MediaPosterCard: React.FC<MediaPosterCardProps> = ({
  item,
  sourceTag,
  compact = false,
  progressPercent,
  episodeLabel,
  episodeId,
}) => {
  const {
    openSidecard,
    getPlayableStreams,
    favorites,
    openContextMenu,
    selectedMediaId,
    morphSourceTag,
    detailsState,
    playerSession,
  } = useApp();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [item.id, item.posterUrl, item.backdropUrl]);

  const streams = getPlayableStreams(item, episodeId);
  const isPlayable = streams.length > 0;
  const isFavorited = favorites.includes(item.id);
  const posterLayoutId = `media-poster-${sourceTag}-${item.id}`;
  const titleLayoutId = `media-title-${sourceTag}-${item.id}`;
  const isMorphedOut =
    selectedMediaId === item.id &&
    morphSourceTag === sourceTag &&
    (detailsState !== 'closed' || Boolean(playerSession));

  return (
    <div className="group relative flex flex-col">
      <button
        type="button"
        data-spatial-nav="true"
        onClick={() => openSidecard(item.id, { episodeId, sourceTag })}
        onContextMenu={(e) => {
          e.preventDefault();
          openContextMenu(e.clientX, e.clientY, item);
        }}
        aria-label={`Open ${item.title} details`}
        className="relative flex w-full flex-col text-left focus-visible:outline-none"
      >
        {/* Poster Frame with shared Framer Motion layoutId + outer & inner 3D depth shadows */}
        <motion.div
          layoutId={isMorphedOut ? undefined : posterLayoutId}
          transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
          className={`relative w-full overflow-hidden rounded-md border border-white/[0.1] bg-[#181818] shadow-[0_14px_28px_-10px_rgba(0,0,0,0.9),0_4px_12px_-2px_rgba(0,0,0,0.68)] transition-all duration-200 group-hover:-translate-y-1.5 group-hover:border-white/35 group-hover:shadow-[0_24px_46px_-12px_rgba(0,0,0,0.96),0_10px_20px_-6px_rgba(0,0,0,0.82),0_0_0_1px_rgba(255,255,255,0.18)] ${
            compact ? 'aspect-[16/10]' : 'aspect-[3/4]'
          } ${isMorphedOut ? 'opacity-0' : 'opacity-100'}`}
        >
          {item.posterUrl && !imgError && !compact ? (
            <ProgressiveImage
              src={item.posterUrl}
              alt={`${item.title} poster`}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : item.backdropUrl && !imgError && compact ? (
            <ProgressiveImage
              src={item.backdropUrl}
              alt={`${item.title} frame`}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            /* Cinema Editorial Typographic Poster Fallback */
            <div
              className="flex h-full w-full flex-col justify-between p-4"
              style={{
                background: `radial-gradient(circle at 20% 18%, rgba(229, 9, 20, 0.22), transparent 58%), linear-gradient(160deg, #242424 0%, #111111 100%)`,
              }}
            >
              <div className="flex items-center justify-between text-xs text-[#B3B3B3]">
                <FontAwesomeIcon
                  icon={item.type === 'movie' ? faClapperboard : faTv}
                  className="text-sm text-[#E50914]"
                />
                <span className="font-mono">{item.year}</span>
              </div>
              <div>
                <p className="font-display text-base font-bold leading-snug text-white line-clamp-2">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-[#B3B3B3] truncate">
                  {item.genres.join(' · ')}
                </p>
              </div>
            </div>
          )}

          {/* Contrast Scrim */}
          <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-75 transition-opacity group-hover:opacity-95" />

          {/* Inner Shadow & Specular Edge Catchlight Overlay (sits above artwork for true 3D depth) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] rounded-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_24px_rgba(0,0,0,0.58)] transition-shadow duration-200 group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.34),inset_0_0_30px_rgba(0,0,0,0.66)]"
          />

          {/* Hover Play Cue (Netflix Crisp White Circle) */}
          <div className="pointer-events-none absolute inset-0 z-[3] flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#141414] shadow-xl">
              <FontAwesomeIcon icon={faPlay} className="ml-0.5 text-sm" />
            </span>
          </div>

          {/* Netflix Red Bottom Progress Bar */}
          {typeof progressPercent === 'number' && progressPercent > 0 && (
            <div className="absolute inset-x-0 bottom-0 z-[3] h-1 bg-white/25">
              <div
                className="h-full bg-[#E50914]"
                style={{ width: `${Math.min(100, progressPercent)}%` }}
              />
            </div>
          )}
        </motion.div>

        {/* Clean Unboxed Metadata (Zero-Pill Discipline) */}
        <div className="mt-2.5 flex items-start justify-between gap-2 pr-6">
          <div className="min-w-0">
            <motion.h3
              layout="position"
              layoutId={isMorphedOut ? undefined : titleLayoutId}
              className={`truncate font-display text-sm font-semibold text-[#F5F5F1] transition-colors group-hover:text-white ${
                isMorphedOut ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {item.title}
            </motion.h3>
            <p className="mt-0.5 truncate text-xs text-[#B3B3B3]">
              {episodeLabel ? (
                <span>{episodeLabel}</span>
              ) : (
                <>
                  <span className="font-mono">{item.year}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.type === 'movie' ? 'Film' : 'Series'}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{isPlayable ? `${streams.length} Stream${streams.length > 1 ? 's' : ''}` : 'Info Only'}</span>
                </>
              )}
            </p>
          </div>
          {isFavorited && (
            <FontAwesomeIcon
              icon={faBookmarkSolid}
              className="mt-1 shrink-0 text-[11px] text-[#E50914]"
              aria-label="In Library"
            />
          )}
        </div>
      </button>

      {/* Context Menu Trigger */}
      <button
        type="button"
        aria-label={`More actions for ${item.title}`}
        onClick={(e) => {
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          openContextMenu(rect.left, rect.bottom + 6, item);
        }}
        className="absolute bottom-2 right-0 flex h-7 w-7 items-center justify-center rounded text-xs text-[#B3B3B3] opacity-0 transition-opacity hover:bg-white/10 hover:text-white group-hover:opacity-100 focus-visible:opacity-100"
      >
        <FontAwesomeIcon icon={faEllipsisVertical} />
      </button>
    </div>
  );
};
