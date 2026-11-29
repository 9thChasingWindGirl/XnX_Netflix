import React from 'react';
import { motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCompactDisc,
  faDisplay,
  faFilm,
  faTowerBroadcast,
  faVolumeHigh,
  faWaveSquare,
} from '@fortawesome/free-solid-svg-icons';
import type { StreamSpecBadge } from '../utils/transportUrl';

interface StreamSpecOsdProps {
  badges: StreamSpecBadge[];
  durationMs?: number;
}

const SPECTRUM_BORDER =
  'linear-gradient(115deg, #FF3B30 0%, #FF9500 20%, #FFCC00 38%, #34C759 56%, #00C7BE 74%, #5856D6 90%, #AF52DE 100%)';

const COOL_IRIDESCENT_BORDER =
  'linear-gradient(115deg, #00E5FF 0%, #3B82F6 35%, #8B5CF6 68%, #EC4899 100%)';

const renderBrandEmblem = (badge: StreamSpecBadge) => {
  switch (badge.id) {
    case 'sdr':
    case 'hdr10':
    case 'hdr10-plus':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: SPECTRUM_BORDER }}
        >
          <div className="flex h-9 items-center justify-center rounded-[6.5px] bg-[#0B0E14] px-4">
            <span
              className="bg-clip-text font-display text-lg font-black tracking-wider text-transparent"
              style={{ backgroundImage: SPECTRUM_BORDER }}
            >
              {badge.qualifier ? `${badge.brand} ${badge.qualifier}` : badge.brand}
            </span>
          </div>
        </div>
      );

    case 'dts-hd':
    case 'dts-sound':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: COOL_IRIDESCENT_BORDER }}
        >
          <div className="flex h-9 items-center gap-2 rounded-[6.5px] bg-[#0B0E14] px-4">
            <span className="font-display text-lg font-black tracking-tight text-white">
              {badge.brand}
            </span>
            {badge.id === 'dts-hd' && (
              <span className="font-mono text-[10px] font-bold tracking-widest text-[#D8B4FE]">
                MASTER
              </span>
            )}
          </div>
        </div>
      );

    case 'dolby-vision':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: SPECTRUM_BORDER }}
        >
          <div className="flex h-9 items-center gap-2 rounded-[6.5px] bg-[#0B0E14] px-3.5">
            <span
              aria-hidden="true"
              className="flex h-5 items-center justify-center rounded-sm bg-white px-1.5 font-display text-[11px] font-black tracking-tighter text-[#0B0E14]"
            >
              <span>D</span>
              <span className="-ml-[1px] inline-block scale-x-[-1]">D</span>
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="font-display text-xs font-extrabold tracking-[0.14em] text-white">
                {badge.brand}
              </span>
              <span className="font-display text-xs font-light tracking-[0.18em] text-white/90">
                {badge.qualifier}
              </span>
            </div>
          </div>
        </div>
      );

    case 'dolby-atmos':
    case 'dolby-audio':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: COOL_IRIDESCENT_BORDER }}
        >
          <div className="flex h-9 items-center gap-2 rounded-[6.5px] bg-[#0B0E14] px-3.5">
            <span
              aria-hidden="true"
              className="flex h-5 items-center justify-center rounded-sm bg-white px-1.5 font-display text-[11px] font-black tracking-tighter text-[#0B0E14]"
            >
              <span>D</span>
              <span className="-ml-[1px] inline-block scale-x-[-1]">D</span>
            </span>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="font-display text-xs font-extrabold tracking-[0.14em] text-white">
                {badge.brand}
              </span>
              <span className="font-display text-xs font-medium tracking-[0.16em] text-[#E5E5E5]">
                {badge.qualifier}
              </span>
            </div>
            <FontAwesomeIcon
              icon={badge.id === 'dolby-atmos' ? faTowerBroadcast : faVolumeHigh}
              className="text-[10px] text-[#93C5FD]"
            />
          </div>
        </div>
      );

    case 'bluray':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: COOL_IRIDESCENT_BORDER }}
        >
          <div className="flex h-9 items-center gap-2 rounded-[6.5px] bg-[#0B0E14] px-3.5">
            <FontAwesomeIcon icon={faCompactDisc} className="text-sm text-sky-400" />
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-display text-xs font-bold tracking-tight text-white">
                {badge.brand}
              </span>
              {badge.qualifier && (
                <span className="font-mono text-[9px] font-semibold tracking-widest text-sky-300">
                  {badge.qualifier}
                </span>
              )}
            </div>
          </div>
        </div>
      );

    case '4k-uhd':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: SPECTRUM_BORDER }}
        >
          <div className="flex h-9 items-center gap-1.5 rounded-[6.5px] bg-[#0B0E14] px-3.5">
            <FontAwesomeIcon icon={faDisplay} className="text-[11px] text-white/85" />
            <div className="flex items-baseline gap-1 leading-none">
              <span className="font-display text-xs font-black tracking-tight text-white">
                {badge.brand}
              </span>
              <span className="font-mono text-[9px] font-semibold tracking-[0.14em] text-[#D4D4D8]">
                {badge.qualifier}
              </span>
            </div>
          </div>
        </div>
      );

    case 'lossless-pcm':
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: COOL_IRIDESCENT_BORDER }}
        >
          <div className="flex h-9 items-center gap-1.5 rounded-[6.5px] bg-[#0B0E14] px-3.5">
            <FontAwesomeIcon icon={faWaveSquare} className="text-[10px] text-cyan-300" />
            <span className="font-mono text-xs font-bold text-white">{badge.brand}</span>
            <span className="font-mono text-[9px] tracking-widest text-cyan-200">
              {badge.qualifier}
            </span>
          </div>
        </div>
      );

    case 'ten-bit':
    default:
      return (
        <div
          className="rounded-lg p-[1.5px] shadow-xl"
          style={{ background: COOL_IRIDESCENT_BORDER }}
        >
          <div className="flex h-9 items-center gap-1.5 rounded-[6.5px] bg-[#0B0E14] px-3.5">
            <FontAwesomeIcon icon={faFilm} className="text-[10px] text-[#D4D4D8]" />
            <span className="font-mono text-xs font-bold text-white">{badge.brand}</span>
            {badge.qualifier && (
              <span className="font-mono text-[9px] tracking-widest text-[#B3B3B3]">
                {badge.qualifier}
              </span>
            )}
          </div>
        </div>
      );
  }
};

export const StreamSpecOsd: React.FC<StreamSpecOsdProps> = ({
  badges,
  durationMs = 5000,
}) => {
  if (badges.length === 0) return null;

  return (
    <motion.aside
      role="status"
      aria-label="Stream format specifications OSD"
      data-testid="stream-spec-osd"
      initial={{ opacity: 0, x: 20, y: -4 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 16, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
      transition={{ duration: 0.32, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none absolute right-8 top-20 z-20 flex max-w-xl flex-col items-end gap-2"
    >
      <div className="relative flex flex-col items-end gap-2">
        <div className="flex flex-wrap items-center justify-end gap-2">
          {badges.map((badge) => (
            <div key={badge.id}>{renderBrandEmblem(badge)}</div>
          ))}
        </div>

        {/* 5-second auto-dismiss indicator */}
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: durationMs / 1000, ease: 'linear' }}
          style={{ transformOrigin: 'right center' }}
          className="h-[2px] w-36 rounded-full bg-gradient-to-l from-[#E50914] via-white/70 to-transparent"
        />
      </div>
    </motion.aside>
  );
};
