export type MediaType = 'movie' | 'series';

export type MediaSourceKind =
  | 'local'
  | 'magnet'
  | 'emby'
  | 'jellyfin'
  | 'plex'
  | 'webdav'
  | 'openlist';

export type ReleaseLifecycle = 'released' | 'ongoing' | 'upcoming';

export interface StreamSource {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceKind: MediaSourceKind;
  label: string;
  resolution: '4K HDR' | '4K SDR' | '1080p' | '720p';
  codec: string;
  audioCodec: string;
  bitrateMbps: number;
  fileSize: string;
  externalUrl: string;
  episodeId?: string;
}

export interface Episode {
  id: string;
  season: number;
  number: number;
  title: string;
  releaseDate: string;
  durationMinutes: number;
  synopsis: string;
  thumbnail?: string | null;
  progressPercent?: number;
}

export interface CastMember {
  name: string;
  role: string;
}

export interface MediaItem {
  id: string;
  title: string;
  originalTitle?: string;
  type: MediaType;
  year: number;
  releaseDate: string;
  lifecycle: ReleaseLifecycle;
  runtimeMinutes: number;
  rating: string;
  genres: string[];
  synopsis: string;
  posterUrl?: string;
  backdropUrl?: string;
  accentColor: string;
  catalogIds: string[];
  sourceIds: string[];
  cast: CastMember[];
  tags: string[];
  episodes?: Episode[];
  streams?: StreamSource[];
  nextAirDate?: string;
  upcomingEpisodeLabel?: string;
}

export interface MediaSourceConfigPayload {
  name: string;
  kind: MediaSourceKind;
  serverUrl?: string;
  username?: string;
  token?: string;
  movieDir?: string;
  seriesDir?: string;
  catalogs: string[];
  downloadEngineInstalled?: boolean;
  lastScanCount?: number;
}

export interface ProfileAddonRecord {
  id: string;
  name: string;
  kind: MediaSourceKind | 'subtitle' | 'metadata' | 'integration' | 'transcoder';
  category: 'media-source' | 'subtitles' | 'metadata' | 'utilities';
  version: string;
  author: string;
  description: string;
  transportUrl: string;
  isBuiltIn: boolean;
  hasAssociatedConfigPage?: boolean;
  enabled: boolean;
  config?: Record<string, string | boolean | number>;
}

export interface MediaSourceInstance {
  id: string;
  name: string;
  kind: MediaSourceKind;
  transportUrl: string;
  catalogs: string[];
  enabled: boolean;
  config: MediaSourceConfigPayload;
}

export interface ContinueWatchingEntry {
  mediaId: string;
  episodeId?: string;
  progressPercent: number;
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: string;
}

export interface CalendarSubscription {
  mediaId: string;
  subscribedAt: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  isGuest: boolean;
  syncEnabled: boolean;
  lastSyncedAt?: string;
  addons: ProfileAddonRecord[];
}

export interface AppSettings {
  theme: 'obsidian' | 'graphite';
  language: 'en' | 'zh-CN';
  posterDensity: 'comfortable' | 'compact';
  spatialNavigation: boolean;
  autoplayNextEpisode: boolean;
  skipIntroAutomatically: boolean;
  defaultSubtitleLang: 'English' | '简体中文' | 'Off';
  defaultAudioLang: 'Original' | 'English' | 'Japanese';
  traktConnected: boolean;
  externalPlayerScheme: 'xnx://' | 'iina://' | 'vlc://' | 'potplayer://';
  hardwareDecoding: 'auto-hw' | 'vulkan' | 'd3d11va' | 'software';
  hdrToneMapping: 'hable' | 'bt2390' | 'passthrough';
  cacheSizeMb: number;
}

export type PrimaryRoute =
  | 'home'
  | 'discover'
  | 'library'
  | 'calendar'
  | 'addons'
  | 'settings';

export type AppRoute =
  | PrimaryRoute
  | 'search'
  | 'onboarding'
  | 'builtin-addon-config'
  | 'not-found';

export type DetailsViewState = 'closed' | 'sidecard' | 'full';

export interface ActivePlayerSession {
  mediaId: string;
  episodeId?: string;
  stream: StreamSource;
  originRoute: AppRoute;
  originDetailsState: DetailsViewState;
}
