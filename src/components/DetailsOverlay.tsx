import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faBookmark as faBookmarkSolid,
  faCalendarCheck,
  faCalendarPlus,
  faCheck,
  faClapperboard,
  faCompress,
  faExpand,
  faFilm,
  faMagnifyingGlass,
  faPlay,
  faServer,
  faSliders,
  faStar,
  faTv,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { faBookmark as faBookmarkRegular } from '@fortawesome/free-regular-svg-icons';
import { useApp } from '../context/AppContext';
import {
  buildExternalPlayerLink,
  filterEpisodes,
} from '../utils/transportUrl';
import type { Episode, StreamSource } from '../types/media';
import { ProgressiveImage } from './Skeleton';

export const DetailsOverlay: React.FC = () => {
  const {
    catalog,
    selectedMediaId,
    selectedEpisodeId,
    detailsState,
    morphSourceTag,
    expandToFullDetails,
    collapseToSidecard,
    closeDetails,
    setSelectedEpisodeId,
    getPlayableStreams,
    launchPlayer,
    favorites,
    toggleFavorite,
    subscriptions,
    toggleSubscription,
    watchedEpisodes,
    toggleEpisodeWatched,
    openExternalUrl,
    settings,
    openSourceConfigModal,
    navigate,
  } = useApp();

  const [seasonFilter, setSeasonFilter] = useState<number | 'all'>('all');
  const [episodeQuery, setEpisodeQuery] = useState('');
  const [backdropImgError, setBackdropImgError] = useState(false);

  useEffect(() => {
    setBackdropImgError(false);
  }, [selectedMediaId]);

  const item = useMemo(
    () => catalog.find((m) => m.id === selectedMediaId) ?? null,
    [catalog, selectedMediaId]
  );

  const activeEpisode: Episode | undefined = useMemo(() => {
    if (!item?.episodes || item.episodes.length === 0) return undefined;
    if (selectedEpisodeId) {
      return item.episodes.find((ep) => ep.id === selectedEpisodeId) ?? item.episodes[0];
    }
    return item.episodes[0];
  }, [item, selectedEpisodeId]);

  const streams: StreamSource[] = useMemo(() => {
    if (!item) return [];
    return getPlayableStreams(item, activeEpisode?.id);
  }, [item, activeEpisode, getPlayableStreams]);

  const filteredEpisodes = useMemo(() => {
    if (!item?.episodes) return [];
    return filterEpisodes(item.episodes, seasonFilter, episodeQuery);
  }, [item, seasonFilter, episodeQuery]);

  const availableSeasons = useMemo(() => {
    if (!item?.episodes) return [];
    return Array.from(new Set(item.episodes.map((e) => e.season))).sort((a, b) => a - b);
  }, [item]);

  if (!item || detailsState === 'closed') {
    return null;
  }

  const isFavorited = favorites.includes(item.id);
  const isSubscribed = subscriptions.some((s) => s.mediaId === item.id);
  const canSubscribeCalendar = item.lifecycle === 'upcoming' || item.lifecycle === 'ongoing';
  const primaryStream = streams[0];

  const posterLayoutId = `media-poster-${morphSourceTag}-${item.id}`;
  const titleLayoutId = `media-title-${morphSourceTag}-${item.id}`;
  const viewportLayoutId = `media-viewport-${morphSourceTag}-${item.id}`;

  const handlePlayPrimary = () => {
    if (!primaryStream) return;
    launchPlayer(item.id, primaryStream, activeEpisode?.id);
  };

  const handleExternalLaunch = (stream: StreamSource) => {
    const uri = buildExternalPlayerLink(stream, settings.externalPlayerScheme);
    openExternalUrl(uri, `External Player (${settings.externalPlayerScheme})`);
  };

  return detailsState === 'sidecard' ? (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }}
      transition={{ duration: 0.24 }}
      className="fixed inset-0 z-40 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={closeDetails}
    >
      <motion.aside
        aria-label={`${item.title} sidecard preview`}
        initial={{ x: 40, opacity: 0.92 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 24, opacity: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-[540px] flex-col overflow-y-auto border-l border-white/10 bg-[#181818] shadow-2xl"
      >
        {/* Top Header Actions */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.08] bg-[#181818]/95 px-6 py-4 backdrop-blur-md">
          <span className="text-xs font-medium text-[#B3B3B3]">
            Quick Preview · {item.type === 'movie' ? 'Film' : 'Series'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-spatial-nav="true"
              onClick={expandToFullDetails}
              className="flex items-center gap-2 rounded border border-white/15 bg-[#242424] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/35"
            >
              <FontAwesomeIcon icon={faExpand} />
              <span>Full Details</span>
            </button>
            <button
              type="button"
              aria-label="Close sidecard"
              onClick={closeDetails}
              className="flex h-8 w-8 items-center justify-center rounded border border-white/10 text-sm text-[#B3B3B3] hover:bg-white/10 hover:text-white"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-6 p-6">
          {/* Clean 16:9 Cinema Stage (Shared Morph Target -> Full Details Backdrop -> Player Viewport) */}
          <div className="relative h-44 w-full overflow-hidden rounded-lg border border-white/10 bg-[#0B0B0B]">
            <motion.div
              layoutId={viewportLayoutId}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 overflow-hidden bg-[#0B0B0B]"
            >
              {item.backdropUrl && !backdropImgError ? (
                <ProgressiveImage
                  src={item.backdropUrl}
                  alt={`${item.title} preview`}
                  onError={() => setBackdropImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : item.posterUrl ? (
                <ProgressiveImage
                  src={item.posterUrl}
                  alt={`${item.title} preview`}
                  className="h-full w-full object-cover opacity-80"
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{
                    background: `radial-gradient(circle at 30% 25%, rgba(229,9,20,0.28), transparent 60%), linear-gradient(135deg, #222222 0%, #141414 100%)`,
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/25 to-black/35" />
            </motion.div>

            {primaryStream && (
              <button
                type="button"
                aria-label={`Play ${item.title}`}
                onClick={handlePlayPrimary}
                className="group/stage absolute inset-0 z-10 flex items-center justify-center"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#141414] shadow-xl transition-transform duration-200 group-hover/stage:scale-110 group-hover/stage:bg-white">
                  <FontAwesomeIcon icon={faPlay} className="ml-0.5" />
                </span>
              </button>
            )}
          </div>

          {/* Shared Morph Poster + Title + Primary Actions */}
          <div className="flex gap-5 rounded-lg border border-white/[0.08] bg-[#202020] p-4">
            <motion.div
              layoutId={posterLayoutId}
              transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
              className="h-44 w-32 shrink-0 overflow-hidden rounded-md border border-white/10 bg-[#141414]"
            >
              {item.posterUrl ? (
                <ProgressiveImage
                  src={item.posterUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background: `linear-gradient(150deg, rgba(229,9,20,0.22), #141414)`,
                  }}
                >
                  <FontAwesomeIcon
                    icon={item.type === 'movie' ? faClapperboard : faTv}
                    className="text-2xl text-white/75"
                  />
                </div>
              )}
            </motion.div>

            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <motion.h2
                  layout="position"
                  layoutId={titleLayoutId}
                  transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display text-2xl font-bold leading-tight text-white"
                >
                  {item.title}
                </motion.h2>
                <p className="mt-1.5 text-xs text-[#B3B3B3]">
                  <span className="font-mono">{item.year}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">{item.runtimeMinutes}m</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.genres.join(' / ')}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-semibold text-[#46D369]">
                    <FontAwesomeIcon icon={faStar} className="mr-1 text-[10px]" />
                    <span className="font-mono">{item.rating}</span>
                  </span>
                </p>
              </div>

              {/* Primary Action Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {primaryStream ? (
                  <button
                    type="button"
                    data-spatial-nav="true"
                    onClick={handlePlayPrimary}
                    className="flex items-center gap-2 rounded bg-white px-4 py-2 text-sm font-bold text-[#141414] transition-colors hover:bg-white/85"
                  >
                    <FontAwesomeIcon icon={faPlay} />
                    <span>{activeEpisode ? `Play S${activeEpisode.season}E${activeEpisode.number}` : 'Play Now'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      closeDetails();
                      navigate('discover');
                      openSourceConfigModal();
                    }}
                    className="flex items-center gap-2 rounded border border-white/15 bg-[#2A2A2A] px-3.5 py-2 text-xs font-medium text-white hover:border-[#E50914]"
                  >
                    <FontAwesomeIcon icon={faServer} className="text-[#E50914]" />
                    <span>No Stream Matched · Add Source</span>
                  </button>
                )}

                <button
                  type="button"
                  data-spatial-nav="true"
                  onClick={() => toggleFavorite(item.id)}
                  aria-label={isFavorited ? 'Remove from Library' : 'Add to Library'}
                  className="flex h-9 items-center gap-2 rounded border border-white/15 bg-[#262626] px-3 text-xs font-medium text-white transition-colors hover:border-white/35"
                >
                  <FontAwesomeIcon
                    icon={isFavorited ? faBookmarkSolid : faBookmarkRegular}
                    className={isFavorited ? 'text-[#E50914]' : ''}
                  />
                  <span>{isFavorited ? 'Saved' : 'My List'}</span>
                </button>

                {canSubscribeCalendar && (
                  <button
                    type="button"
                    data-spatial-nav="true"
                    onClick={() => toggleSubscription(item.id)}
                    className={`flex h-9 items-center gap-2 rounded px-3 text-xs font-medium transition-colors ${
                      isSubscribed
                        ? 'bg-[#E50914] text-white'
                        : 'border border-white/15 bg-[#262626] text-white hover:border-white/35'
                    }`}
                  >
                    <FontAwesomeIcon
                      icon={isSubscribed ? faCalendarCheck : faCalendarPlus}
                    />
                    <span>{isSubscribed ? 'Subscribed' : 'Calendar'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Synopsis */}
          <p className="text-sm leading-relaxed text-[#E5E5E5]">{item.synopsis}</p>

              {/* Episodes Preview (if series) */}
              {item.type === 'series' && item.episodes && item.episodes.length > 0 && (
                <section aria-label="Episodes">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-white">
                      Episodes ({item.episodes.length})
                    </h3>
                    <button
                      type="button"
                      onClick={expandToFullDetails}
                      className="text-xs font-medium text-[#E50914] hover:underline"
                    >
                      Search &amp; Season Filters
                    </button>
                  </div>
                  <div className="flex flex-col divide-y divide-white/[0.08] rounded-lg border border-white/10 bg-[#202020]">
                    {item.episodes.slice(0, 4).map((ep) => {
                      const isWatched = !!watchedEpisodes[ep.id];
                      const isSelected = activeEpisode?.id === ep.id;
                      return (
                        <div
                          key={ep.id}
                          className={`flex items-center gap-3 p-3 transition-colors ${
                            isSelected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedEpisodeId(ep.id)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded border border-white/10 bg-[#141414]">
                              {ep.thumbnail ? (
                                <ProgressiveImage
                                  src={ep.thumbnail}
                                  alt={ep.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[#808080]">
                                  <FontAwesomeIcon icon={faFilm} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-white">
                                <span className="font-mono text-[#E50914]">
                                  S{String(ep.season).padStart(2, '0')}E{String(ep.number).padStart(2, '0')}
                                </span>{' '}
                                {ep.title}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#B3B3B3]">
                                {ep.releaseDate} · {ep.durationMinutes}m
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label={isWatched ? `Mark ${ep.title} unwatched` : `Mark ${ep.title} watched`}
                            onClick={() => toggleEpisodeWatched(ep.id)}
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border text-xs transition-colors ${
                              isWatched
                                ? 'border-[#E50914] bg-[#E50914]/20 text-[#E50914]'
                                : 'border-white/10 text-[#808080] hover:text-white'
                            }`}
                          >
                            <FontAwesomeIcon icon={faCheck} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Streams List */}
              <section aria-label="Matched Streams">
                <h3 className="mb-3 font-display text-sm font-semibold text-white">
                  Available Streams ({streams.length})
                </h3>
                {streams.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {streams.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#202020] p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">{st.label}</p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[#B3B3B3]">
                            {st.sourceName} · {st.resolution} · {st.codec} · {st.bitrateMbps} Mbps · {st.fileSize}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => launchPlayer(item.id, st, activeEpisode?.id)}
                            aria-label={`Play stream ${st.label}`}
                            className="flex h-8 items-center gap-1.5 rounded bg-white px-3 text-xs font-bold text-[#141414] hover:bg-white/85"
                          >
                            <FontAwesomeIcon icon={faPlay} />
                            <span>Play</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Open ${st.label} in external player`}
                            onClick={() => handleExternalLaunch(st)}
                            className="flex h-8 w-8 items-center justify-center rounded border border-white/15 text-xs text-[#B3B3B3] hover:border-white/35 hover:text-white"
                          >
                            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-white/10 bg-[#202020] p-4 text-xs text-[#B3B3B3]">
                    Cross-library lookup found no playable streams in your currently enabled media sources. Informational display preserved.
                  </div>
                )}
              </section>
            </div>
          </motion.aside>
        </motion.div>
      ) : (
        /* FULL DETAILS VIEW (Seamless One-Shot Morph from Sidecard & into Player) */
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-40 overflow-y-auto bg-[#141414]"
        >
          {/* Large Backdrop Art Stage (Pure Visual Morph Target -> Player Cinema Stage) */}
          <div className="relative h-[460px] w-full overflow-hidden bg-[#0B0B0B]">
            <motion.div
              layoutId={viewportLayoutId}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 overflow-hidden bg-[#0B0B0B]"
            >
              {item.backdropUrl && !backdropImgError ? (
                <ProgressiveImage
                  src={item.backdropUrl}
                  alt={`${item.title} backdrop`}
                  onError={() => setBackdropImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : item.posterUrl && !backdropImgError ? (
                <ProgressiveImage
                  src={item.posterUrl}
                  alt={`${item.title} backdrop`}
                  onError={() => setBackdropImgError(true)}
                  className="h-full w-full scale-105 object-cover opacity-70 blur-sm"
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{
                    background: `radial-gradient(circle at 30% 25%, rgba(229,9,20,0.25), transparent 60%), linear-gradient(135deg, #222222 0%, #141414 100%)`,
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/65 to-[#141414]/35" />
            </motion.div>

            {/* Top Floating Controls (Outside morphing stage so buttons never stretch) */}
            <div className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1440px] items-center justify-between px-8 py-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  data-spatial-nav="true"
                  onClick={closeDetails}
                  className="flex items-center gap-2 rounded border border-white/15 bg-black/55 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md hover:bg-black/80"
                >
                  <FontAwesomeIcon icon={faArrowLeft} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  data-spatial-nav="true"
                  onClick={collapseToSidecard}
                  className="flex items-center gap-2 rounded border border-white/15 bg-black/55 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md hover:bg-black/80"
                >
                  <FontAwesomeIcon icon={faCompress} />
                  <span>Sidecard View</span>
                </button>
              </div>
              <button
                type="button"
                aria-label="Close full details"
                onClick={closeDetails}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-sm text-white backdrop-blur-md hover:bg-black/85"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
          </div>

          {/* Main 2-Column Content Grid */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 mx-auto -mt-44 max-w-[1440px] px-8 pb-16"
          >
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              {/* Left Column: Poster + Complete Synopsis + Cast + Unboxed Tags */}
              <div className="lg:col-span-7">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
                  <motion.div
                    layoutId={posterLayoutId}
                    transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
                    className="h-64 w-44 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#181818] shadow-2xl"
                  >
                    {item.posterUrl ? (
                      <ProgressiveImage
                        src={item.posterUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{
                          background: `linear-gradient(150deg, rgba(229,9,20,0.28), #141414)`,
                        }}
                      >
                        <FontAwesomeIcon
                          icon={item.type === 'movie' ? faClapperboard : faTv}
                          className="text-4xl text-white/80"
                        />
                      </div>
                    )}
                  </motion.div>

                  <div className="min-w-0 flex-1">
                    <motion.h1
                      layout="position"
                      layoutId={titleLayoutId}
                      className="font-display text-4xl font-extrabold tracking-tight text-white text-balance"
                    >
                      {item.title}
                    </motion.h1>
                    {item.originalTitle && (
                      <p className="mt-1 text-sm text-[#B3B3B3]">{item.originalTitle}</p>
                    )}

                    {/* Clean Unboxed Metadata */}
                    <p className="mt-3 text-sm text-[#E5E5E5]">
                      <span className="font-mono">{item.releaseDate}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.type === 'movie' ? 'Feature Film' : 'Series'}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">{item.runtimeMinutes} min</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-semibold text-[#46D369]">
                        <FontAwesomeIcon icon={faStar} className="mr-1 text-xs" />
                        <span className="font-mono">{item.rating}</span>
                      </span>
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {primaryStream ? (
                        <button
                          type="button"
                          data-spatial-nav="true"
                          onClick={handlePlayPrimary}
                          className="flex items-center gap-2.5 rounded bg-white px-6 py-2.5 text-sm font-bold text-[#141414] transition-colors hover:bg-white/85"
                        >
                          <FontAwesomeIcon icon={faPlay} />
                          <span>
                            {activeEpisode
                              ? `Play S${activeEpisode.season}E${activeEpisode.number}`
                              : 'Play Feature'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            closeDetails();
                            navigate('discover');
                            openSourceConfigModal();
                          }}
                          className="flex items-center gap-2 rounded border border-white/15 bg-[#222222] px-4 py-2.5 text-xs font-medium text-white hover:border-[#E50914]"
                        >
                          <FontAwesomeIcon icon={faServer} className="text-[#E50914]" />
                          <span>No Matching Library Stream · Configure Source</span>
                        </button>
                      )}

                      <button
                        type="button"
                        data-spatial-nav="true"
                        onClick={() => toggleFavorite(item.id)}
                        className="flex items-center gap-2 rounded border border-white/20 bg-[#222222]/90 px-4 py-2.5 text-sm font-medium text-white hover:border-white/40"
                      >
                        <FontAwesomeIcon
                          icon={isFavorited ? faBookmarkSolid : faBookmarkRegular}
                          className={isFavorited ? 'text-[#E50914]' : ''}
                        />
                        <span>{isFavorited ? 'In Library' : 'Add to Library'}</span>
                      </button>

                      {canSubscribeCalendar && (
                        <button
                          type="button"
                          data-spatial-nav="true"
                          onClick={() => toggleSubscription(item.id)}
                          className={`flex items-center gap-2 rounded px-4 py-2.5 text-sm font-medium transition-colors ${
                            isSubscribed
                              ? 'bg-[#E50914] text-white'
                              : 'border border-white/20 bg-[#222222]/90 text-white hover:border-white/40'
                          }`}
                        >
                          <FontAwesomeIcon
                            icon={isSubscribed ? faCalendarCheck : faCalendarPlus}
                          />
                          <span>{isSubscribed ? 'Subscribed' : 'Subscribe Calendar'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Synopsis & Tags */}
                <div className="mt-8 border-t border-white/[0.08] pt-6">
                  <h2 className="font-display text-base font-semibold text-white">Synopsis</h2>
                  <p className="mt-2.5 max-w-[70ch] text-base leading-relaxed text-[#E5E5E5]">
                    {item.synopsis}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#B3B3B3]">
                    <span>Genres: {item.genres.join(' · ')}</span>
                    <span aria-hidden="true">/</span>
                    <span>Formats &amp; Tags: {item.tags.join(' · ')}</span>
                  </div>
                </div>

                {/* Cast */}
                {item.cast.length > 0 && (
                  <div className="mt-8 border-t border-white/[0.08] pt-6">
                    <h2 className="font-display text-base font-semibold text-white">Cast</h2>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {item.cast.map((person) => (
                        <div
                          key={person.name}
                          className="rounded-lg border border-white/[0.08] bg-[#181818] px-4 py-3"
                        >
                          <p className="text-sm font-semibold text-white">{person.name}</p>
                          <p className="mt-0.5 text-xs text-[#B3B3B3]">{person.role}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Episodes + Streams Panels */}
              <div className="flex flex-col gap-6 lg:col-span-5">
                {item.type === 'series' && item.episodes && item.episodes.length > 0 && (
                  <section className="rounded-lg border border-white/10 bg-[#181818] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-base font-semibold text-white">
                        Episodes
                      </h2>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Filter episodes by season"
                          value={seasonFilter}
                          onChange={(e) =>
                            setSeasonFilter(
                              e.target.value === 'all' ? 'all' : Number(e.target.value)
                            )
                          }
                          className="h-8 rounded border border-white/15 bg-[#242424] px-2.5 text-xs text-white focus:border-[#E50914] focus:outline-none"
                        >
                          <option value="all">All Seasons</option>
                          {availableSeasons.map((s) => (
                            <option key={s} value={s}>
                              Season {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="relative mt-3">
                      <FontAwesomeIcon
                        icon={faMagnifyingGlass}
                        className="pointer-events-none absolute left-3 top-2.5 text-xs text-[#B3B3B3]"
                      />
                      <input
                        type="search"
                        aria-label="Search episodes"
                        placeholder="Search episode title or S01E02..."
                        value={episodeQuery}
                        onChange={(e) => setEpisodeQuery(e.target.value)}
                        className="h-8 w-full rounded border border-white/10 bg-[#242424] pl-8 pr-3 text-xs text-white placeholder-[#808080] focus:border-[#E50914] focus:outline-none"
                      />
                    </div>

                    <div className="mt-4 flex max-h-[340px] flex-col divide-y divide-white/[0.08] overflow-y-auto pr-1">
                      {filteredEpisodes.map((ep) => {
                        const isWatched = !!watchedEpisodes[ep.id];
                        const isSelected = activeEpisode?.id === ep.id;
                        return (
                          <div
                            key={ep.id}
                            className={`flex items-center gap-3 py-3 first:pt-1 last:pb-1 ${
                              isSelected ? 'rounded bg-white/[0.06] px-2' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedEpisodeId(ep.id)}
                              className="flex min-w-0 flex-1 items-center gap-3 text-left"
                            >
                              <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded border border-white/10 bg-[#242424]">
                                {ep.thumbnail ? (
                                  <ProgressiveImage
                                    src={ep.thumbnail}
                                    alt={ep.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-[#808080]">
                                    <FontAwesomeIcon icon={faFilm} />
                                  </div>
                                )}
                                {typeof ep.progressPercent === 'number' &&
                                  ep.progressPercent > 0 && (
                                    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                                      <div
                                        className="h-full bg-[#E50914]"
                                        style={{ width: `${ep.progressPercent}%` }}
                                      />
                                    </div>
                                  )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-white">
                                  <span className="font-mono text-xs text-[#E50914]">
                                    S{String(ep.season).padStart(2, '0')}E
                                    {String(ep.number).padStart(2, '0')}
                                  </span>{' '}
                                  {ep.title}
                                </p>
                                <p className="mt-0.5 line-clamp-1 text-xs text-[#B3B3B3]">
                                  {ep.synopsis}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] text-[#808080]">
                                  {ep.releaseDate} · {ep.durationMinutes}m
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              aria-label={
                                isWatched ? `Mark ${ep.title} unwatched` : `Mark ${ep.title} watched`
                              }
                              onClick={() => toggleEpisodeWatched(ep.id)}
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border text-xs transition-colors ${
                                isWatched
                                  ? 'border-[#E50914] bg-[#E50914]/20 text-[#E50914]'
                                  : 'border-white/10 text-[#808080] hover:text-white'
                              }`}
                            >
                              <FontAwesomeIcon icon={faCheck} />
                            </button>
                          </div>
                        );
                      })}
                      {filteredEpisodes.length === 0 && (
                        <p className="py-6 text-center text-xs text-[#B3B3B3]">
                          No episodes match your filter.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* Streams Panel */}
                <section className="rounded-lg border border-white/10 bg-[#181818] p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Streams {activeEpisode ? `· S${activeEpisode.season}E${activeEpisode.number}` : ''}
                    </h2>
                    <span className="font-mono text-xs text-[#B3B3B3]">
                      {streams.length} source{streams.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {streams.length > 0 ? (
                    <div className="mt-4 flex flex-col gap-2.5">
                      {streams.map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between gap-3 rounded border border-white/10 bg-[#222222] p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">{st.label}</p>
                            <p className="mt-1 truncate font-mono text-xs text-[#B3B3B3]">
                              {st.sourceName} · {st.resolution} · {st.codec} · {st.audioCodec} ·{' '}
                              {st.bitrateMbps} Mbps · {st.fileSize}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => launchPlayer(item.id, st, activeEpisode?.id)}
                              className="flex h-8 items-center gap-1.5 rounded bg-white px-3 text-xs font-bold text-[#141414] hover:bg-white/85"
                            >
                              <FontAwesomeIcon icon={faPlay} />
                              <span>Play</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Open ${st.label} in external player`}
                              onClick={() => handleExternalLaunch(st)}
                              className="flex h-8 w-8 items-center justify-center rounded border border-white/15 text-xs text-[#B3B3B3] hover:border-white/35 hover:text-white"
                            >
                              <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 rounded border border-white/10 bg-[#222222] p-4 text-xs text-[#B3B3B3]">
                      <p>
                        No playable streams matched across your enabled media sources. XnX Player keeps informational metadata intact without fabricating playback links.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          closeDetails();
                          navigate('discover');
                          openSourceConfigModal();
                        }}
                        className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#E50914] hover:underline"
                      >
                        <FontAwesomeIcon icon={faSliders} />
                        <span>Configure Media Sources on Discover</span>
                      </button>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </motion.div>
        </motion.div>
  );
};
