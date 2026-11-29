import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faBackwardStep,
  faChartSimple,
  faCheck,
  faChevronDown,
  faChevronUp,
  faClosedCaptioning,
  faCompress,
  faExpand,
  faForwardStep,
  faGaugeHigh,
  faListOl,
  faPause,
  faPlay,
  faPlus,
  faRotateRight,
  faSpinner,
  faTowerBroadcast,
  faTriangleExclamation,
  faVolumeHigh,
  faVolumeXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import {
  extractCompactStreamSpecs,
  extractStreamSpecBadges,
  formatRuntimeLabel,
  formatTimecode,
} from '../utils/transportUrl';
import { StreamSpecOsd } from '../components/StreamSpecOsd';

type PlayerMenu =
  | 'none'
  | 'subtitles'
  | 'audio'
  | 'speed'
  | 'episodes'
  | 'casting'
  | 'statistics';

export const PlayerPage: React.FC = () => {
  const {
    playerSession,
    closePlayer,
    catalog,
    morphSourceTag,
    launchPlayer,
    getPlayableStreams,
    updateWatchProgress,
    favorites,
    toggleFavorite,
    settings,
  } = useApp();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const infoTimerRef = useRef<number | null>(null);

  const prevMediaIdRef = useRef<string | null>(null);

  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(142);
  const [volume, setVolume] = useState(82);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [subtitleTrack, setSubtitleTrack] = useState<string>(settings.defaultSubtitleLang);
  const [audioTrack, setAudioTrack] = useState<string>('Original · Atmos 7.1');
  const [castTarget, setCastTarget] = useState<string>('Local Desktop Display');
  const [activeMenu, setActiveMenu] = useState<PlayerMenu>('none');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nextDismissed, setNextDismissed] = useState(false);
  const [showSpecOsd, setShowSpecOsd] = useState(false);
  const [showInfoOsd, setShowInfoOsd] = useState(false);

  const item = useMemo(
    () => (playerSession ? catalog.find((m) => m.id === playerSession.mediaId) ?? null : null),
    [catalog, playerSession]
  );

  const episode = useMemo(() => {
    if (!item?.episodes || !playerSession?.episodeId) return undefined;
    return item.episodes.find((e) => e.id === playerSession.episodeId);
  }, [item, playerSession]);

  const nextEpisode = useMemo(() => {
    if (!item?.episodes || !episode) return undefined;
    const idx = item.episodes.findIndex((e) => e.id === episode.id);
    if (idx >= 0 && idx < item.episodes.length - 1) {
      return item.episodes[idx + 1];
    }
    return undefined;
  }, [item, episode]);

  const durationSeconds = (episode?.durationMinutes ?? item?.runtimeMinutes ?? 120) * 60;
  const runtimeLabel = formatRuntimeLabel(
    episode?.durationMinutes ?? item?.runtimeMinutes ?? 120
  );
  const isFavorited = item ? favorites.includes(item.id) : false;

  const specBadges = useMemo(
    () => (playerSession ? extractStreamSpecBadges(playerSession.stream, item?.tags ?? []) : []),
    [playerSession, item?.tags]
  );

  const compactSpecs = useMemo(
    () => (playerSession ? extractCompactStreamSpecs(playerSession.stream, item?.tags ?? []) : []),
    [playerSession, item?.tags]
  );

  const markPlayerReady = useCallback(() => {
    setIsPlayerReady(true);
  }, []);

  // Reset state cleanly when playerSession changes and wait for the one-shot morph to settle
  useEffect(() => {
    if (!playerSession) {
      prevMediaIdRef.current = null;
      setIsPlayerReady(false);
      setShowSpecOsd(false);
      setShowInfoOsd(false);
      return;
    }

    const isSameMediaEpisodeSwitch = prevMediaIdRef.current === playerSession.mediaId;
    prevMediaIdRef.current = playerSession.mediaId;

    setIsPlayerReady(false);
    setIsPlaying(true);
    setIsBuffering(false);
    setStreamError(null);
    setCurrentTime(142);
    setActiveMenu('none');
    setNextDismissed(false);
    setShowSpecOsd(false);
    setShowInfoOsd(false);

    if (infoTimerRef.current !== null) {
      window.clearTimeout(infoTimerRef.current);
      infoTimerRef.current = null;
    }

    // Fallback readiness timer (covers reduced-motion, unmatched layoutId, or in-player episode switches)
    const fallbackMs = isSameMediaEpisodeSwitch ? 160 : 540;
    const readyTimer = window.setTimeout(() => {
      setIsPlayerReady(true);
    }, fallbackMs);

    return () => {
      window.clearTimeout(readyTimer);
    };
  }, [playerSession?.mediaId, playerSession?.episodeId, playerSession?.stream.id]);

  // Reveal OSD, format badges, and start their 5-second auto-dismiss window only once player is ready
  useEffect(() => {
    if (!playerSession || !isPlayerReady) return;

    setShowSpecOsd(true);
    setShowInfoOsd(true);

    if (infoTimerRef.current !== null) {
      window.clearTimeout(infoTimerRef.current);
      infoTimerRef.current = null;
    }

    const specTimer = window.setTimeout(() => {
      setShowSpecOsd(false);
    }, 5000);
    infoTimerRef.current = window.setTimeout(() => {
      setShowInfoOsd(false);
      infoTimerRef.current = null;
    }, 5000);

    return () => {
      window.clearTimeout(specTimer);
      if (infoTimerRef.current !== null) {
        window.clearTimeout(infoTimerRef.current);
        infoTimerRef.current = null;
      }
    };
  }, [isPlayerReady, playerSession?.mediaId, playerSession?.episodeId, playerSession?.stream.id]);

  // Playback ticker
  useEffect(() => {
    if (!playerSession || !isPlaying || isBuffering || streamError) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = Math.min(durationSeconds, prev + speed);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playerSession, isPlaying, isBuffering, streamError, durationSeconds, speed]);

  // Persist watch progress cleanly on pause / exit
  useEffect(() => {
    if (!playerSession || !item) return;
    const pct = (currentTime / durationSeconds) * 100;
    const syncTimer = window.setTimeout(() => {
      updateWatchProgress(item.id, pct, currentTime, durationSeconds, episode?.id);
    }, 800);
    return () => window.clearTimeout(syncTimer);
  }, [currentTime, durationSeconds, item, episode, playerSession, updateWatchProgress]);

  // Keyboard shortcuts inside Player
  useEffect(() => {
    if (!playerSession) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentTime((t) => Math.min(durationSeconds, t + 10));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentTime((t) => Math.max(0, t - 10));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playerSession, durationSeconds]);

  // Procedural ambient cinema canvas frame (high performance, stops on pause/close)
  useEffect(() => {
    if (!playerSession || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#07080B';
      ctx.fillRect(0, 0, w, h);

      const accent = '#E50914';
      const grad = ctx.createRadialGradient(
        w * (0.45 + Math.sin(phase * 0.4) * 0.12),
        h * (0.42 + Math.cos(phase * 0.3) * 0.08),
        40,
        w * 0.5,
        h * 0.5,
        w * 0.65
      );
      grad.addColorStop(0, `${accent}3D`);
      grad.addColorStop(0.55, '#14192344');
      grad.addColorStop(1, '#050608');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle anamorphic horizon line
      ctx.strokeStyle = `${accent}44`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.52);
      ctx.lineTo(w, h * 0.52);
      ctx.stroke();

      if (isPlaying && !isBuffering && !streamError) {
        phase += 0.015 * speed;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [playerSession, isPlaying, isBuffering, streamError, speed, item]);

  if (!playerSession || !item) return null;

  const viewportLayoutId = `media-viewport-${morphSourceTag}-${item.id}`;
  const titleLayoutId = `media-title-${morphSourceTag}-${item.id}`;
  const remainingSeconds = Math.max(0, durationSeconds - currentTime);
  const showNextPrompt =
    !nextDismissed && nextEpisode && (remainingSeconds <= 45 || currentTime / durationSeconds >= 0.94);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    } else {
      setIsFullscreen((f) => !f);
    }
  };

  const handlePlayEpisode = (epId: string) => {
    const streams = getPlayableStreams(item, epId);
    const chosen = streams[0] ?? playerSession.stream;
    launchPlayer(item.id, chosen, epId);
  };

  const handleToggleInfoOsd = () => {
    if (infoTimerRef.current !== null) {
      window.clearTimeout(infoTimerRef.current);
      infoTimerRef.current = null;
    }
    setShowInfoOsd((prev) => !prev);
  };

  const synopsisText = episode?.synopsis?.trim() || item.synopsis;

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }}
      role="region"
      aria-label="Full-screen Video Player"
      data-player-ready={isPlayerReady ? 'true' : 'false'}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden text-[#FFFFFF]"
    >
      {/* Pure Visual Cinema Stage (Morphs directly from Spotlight / Sidecard / Full Details Backdrop) */}
      <motion.div
        layoutId={viewportLayoutId}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        onLayoutAnimationComplete={markPlayerReady}
        className="fixed inset-0 z-0 overflow-hidden bg-[#050608]"
      >
        {(item.backdropUrl || item.posterUrl) && (
          <motion.img
            src={item.backdropUrl || item.posterUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            initial={{ opacity: 0.92, scale: 1.02 }}
            animate={{ opacity: 0.42, scale: 1 }}
            transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full object-cover"
          />
        )}
        <motion.canvas
          ref={canvasRef}
          width={1280}
          height={720}
          data-testid="player-canvas"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.14, duration: 0.45 }}
          className="absolute inset-0 h-full w-full object-cover mix-blend-screen"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/75" />
      </motion.div>

      {/* Top Transport Bar */}
      <div className="relative z-10 flex min-h-[88px] items-center justify-between px-8 py-6">
        <div className="flex items-center gap-4">
          <AnimatePresence>
            {isPlayerReady && (
              <motion.button
                key="player-back-btn"
                type="button"
                aria-label="Exit player"
                onClick={closePlayer}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-black/55 px-4 text-xs font-medium text-[#FFFFFF] backdrop-blur-md hover:border-white/35"
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                <span>Back to Details</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Top-Center Title (Morphs smoothly from Details Header) */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 flex max-w-[38vw] -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center">
          <motion.h1
            layout="position"
            layoutId={titleLayoutId}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="truncate font-display text-lg font-bold tracking-[0.22em] text-[#FFFFFF]"
          >
            {item.title}
            {episode && (
              <span className="ml-3 font-mono text-xs font-medium tracking-normal text-[#E50914]">
                S{String(episode.season).padStart(2, '0')}E
                {String(episode.number).padStart(2, '0')}
              </span>
            )}
          </motion.h1>
        </div>

        {/* Simulation controls for Buffering / Error / Next Episode verification */}
        <AnimatePresence>
          {isPlayerReady && (
            <motion.div
              key="player-sim-controls"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => {
                  setStreamError(null);
                  setIsBuffering((b) => !b);
                }}
                className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] text-[#E5E5E5] hover:border-white/30"
              >
                {isBuffering ? 'Resume Stream' : 'Simulate Buffer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsBuffering(false);
                  setStreamError((err) =>
                    err ? null : 'Stream socket timed out while reading upstream block.'
                  );
                }}
                className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] text-[#E5E5E5] hover:border-white/30"
              >
                {streamError ? 'Clear Error' : 'Simulate Error'}
              </button>
              {nextEpisode && (
                <button
                  type="button"
                  onClick={() => {
                    setNextDismissed(false);
                    setCurrentTime(Math.max(0, durationSeconds - 15));
                  }}
                  className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] text-[#E50914] hover:border-[#E50914]"
                >
                  Jump to Outro
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* First-5-Seconds High-Spec Brand Badges OSD (Appears only after morph completes & player is ready) */}
      <AnimatePresence>
        {isPlayerReady && showSpecOsd && !streamError && specBadges.length > 0 && (
          <StreamSpecOsd badges={specBadges} durationMs={5000} />
        )}
      </AnimatePresence>

      {/* Center Stage: Subtitle / Buffering / Error */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6">
        {isPlayerReady && isBuffering && !streamError && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-black/75 px-8 py-6 backdrop-blur-md">
            <FontAwesomeIcon icon={faSpinner} spin className="text-2xl text-[#E50914]" />
            <p className="text-sm font-semibold text-[#FFFFFF]">Buffering Video Segment...</p>
            <p className="font-mono text-xs text-[#B3B3B3]">
              {playerSession.stream.bitrateMbps} Mbps · Hardware pipeline ({settings.hardwareDecoding})
            </p>
          </div>
        )}

        {isPlayerReady && streamError && (
          <div
            role="alert"
            className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-500/35 bg-[#161013]/95 px-7 py-6 text-center backdrop-blur-md"
          >
            <FontAwesomeIcon icon={faTriangleExclamation} className="text-2xl text-red-400" />
            <h2 className="font-display text-base font-bold text-[#FFFFFF]">Playback Interrupted</h2>
            <p className="text-xs text-[#E5E5E5]">{streamError}</p>
            <button
              type="button"
              onClick={() => {
                setStreamError(null);
                setIsBuffering(false);
                setIsPlaying(true);
              }}
              className="mt-2 flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
            >
              <FontAwesomeIcon icon={faRotateRight} />
              <span>Retry Playback</span>
            </button>
          </div>
        )}

        {isPlayerReady && !isBuffering && !streamError && !showInfoOsd && subtitleTrack !== 'Off' && (
          <div className="mt-auto mb-4 rounded-lg bg-black/65 px-4 py-1.5 text-center text-base font-medium text-[#FFFFFF]">
            {subtitleTrack === '简体中文'
              ? '[信号稳定] 轨道观测舱已进入日食阴影区。'
              : '[Telemetry steady] Observation deck entering eclipse shadow.'}
          </div>
        )}
      </div>

      {/* Bottom-Left Synopsis & Specs Summary OSD Card */}
      <AnimatePresence>
        {isPlayerReady && showInfoOsd && !streamError && (
          <motion.section
            data-testid="player-synopsis-osd"
            aria-label="Title synopsis and stream specifications"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto absolute bottom-32 left-8 z-20 w-[min(430px,calc(100vw-4rem))] rounded-2xl border border-white/10 bg-gradient-to-t from-black/85 via-black/65 to-black/35 p-5 shadow-2xl backdrop-blur-md"
          >
            <p className="text-xs font-medium text-[#B3B3B3]">
              Now Playing ·{' '}
              {item.type === 'movie'
                ? 'Film'
                : episode
                  ? `Series · S${String(episode.season).padStart(2, '0')}E${String(episode.number).padStart(2, '0')}`
                  : 'Series'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[0.14em] text-[#FFFFFF] sm:text-3xl">
              {item.title}
            </h2>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#E5E5E5]">
              <span>{item.year}</span>
              <span className="text-white/40">·</span>
              <span>{runtimeLabel}</span>
              {compactSpecs.map((spec) => (
                <span
                  key={spec}
                  className="inline-flex items-center rounded border border-white/45 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#FFFFFF]"
                >
                  {spec}
                </span>
              ))}
            </div>
            <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#E5E5E5]/90 sm:text-sm">
              {synopsisText}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-bold text-[#141414] transition-colors hover:bg-white/90"
              >
                <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                aria-label={
                  isFavorited
                    ? `Remove ${item.title} from My List`
                    : `Add ${item.title} to My List`
                }
                onClick={() => toggleFavorite(item.id)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm transition-colors ${
                  isFavorited
                    ? 'border-white/60 bg-white/20 text-[#FFFFFF]'
                    : 'border-white/30 bg-white/10 text-[#FFFFFF] hover:border-white/60 hover:bg-white/20'
                }`}
              >
                <FontAwesomeIcon icon={isFavorited ? faCheck : faPlus} />
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Next Episode Floating Prompt */}
      <AnimatePresence>
        {isPlayerReady && showNextPrompt && nextEpisode && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="absolute bottom-28 right-8 z-20 flex w-80 flex-col gap-3 rounded-2xl border border-white/15 bg-[#181818]/95 p-4 shadow-2xl backdrop-blur-xl"
          >
            <p className="font-mono text-[11px] text-[#E50914]">
              Up Next in {Math.max(1, Math.ceil(remainingSeconds))}s
            </p>
            <p className="font-display text-sm font-bold text-[#FFFFFF]">
              S{String(nextEpisode.season).padStart(2, '0')}E
              {String(nextEpisode.number).padStart(2, '0')} · {nextEpisode.title}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePlayEpisode(nextEpisode.id)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E50914] py-2 text-xs font-semibold text-white"
              >
                <FontAwesomeIcon icon={faPlay} />
                <span>Play Next</span>
              </button>
              <button
                type="button"
                onClick={() => setNextDismissed(true)}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#E5E5E5]"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Menu Drawer inside Player */}
      <AnimatePresence>
        {isPlayerReady && activeMenu !== 'none' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-24 right-8 z-20 w-80 rounded-2xl border border-white/15 bg-[#181818]/95 p-4 shadow-2xl backdrop-blur-xl"
          >
            {activeMenu === 'subtitles' && (
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Subtitles
                </h3>
                {['Off', 'English', '简体中文', 'Français'].map((track) => (
                  <button
                    key={track}
                    type="button"
                    onClick={() => {
                      setSubtitleTrack(track);
                      setActiveMenu('none');
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs ${
                      subtitleTrack === track
                        ? 'bg-[#E50914]/20 font-semibold text-[#E50914]'
                        : 'text-[#E5E5E5] hover:bg-white/5'
                    }`}
                  >
                    <span>{track}</span>
                  </button>
                ))}
              </div>
            )}

            {activeMenu === 'audio' && (
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Audio Tracks
                </h3>
                {[
                  'Original · Atmos 7.1',
                  'English · DTS-HD MA 5.1',
                  'Director Commentary · AAC 2.0',
                ].map((track) => (
                  <button
                    key={track}
                    type="button"
                    onClick={() => {
                      setAudioTrack(track);
                      setActiveMenu('none');
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs ${
                      audioTrack === track
                        ? 'bg-[#E50914]/20 font-semibold text-[#E50914]'
                        : 'text-[#E5E5E5] hover:bg-white/5'
                    }`}
                  >
                    <span>{track}</span>
                  </button>
                ))}
              </div>
            )}

            {activeMenu === 'speed' && (
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Playback Speed
                </h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0.5, 1, 1.25, 1.5, 2].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSpeed(s);
                        setActiveMenu('none');
                      }}
                      className={`rounded-lg py-2 font-mono text-xs ${
                        speed === s
                          ? 'bg-[#E50914] font-bold text-white'
                          : 'bg-[#242424] text-[#E5E5E5] hover:text-[#FFFFFF]'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeMenu === 'episodes' && (
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Episodes
                </h3>
                {item.episodes && item.episodes.length > 0 ? (
                  <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
                    {item.episodes.map((ep) => (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => {
                          handlePlayEpisode(ep.id);
                          setActiveMenu('none');
                        }}
                        className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
                          ep.id === episode?.id
                            ? 'bg-[#E50914]/20 font-semibold text-[#E50914]'
                            : 'text-[#E5E5E5] hover:bg-white/5'
                        }`}
                      >
                        <span className="truncate">
                          S{String(ep.season).padStart(2, '0')}E
                          {String(ep.number).padStart(2, '0')} · {ep.title}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#B3B3B3]">Single feature film.</p>
                )}
              </div>
            )}

            {activeMenu === 'casting' && (
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Cast Device
                </h3>
                {[
                  'Local Desktop Display',
                  'Living Room OLED (DLNA)',
                  'Studio Projector (AirPlay 2)',
                ].map((dev) => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => {
                      setCastTarget(dev);
                      setActiveMenu('none');
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs ${
                      castTarget === dev
                        ? 'bg-[#E50914]/20 font-semibold text-[#E50914]'
                        : 'text-[#E5E5E5] hover:bg-white/5'
                    }`}
                  >
                    <span>{dev}</span>
                  </button>
                ))}
              </div>
            )}

            {activeMenu === 'statistics' && (
              <div className="flex flex-col gap-2 text-xs">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Playback Statistics
                </h3>
                <div className="flex justify-between">
                  <span className="text-[#B3B3B3]">Video Codec</span>
                  <span className="font-mono text-[#FFFFFF]">{playerSession.stream.codec}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B3B3B3]">Resolution</span>
                  <span className="font-mono text-[#FFFFFF]">{playerSession.stream.resolution}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B3B3B3]">Stream Bitrate</span>
                  <span className="font-mono text-[#E50914]">
                    {playerSession.stream.bitrateMbps} Mbps
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B3B3B3]">Audio Track</span>
                  <span className="font-mono text-[#FFFFFF]">{playerSession.stream.audioCodec}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B3B3B3]">Dropped Frames</span>
                  <span className="font-mono text-emerald-400">0 / 14,280</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B3B3B3]">Buffer Ahead</span>
                  <span className="font-mono text-[#FFFFFF]">24.5 s</span>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Control Bar (Strictly 2 Rows: Timeline Scrubber + Single-Line Transport & Menus; appears once ready) */}
      <AnimatePresence>
        {isPlayerReady && (
          <motion.div
            key="player-bottom-controls"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10, transition: { duration: 0.12 } }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 border-t border-white/[0.08] bg-black/75 px-5 py-3.5 backdrop-blur-xl lg:px-8 lg:py-4"
          >
        {/* Row 1: Timeline Scrubber */}
        <div className="mb-3 flex items-center gap-3">
          <span className="w-14 shrink-0 font-mono text-xs text-[#E5E5E5] lg:w-16">
            {formatTimecode(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Seek timeline"
            min={0}
            max={durationSeconds}
            value={currentTime}
            onChange={(e) => setCurrentTime(Number(e.target.value))}
            className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[#E50914]"
          />
          <span className="w-14 shrink-0 text-right font-mono text-xs text-[#B3B3B3] lg:w-16">
            {formatTimecode(durationSeconds)}
          </span>
        </div>

        {/* Row 2: Single-Line Transport, Volume, Synopsis Trigger & Feature Menus */}
        <div
          data-testid="player-controls-row"
          className="flex flex-nowrap items-center justify-between gap-2 lg:gap-4"
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5 lg:gap-2.5">
            <button
              type="button"
              aria-label="Seek backward 10 seconds"
              onClick={() => setCurrentTime((t) => Math.max(0, t - 10))}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm text-[#E5E5E5] hover:bg-white/10 hover:text-[#FFFFFF] lg:h-9 lg:w-9"
            >
              <FontAwesomeIcon icon={faBackwardStep} />
            </button>
            <button
              type="button"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={() => setIsPlaying((p) => !p)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm text-[#141414] hover:bg-white/85 lg:h-10 lg:w-10"
            >
              <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
            </button>
            <button
              type="button"
              aria-label="Seek forward 10 seconds"
              onClick={() => setCurrentTime((t) => Math.min(durationSeconds, t + 10))}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm text-[#E5E5E5] hover:bg-white/10 hover:text-[#FFFFFF] lg:h-9 lg:w-9"
            >
              <FontAwesomeIcon icon={faForwardStep} />
            </button>

            <div className="ml-1 flex shrink-0 items-center gap-1.5 lg:ml-2 lg:gap-2">
              <button
                type="button"
                aria-label={muted ? 'Unmute' : 'Mute'}
                onClick={() => setMuted((m) => !m)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xs text-[#E5E5E5] hover:bg-white/10"
              >
                <FontAwesomeIcon icon={muted || volume === 0 ? faVolumeXmark : faVolumeHigh} />
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                className="h-1 w-14 cursor-pointer accent-[#E50914] xl:w-20"
              />
            </div>

            {/* Inline Synopsis Preview Trigger (Toggles Bottom-Left Synopsis & Specs OSD) */}
            <button
              type="button"
              data-testid="toggle-synopsis-osd"
              aria-expanded={showInfoOsd}
              aria-label={
                showInfoOsd
                  ? 'Hide title synopsis and specs'
                  : 'Show title synopsis and specs'
              }
              onClick={handleToggleInfoOsd}
              className={`ml-1 hidden min-w-0 flex-1 max-w-[200px] items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors md:flex lg:max-w-[240px] xl:max-w-[320px] ${
                showInfoOsd
                  ? 'border-white/35 bg-white/15 text-[#FFFFFF]'
                  : 'border-white/10 bg-white/[0.04] text-[#E5E5E5] hover:border-white/25 hover:bg-white/10 hover:text-[#FFFFFF]'
              }`}
            >
              <span className="truncate">{synopsisText}</span>
              <FontAwesomeIcon
                icon={showInfoOsd ? faChevronDown : faChevronUp}
                className="shrink-0 text-[10px] text-[#B3B3B3]"
              />
            </button>
          </div>

          {/* Menu Triggers: Subtitles, Audio, Speed, Episodes, Casting, Statistics, Fullscreen */}
          <div className="flex shrink-0 items-center gap-0.5 lg:gap-1">
            {(
              [
                { id: 'subtitles', label: 'Subtitles', icon: faClosedCaptioning },
                { id: 'audio', label: 'Audio', icon: faVolumeHigh },
                { id: 'speed', label: `${speed}x`, icon: faGaugeHigh },
                { id: 'episodes', label: 'Episodes', icon: faListOl },
                { id: 'casting', label: 'Cast', icon: faTowerBroadcast },
                { id: 'statistics', label: 'Stats', icon: faChartSimple },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                aria-label={btn.label}
                onClick={() =>
                  setActiveMenu((prev) => (prev === btn.id ? 'none' : btn.id))
                }
                className={`flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors lg:h-9 xl:px-2.5 ${
                  activeMenu === btn.id
                    ? 'bg-[#E50914] text-white'
                    : 'text-[#E5E5E5] hover:bg-white/10 hover:text-[#FFFFFF]'
                }`}
              >
                <FontAwesomeIcon icon={btn.icon} />
                <span className={btn.id === 'speed' ? '' : 'hidden lg:inline'}>{btn.label}</span>
              </button>
            ))}

            <button
              type="button"
              aria-label="Toggle fullscreen"
              onClick={handleToggleFullscreen}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs text-[#E5E5E5] hover:bg-white/10 hover:text-[#FFFFFF] lg:h-9 lg:w-9"
            >
              <FontAwesomeIcon icon={isFullscreen ? faCompress : faExpand} />
            </button>
          </div>
        </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
