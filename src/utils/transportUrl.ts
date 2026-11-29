import type {
  Episode,
  MediaItem,
  MediaSourceConfigPayload,
  MediaSourceInstance,
  MediaSourceKind,
  StreamSource,
} from '../types/media';

/**
 * Encodes a UTF-8 JSON payload to URL-safe base64url without padding.
 */
export function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodes a URL-safe base64url string back to UTF-8 text.
 */
export function decodeBase64Url(encoded: string): string {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Builds the canonical IPC transportUrl required by UI-FUNCTIONS.en.md:
 * ipc://xnx/<kind>/<base64url(config)>/manifest.json
 */
export function buildMediaSourceTransportUrl(
  kind: MediaSourceKind,
  config: MediaSourceConfigPayload
): string {
  const serialized = JSON.stringify(config);
  const token = encodeBase64Url(serialized);
  return `ipc://xnx/${kind}/${token}/manifest.json`;
}

/**
 * Parses an ipc://xnx/<kind>/<base64url(config)>/manifest.json transportUrl.
 */
export function parseMediaSourceTransportUrl(
  transportUrl: string
): { kind: MediaSourceKind; config: MediaSourceConfigPayload } | null {
  const match = /^ipc:\/\/xnx\/([a-z0-9_-]+)\/([A-Za-z0-9_-]+)\/manifest\.json$/.exec(
    transportUrl.trim()
  );
  if (!match) {
    return null;
  }
  const kind = match[1] as MediaSourceKind;
  try {
    const json = decodeBase64Url(match[2]);
    const config = JSON.parse(json) as MediaSourceConfigPayload;
    return { kind, config };
  } catch {
    return null;
  }
}

/**
 * Cross-library stream lookup:
 * Returns only streams belonging to currently active/enabled media sources.
 * Never fabricates streams when no configured media source hosts the item.
 */
export function lookupPlayableStreams(
  item: MediaItem,
  activeSources: MediaSourceInstance[],
  episodeId?: string
): StreamSource[] {
  const enabledSourceIds = new Set(
    activeSources.filter((src) => src.enabled).map((src) => src.id)
  );
  const itemStreams = item.streams ?? [];
  return itemStreams.filter((stream) => {
    if (!enabledSourceIds.has(stream.sourceId)) {
      return false;
    }
    if (episodeId && stream.episodeId && stream.episodeId !== episodeId) {
      return false;
    }
    return true;
  });
}

/**
 * Generates an external player launch URI based on the configured player scheme.
 */
export function buildExternalPlayerLink(
  stream: StreamSource,
  scheme: 'xnx://' | 'iina://' | 'vlc://' | 'potplayer://'
): string {
  const target = encodeURIComponent(stream.externalUrl);
  if (scheme === 'iina://') {
    return `iina://weblink?url=${target}`;
  }
  return `${scheme}play?stream=${target}&label=${encodeURIComponent(stream.label)}`;
}

/**
 * Filters Discover items cleanly along two independent dimensions:
 * 1) Origin (sourceId + catalogId)
 * 2) Content filters (type + genre + keyword + year)
 */
export function filterDiscoverItems(
  catalog: MediaItem[],
  activeSources: MediaSourceInstance[],
  origin: { sourceId: string; catalogId: string },
  filters: {
    type: 'all' | 'movie' | 'series';
    genre: string;
    year: string;
    keyword: string;
  }
): MediaItem[] {
  const enabledSourceIds = new Set(
    activeSources.filter((s) => s.enabled).map((s) => s.id)
  );
  const query = filters.keyword.trim().toLowerCase();

  return catalog.filter((item) => {
    const playableStreams = lookupPlayableStreams(item, activeSources);
    if (playableStreams.length === 0) {
      return false;
    }

    if (origin.sourceId !== 'all') {
      const hasOriginSource = playableStreams.some(
        (s) => s.sourceId === origin.sourceId && enabledSourceIds.has(s.sourceId)
      );
      if (!hasOriginSource) {
        return false;
      }
    }

    if (origin.catalogId !== 'all' && !item.catalogIds.includes(origin.catalogId)) {
      return false;
    }

    if (filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }

    if (filters.genre !== 'all' && !item.genres.includes(filters.genre)) {
      return false;
    }

    if (filters.year !== 'all' && String(item.year) !== filters.year) {
      return false;
    }

    if (query) {
      const haystack = `${item.title} ${item.originalTitle ?? ''} ${item.genres.join(' ')} ${item.tags.join(' ')}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Groups local scanned files by show name into episode lists (for Local Files source scanner).
 */
export interface ScannedLocalFilesResult {
  moviesCount: number;
  seriesGrouped: Record<string, { title: string; episodesCount: number }>;
}

export function scanLocalDirectoriesPreview(
  movieDir: string,
  seriesDir: string
): ScannedLocalFilesResult {
  const hasMovies = movieDir.trim().length > 0;
  const hasSeries = seriesDir.trim().length > 0;
  return {
    moviesCount: hasMovies ? 14 : 0,
    seriesGrouped: hasSeries
      ? {
          'silent-harbor': { title: 'The Silent Harbor', episodesCount: 8 },
          'orbital-horizon-chronicles': {
            title: 'Orbital Horizon: Field Logs',
            episodesCount: 6,
          },
        }
      : {},
  };
}

/**
 * Calendar month matrix helper (Sunday-Saturday 7-column cells).
 */
export interface CalendarCell {
  dateKey: string; // YYYY-MM-DD
  day: number;
  inMonth: boolean;
}

export function buildCalendarGrid(year: number, monthIndexZeroBased: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndexZeroBased, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndexZeroBased + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndexZeroBased, 0).getDate();

  const cells: CalendarCell[] = [];
  const formatDate = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const prevDay = daysInPrevMonth - i;
    const prevDate = new Date(year, monthIndexZeroBased - 1, prevDay);
    cells.push({
      dateKey: formatDate(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
      day: prevDay,
      inMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({
      dateKey: formatDate(year, monthIndexZeroBased, d),
      day: d,
      inMonth: true,
    });
  }

  while (cells.length % 7 !== 0) {
    const offset = cells.length - (startWeekday + daysInMonth) + 1;
    const nextDate = new Date(year, monthIndexZeroBased + 1, offset);
    cells.push({
      dateKey: formatDate(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
      day: offset,
      inMonth: false,
    });
  }

  return cells;
}

export function filterEpisodes(
  episodes: Episode[],
  season: number | 'all',
  query: string
): Episode[] {
  const q = query.trim().toLowerCase();
  return episodes.filter((ep) => {
    if (season !== 'all' && ep.season !== season) {
      return false;
    }
    if (q) {
      return (
        ep.title.toLowerCase().includes(q) ||
        `s${String(ep.season).padStart(2, '0')}e${String(ep.number).padStart(2, '0')}`.includes(q)
      );
    }
    return true;
  });
}

export function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export type StreamSpecBrandId =
  | 'dolby-vision'
  | 'hdr10-plus'
  | 'hdr10'
  | 'sdr'
  | '4k-uhd'
  | 'bluray'
  | 'dolby-atmos'
  | 'dolby-audio'
  | 'dts-hd'
  | 'dts-sound'
  | 'lossless-pcm'
  | 'ten-bit';

export interface StreamSpecBadge {
  id: StreamSpecBrandId;
  category: 'video' | 'source' | 'audio';
  brand: string;
  qualifier?: string;
}

/**
 * Formats runtime minutes as concise cinema duration (e.g. 148 -> "2h 28m").
 */
export function formatRuntimeLabel(runtimeMinutes: number): string {
  const safe = Math.max(0, Math.round(runtimeMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

/**
 * Extracts compact text spec chips for the bottom-left synopsis OSD (e.g. ["4K", "HDR", "7.1"]).
 */
export function extractCompactStreamSpecs(
  stream: StreamSource,
  tags: string[] = []
): string[] {
  const chips: string[] = [];
  const streamText = `${stream.label} ${stream.resolution} ${stream.codec} ${stream.audioCodec}`.toLowerCase();
  const tagText = tags.join(' ').toLowerCase();

  if (stream.resolution.startsWith('4K') || /\b(4k|2160p)\b/.test(streamText)) {
    chips.push('4K');
  } else if (stream.resolution === '1080p') {
    chips.push('1080P');
  } else {
    chips.push(stream.resolution.toUpperCase());
  }

  const isHdr =
    stream.resolution === '4K HDR' ||
    /\bhdr\b/.test(streamText) ||
    (/dolby\s*vision|hdr10/.test(tagText) && stream.resolution.startsWith('4K'));
  chips.push(isHdr ? 'HDR' : 'SDR');

  const chMatch = /\b(\d+\.\d+)\b/.exec(`${stream.audioCodec} ${stream.label}`);
  if (chMatch) {
    chips.push(chMatch[1]);
  } else if (/atmos/.test(stream.audioCodec.toLowerCase())) {
    chips.push('7.1');
  } else if (/stereo|2\.0/.test(stream.audioCodec.toLowerCase())) {
    chips.push('2.0');
  } else {
    chips.push('5.1');
  }

  return chips;
}

/**
 * Extracts authentic cinema format brand badges (Dolby Vision, HDR10, SDR, Blu-ray,
 * DTS Sound, Dolby Atmos, 4K UHD) from the active stream and title tags.
 */
export function extractStreamSpecBadges(
  stream: StreamSource,
  tags: string[] = []
): StreamSpecBadge[] {
  const badges: StreamSpecBadge[] = [];
  const streamText = `${stream.label} ${stream.resolution} ${stream.codec} ${stream.audioCodec}`.toLowerCase();
  const tagText = tags.join(' ').toLowerCase();
  const combined = `${streamText} ${tagText}`;
  const is4K = stream.resolution.startsWith('4K') || /\b(4k|2160p)\b/.test(streamText);
  const isHdrStream = stream.resolution === '4K HDR' || /\bhdr\b/.test(streamText);

  const hasDolbyVision =
    /dolby\s*vision|dovi/.test(streamText) ||
    (/dolby\s*vision|dovi/.test(tagText) && (is4K || isHdrStream));

  if (hasDolbyVision) {
    badges.push({
      id: 'dolby-vision',
      category: 'video',
      brand: 'DOLBY',
      qualifier: 'VISION',
    });
  }

  const hasHdr10Plus =
    /hdr10\+/.test(combined) && (is4K || isHdrStream || /hdr10\+/.test(streamText));
  const hasHdr10 =
    !hasHdr10Plus &&
    (isHdrStream || (/hdr10/.test(tagText) && is4K) || /hdr10/.test(streamText));

  if (hasHdr10Plus) {
    badges.push({
      id: 'hdr10-plus',
      category: 'video',
      brand: 'HDR',
      qualifier: '10+',
    });
  } else if (hasHdr10) {
    badges.push({
      id: 'hdr10',
      category: 'video',
      brand: 'HDR',
      qualifier: '10',
    });
  } else if (!hasDolbyVision) {
    badges.push({
      id: 'sdr',
      category: 'video',
      brand: 'SDR',
    });
  }

  if (is4K) {
    badges.push({
      id: '4k-uhd',
      category: 'video',
      brand: '4K',
      qualifier: 'ULTRA HD',
    });
  }

  if (/blu-?ray|bdmv|remux/.test(streamText) || /blu-?ray|bdmv/.test(tagText)) {
    badges.push({
      id: 'bluray',
      category: 'source',
      brand: 'Blu-ray',
      qualifier: is4K ? 'ULTRA HD' : 'DISC',
    });
  }

  const audioLower = stream.audioCodec.toLowerCase();
  if (/atmos/.test(audioLower) || (/atmos/.test(tagText) && is4K)) {
    badges.push({
      id: 'dolby-atmos',
      category: 'audio',
      brand: 'DOLBY',
      qualifier: 'ATMOS',
    });
  } else if (/truehd|e-?ac-?3|eac3|ddp|dolby/.test(audioLower)) {
    badges.push({
      id: 'dolby-audio',
      category: 'audio',
      brand: 'DOLBY',
      qualifier: /truehd/.test(audioLower) ? 'TRUEHD' : 'DIGITAL+',
    });
  }

  if (/dts-?hd/.test(audioLower) || (/dts-?hd/.test(tagText) && !/dolby|atmos/.test(audioLower))) {
    badges.push({
      id: 'dts-hd',
      category: 'audio',
      brand: 'dts-HD',
      qualifier: 'MASTER AUDIO',
    });
  } else if (/\bdts\b/.test(audioLower) || (/\bdts\b/.test(tagText) && !/dolby|atmos/.test(audioLower))) {
    badges.push({
      id: 'dts-sound',
      category: 'audio',
      brand: 'dts',
      qualifier: 'SOUND',
    });
  }

  if (/flac|lpcm|pcm/.test(audioLower)) {
    badges.push({
      id: 'lossless-pcm',
      category: 'audio',
      brand: /flac/.test(audioLower) ? 'FLAC' : 'LPCM',
      qualifier: 'LOSSLESS',
    });
  }

  if (/main10|10-?bit/.test(stream.codec.toLowerCase())) {
    badges.push({
      id: 'ten-bit',
      category: 'video',
      brand: /av1/.test(stream.codec.toLowerCase()) ? 'AV1' : 'HEVC',
      qualifier: '10-BIT',
    });
  }

  return badges;
}

