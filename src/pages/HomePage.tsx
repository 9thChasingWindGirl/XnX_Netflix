import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCalendarCheck,
  faCalendarPlus,
  faChevronLeft,
  faChevronRight,
  faCircleInfo,
  faPlay,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import { MediaPosterCard } from '../components/MediaPosterCard';
import { HomeFeedSkeleton, ProgressiveImage } from '../components/Skeleton';

const TOP_NAV_HEIGHT_PX = 64;

interface StickyHomeSectionProps {
  id: string;
  ariaLabel: string;
  title: string;
  subtitle?: string;
  rightMeta?: React.ReactNode;
  children: React.ReactNode;
}

const StickyHomeSection: React.FC<StickyHomeSectionProps> = ({
  id,
  ariaLabel,
  title,
  subtitle,
  rightMeta,
  children,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const updatePinnedState = () => {
      rafId = 0;
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;
      const sRect = sectionEl.getBoundingClientRect();
      // Header sticks below TopNav once section top meets nav boundary until section leaves viewport
      const pinned =
        sRect.top <= TOP_NAV_HEIGHT_PX + 1 && sRect.bottom > TOP_NAV_HEIGHT_PX + 8;
      setIsPinned((prev) => (prev === pinned ? prev : pinned));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updatePinnedState);
    };

    updatePinnedState();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  return (
    <section ref={sectionRef} aria-label={ariaLabel} className="relative">
      <div
        ref={headerRef}
        data-testid={`home-sticky-header-${id}`}
        data-pinned={isPinned ? 'true' : 'false'}
        className={`sticky top-16 z-20 -mx-4 mb-2.5 flex items-baseline justify-between px-4 py-2.5 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-200 ${
          isPinned
            ? 'border-b border-white/[0.08] bg-[#141414]/92 shadow-[0_12px_26px_-10px_rgba(0,0,0,0.92)] backdrop-blur-xl'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div>
          <h2 className="font-display text-xl font-bold text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[#B3B3B3]">{subtitle}</p>}
        </div>
        {rightMeta}
      </div>
      {children}
    </section>
  );
};

export const HomePage: React.FC = () => {
  const {
    catalog,
    continueWatching,
    getPlayableStreams,
    openSidecard,
    launchPlayer,
    subscriptions,
    toggleSubscription,
    detailsState,
    playerSession,
    selectedMediaId,
    morphSourceTag,
    refreshTick,
  } = useApp();

  const [isFeedSkeleton, setIsFeedSkeleton] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('skeleton') === '1'
  );
  const firstTickRef = useRef(true);

  useEffect(() => {
    if (isFeedSkeleton) {
      const timer = window.setTimeout(() => setIsFeedSkeleton(false), 1200);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isFeedSkeleton]);

  useEffect(() => {
    if (firstTickRef.current) {
      firstTickRef.current = false;
      return;
    }
    setIsFeedSkeleton(true);
    const timer = window.setTimeout(() => setIsFeedSkeleton(false), 420);
    return () => window.clearTimeout(timer);
  }, [refreshTick]);

  const spotlightItems = useMemo(
    () =>
      catalog.filter((m) =>
        ['orbital-horizon', 'solaris-director-cut', 'silent-harbor'].includes(m.id)
      ),
    [catalog]
  );

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const currentSpotlight = spotlightItems[spotlightIdx] ?? spotlightItems[0];
  const spotlightStreams = currentSpotlight ? getPlayableStreams(currentSpotlight) : [];
  const isSpotlightSubscribed = currentSpotlight
    ? subscriptions.some((s) => s.mediaId === currentSpotlight.id)
    : false;

  const upcomingAndOngoing = useMemo(
    () => catalog.filter((m) => m.lifecycle === 'upcoming' || m.lifecycle === 'ongoing'),
    [catalog]
  );

  const featuredPlaylist = useMemo(
    () =>
      catalog.filter((m) =>
        [
          'orbital-horizon',
          'velvet-meridian',
          'glass-archipelago',
          'alpine-observatory',
          'solaris-director-cut',
          'monolith-coast',
        ].includes(m.id)
      ),
    [catalog]
  );

  const continueCards = useMemo(
    () =>
      continueWatching
        .map((cw) => {
          const item = catalog.find((m) => m.id === cw.mediaId);
          if (!item) return null;
          const ep = item.episodes?.find((e) => e.id === cw.episodeId);
          return { cw, item, ep };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [continueWatching, catalog]
  );

  if (isFeedSkeleton) {
    return <HomeFeedSkeleton />;
  }

  return (
    <div className="flex flex-col gap-10 pb-16">
      {/* Full-Bleed Netflix Cinema Hero Billboard */}
      {currentSpotlight && (() => {
        const spotlightCaptured =
          (detailsState !== 'closed' || Boolean(playerSession)) &&
          selectedMediaId === currentSpotlight.id &&
          morphSourceTag === 'home-spotlight';
        return (
        <section
          aria-label="Featured Spotlight"
          className="relative -mt-16 h-[560px] w-full overflow-visible bg-[#141414]"
        >
          {/* Ambient Blurred Color Spill Extending Smoothly Past Bottom Boundary */}
          {(currentSpotlight.backdropUrl || currentSpotlight.posterUrl) && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 inset-x-0 top-0 z-0 overflow-hidden"
              style={{
                maskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0) 32%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,0) 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0) 32%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,0) 100%)',
              }}
            >
              <img
                src={currentSpotlight.backdropUrl || currentSpotlight.posterUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full scale-110 object-cover opacity-50 blur-3xl saturate-150"
              />
            </div>
          )}

          <motion.div
            layoutId={spotlightCaptured ? undefined : `media-viewport-home-spotlight-${currentSpotlight.id}`}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSpotlight.id}
                initial={{ opacity: 0.4, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.3 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <div
                  className="h-full w-full"
                  style={{
                    maskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 56%, rgba(0,0,0,0.58) 80%, rgba(0,0,0,0) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 56%, rgba(0,0,0,0.58) 80%, rgba(0,0,0,0) 100%)',
                  }}
                >
                  {currentSpotlight.backdropUrl || currentSpotlight.posterUrl ? (
                    <ProgressiveImage
                      src={currentSpotlight.backdropUrl || currentSpotlight.posterUrl || ''}
                      alt={`${currentSpotlight.title} spotlight`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        background: `radial-gradient(circle at 75% 25%, rgba(229, 9, 20, 0.25), transparent 58%), linear-gradient(135deg, #1E1E1E 0%, #141414 100%)`,
                      }}
                    />
                  )}
                </div>

                {/* Top Boundary: Inner Shadow Vignette Mask under TopNav */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#070707]/95 via-[#0B0B0B]/55 to-transparent" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 shadow-[inset_0_64px_84px_-16px_rgba(0,0,0,0.92),inset_24px_0_64px_-24px_rgba(0,0,0,0.75),inset_-24px_0_64px_-24px_rgba(0,0,0,0.75)]"
                />

                {/* Left Editorial Readability Scrim */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#141414]/90 via-[#141414]/45 to-transparent" />

                {/* Bottom Boundary: Progressive Blur & Immersive Background Dissolve */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-44 backdrop-blur-md"
                  style={{
                    maskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.65) 55%, rgba(0,0,0,1) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.65) 55%, rgba(0,0,0,1) 100%)',
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#141414] via-[#141414]/70 to-transparent" />
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-6 pb-20 pt-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#E50914]">
                {currentSpotlight.lifecycle === 'upcoming'
                  ? 'Upcoming Premiere'
                  : currentSpotlight.lifecycle === 'ongoing'
                  ? 'Ongoing Series'
                  : 'Featured Cinema'}
                <span aria-hidden="true" className="text-[#B3B3B3]"> · </span>
                <span className="font-mono text-[#E5E5E5]">{currentSpotlight.year}</span>
                <span aria-hidden="true" className="text-[#B3B3B3]"> · </span>
                <span className="text-[#E5E5E5]">{currentSpotlight.genres.join(' / ')}</span>
              </p>

              <motion.h1
                layout="position"
                layoutId={spotlightCaptured ? undefined : `media-title-home-spotlight-${currentSpotlight.id}`}
                className="mt-2 font-display text-4xl font-extrabold tracking-tight text-white text-balance md:text-5xl"
              >
                {currentSpotlight.title}
              </motion.h1>

              <p className="mt-3 line-clamp-2 max-w-[58ch] text-sm leading-relaxed text-[#E5E5E5]">
                {currentSpotlight.synopsis}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {spotlightStreams.length > 0 ? (
                  <button
                    type="button"
                    data-spatial-nav="true"
                    onClick={() =>
                      launchPlayer(
                        currentSpotlight.id,
                        spotlightStreams[0],
                        currentSpotlight.episodes?.[0]?.id,
                        'home-spotlight'
                      )
                    }
                    className="flex items-center gap-2.5 rounded bg-white px-6 py-2.5 text-sm font-bold text-[#141414] transition-colors hover:bg-white/85"
                  >
                    <FontAwesomeIcon icon={faPlay} />
                    <span>Play</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded bg-black/60 px-4 py-2.5 text-xs text-[#E5E5E5] ring-1 ring-white/15">
                    <FontAwesomeIcon icon={faCircleInfo} className="text-[#E50914]" />
                    <span>Informational entry · No matching library stream</span>
                  </span>
                )}

                <button
                  type="button"
                  data-spatial-nav="true"
                  onClick={() =>
                    openSidecard(currentSpotlight.id, { sourceTag: 'home-spotlight' })
                  }
                  className="flex items-center gap-2 rounded bg-[#6D6D6E]/70 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#6D6D6E]/90"
                >
                  <FontAwesomeIcon icon={faCircleInfo} />
                  <span>More Info</span>
                </button>

                {(currentSpotlight.lifecycle === 'upcoming' ||
                  currentSpotlight.lifecycle === 'ongoing') && (
                  <button
                    type="button"
                    data-spatial-nav="true"
                    onClick={() => toggleSubscription(currentSpotlight.id)}
                    className={`flex items-center gap-2 rounded px-4 py-2.5 text-sm font-semibold backdrop-blur-md transition-colors ${
                      isSpotlightSubscribed
                        ? 'bg-[#E50914] text-white hover:bg-[#F40612]'
                        : 'bg-[#6D6D6E]/60 text-white hover:bg-[#6D6D6E]/85'
                    }`}
                  >
                    <FontAwesomeIcon
                      icon={isSpotlightSubscribed ? faCalendarCheck : faCalendarPlus}
                    />
                    <span>{isSpotlightSubscribed ? 'Subscribed' : 'Subscribe'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Carousel Controls */}
          <div className="absolute bottom-20 right-8 z-10 flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous spotlight item"
              onClick={() =>
                setSpotlightIdx(
                  (prev) => (prev - 1 + spotlightItems.length) % spotlightItems.length
                )
              }
              className="flex h-8 w-8 items-center justify-center rounded border border-white/20 bg-black/60 text-xs text-white hover:bg-black/85"
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>
            <div className="flex items-center gap-1.5 px-1">
              {spotlightItems.map((sp, idx) => (
                <button
                  key={sp.id}
                  type="button"
                  aria-label={`Spotlight slide ${idx + 1}: ${sp.title}`}
                  onClick={() => setSpotlightIdx(idx)}
                  className={`h-1 rounded-full transition-all ${
                    idx === spotlightIdx ? 'w-6 bg-[#E50914]' : 'w-2.5 bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="Next spotlight item"
              onClick={() => setSpotlightIdx((prev) => (prev + 1) % spotlightItems.length)}
              className="flex h-8 w-8 items-center justify-center rounded border border-white/20 bg-black/60 text-xs text-white hover:bg-black/85"
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </div>
        </section>
        );
      })()}

      <div className="relative z-10 mx-auto -mt-8 flex w-full max-w-[1440px] flex-col gap-12 px-6">
        {/* Continue Watching Row */}
        {continueCards.length > 0 && (
          <StickyHomeSection
            id="continue-watching"
            ariaLabel="Continue Watching"
            title="Continue Watching"
            rightMeta={
              <span className="font-mono text-xs text-[#B3B3B3]">
                {continueCards.length} active
              </span>
            }
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {continueCards.map(({ cw, item, ep }) => (
                <MediaPosterCard
                  key={item.id}
                  item={item}
                  sourceTag="home-continue"
                  compact
                  progressPercent={cw.progressPercent}
                  episodeId={cw.episodeId}
                  episodeLabel={
                    ep
                      ? `S${String(ep.season).padStart(2, '0')}E${String(ep.number).padStart(2, '0')} · ${ep.title} · ${cw.progressPercent}%`
                      : `${cw.progressPercent}% watched`
                  }
                />
              ))}
            </div>
          </StickyHomeSection>
        )}

        {/* Playlists / Curated Data Source Feed */}
        <StickyHomeSection
          id="curated-feed"
          ariaLabel="Curated Cinema Feed"
          title="Curated Data Source Feed"
          subtitle="Cross-library stream matching enabled automatically against your active media sources."
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {featuredPlaylist.map((item) => (
              <MediaPosterCard key={item.id} item={item} sourceTag="home-feed" />
            ))}
          </div>
        </StickyHomeSection>

        {/* Upcoming & Ongoing Releases -> Calendar Subscription Entry */}
        <StickyHomeSection
          id="upcoming"
          ariaLabel="Upcoming & Ongoing Releases"
          title="Upcoming & Coming Soon"
          subtitle="Subscribe titles here to track premieres and new episodes in Calendar."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {upcomingAndOngoing.map((item) => {
              const isSub = subscriptions.some((s) => s.mediaId === item.id);
              const matched = getPlayableStreams(item);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-lg border border-white/[0.1] bg-[#181818] p-4 shadow-[0_16px_32px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:shadow-[0_22px_40px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.2)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openSidecard(item.id, { sourceTag: 'home-upcoming' })}
                        className="text-left font-display text-base font-bold text-white hover:text-[#E50914]"
                      >
                        {item.title}
                      </button>
                      <span className="shrink-0 font-mono text-[11px] text-[#E50914]">
                        {item.nextAirDate ?? item.releaseDate}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#B3B3B3]">
                      {item.upcomingEpisodeLabel ?? item.genres.join(' · ')}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#D4D4D4]">
                      {item.synopsis}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3">
                    <span className="font-mono text-[11px] text-[#B3B3B3]">
                      {matched.length > 0 ? `${matched.length} Stream Matched` : 'Info Only'}
                    </span>
                    <button
                      type="button"
                      data-spatial-nav="true"
                      onClick={() => toggleSubscription(item.id)}
                      className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSub
                          ? 'bg-[#E50914] text-white hover:bg-[#F40612]'
                          : 'border border-white/15 bg-[#222222] text-white hover:border-white/35'
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={isSub ? faCalendarCheck : faCalendarPlus}
                      />
                      <span>{isSub ? 'Subscribed' : 'Subscribe'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </StickyHomeSection>
      </div>
    </div>
  );
};
