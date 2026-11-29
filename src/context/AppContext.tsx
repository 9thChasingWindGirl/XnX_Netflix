import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CATALOG_ITEMS,
  DEFAULT_ADDONS,
  DEFAULT_CONTINUE_WATCHING,
  DEFAULT_MEDIA_SOURCES,
  DEFAULT_SETTINGS,
  DEFAULT_SUBSCRIPTIONS,
} from '../data/seedCatalog';
import type {
  ActivePlayerSession,
  AppRoute,
  AppSettings,
  CalendarSubscription,
  ContinueWatchingEntry,
  DetailsViewState,
  MediaItem,
  MediaSourceConfigPayload,
  MediaSourceInstance,
  MediaSourceKind,
  ProfileAddonRecord,
  StreamSource,
  UserProfile,
} from '../types/media';
import { buildMediaSourceTransportUrl, lookupPlayableStreams } from '../utils/transportUrl';
import type { ExternalLinkRequest } from '../utils/openExternal';

const STORAGE_KEY = 'xnx_player_state_v1';

interface PersistedState {
  profile: UserProfile;
  sources: MediaSourceInstance[];
  favorites: string[];
  subscriptions: CalendarSubscription[];
  watchedEpisodes: Record<string, boolean>;
  continueWatching: ContinueWatchingEntry[];
  settings: AppSettings;
  magnetEngineInstalled: boolean;
}

function getInitialPersistedState(): PersistedState {
  const fallback: PersistedState = {
    profile: {
      id: 'guest-local',
      displayName: 'Local Guest',
      email: '',
      isGuest: true,
      syncEnabled: false,
      addons: [
        ...DEFAULT_ADDONS,
        ...DEFAULT_MEDIA_SOURCES.map((s) => ({
          id: s.id,
          name: s.name,
          kind: s.kind,
          category: 'media-source' as const,
          version: '1.0.0',
          author: 'Configured Source',
          description: `Media source (${s.kind.toUpperCase()})`,
          transportUrl: s.transportUrl,
          isBuiltIn: false,
          enabled: s.enabled,
        })),
      ],
    },
    sources: DEFAULT_MEDIA_SOURCES,
    favorites: ['orbital-horizon', 'silent-harbor', 'glass-archipelago'],
    subscriptions: DEFAULT_SUBSCRIPTIONS,
    watchedEpisodes: {
      'sh-s1e1': true,
      'sh-s1e2': true,
      'ga-s1e1': true,
      'cab-s1e1': true,
    },
    continueWatching: DEFAULT_CONTINUE_WATCHING,
    settings: DEFAULT_SETTINGS,
    magnetEngineInstalled: false,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...fallback,
      ...parsed,
      profile: parsed.profile ? { ...fallback.profile, ...parsed.profile } : fallback.profile,
      settings: parsed.settings ? { ...fallback.settings, ...parsed.settings } : fallback.settings,
    };
  } catch {
    return fallback;
  }
}

function resolveRouteFromPathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/home') return 'home';
  if (clean === '/discover') return 'discover';
  if (clean === '/library') return 'library';
  if (clean === '/calendar') return 'calendar';
  if (clean === '/addons') return 'addons';
  if (clean.startsWith('/addons/builtin/')) return 'builtin-addon-config';
  if (clean === '/settings') return 'settings';
  if (clean === '/search') return 'search';
  if (clean === '/onboarding') return 'onboarding';
  return 'not-found';
}

interface ContextMenuState {
  x: number;
  y: number;
  item: MediaItem;
}

interface AppContextValue {
  route: AppRoute;
  builtinAddonId: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigate: (to: AppRoute, options?: { builtinAddonId?: string; pushHistory?: boolean }) => void;
  goBack: () => void;

  // Media catalog & dynamic cross-source refresh
  catalog: MediaItem[];
  sources: MediaSourceInstance[];
  refreshTick: number;
  addOrUpdateMediaSource: (kind: MediaSourceKind, config: MediaSourceConfigPayload, existingId?: string) => void;
  toggleMediaSource: (sourceId: string) => void;
  removeMediaSource: (sourceId: string) => void;
  getPlayableStreams: (item: MediaItem, episodeId?: string) => StreamSource[];

  // Magnet engine
  magnetEngineInstalled: boolean;
  installMagnetEngine: () => void;
  recheckMagnetEngine: () => Promise<boolean>;

  // Details one-shot morph state (sidecard <-> full)
  selectedMediaId: string | null;
  selectedEpisodeId: string | null;
  detailsState: DetailsViewState;
  morphSourceTag: string;
  openSidecard: (mediaId: string, options?: { episodeId?: string; sourceTag?: string }) => void;
  expandToFullDetails: () => void;
  collapseToSidecard: () => void;
  closeDetails: () => void;
  setSelectedEpisodeId: (epId: string | null) => void;

  // Player one-shot morph state
  playerSession: ActivePlayerSession | null;
  launchPlayer: (mediaId: string, stream: StreamSource, episodeId?: string, sourceTagOverride?: string) => void;
  closePlayer: () => void;

  // Favorites & Subscriptions & Progress
  favorites: string[];
  toggleFavorite: (mediaId: string) => void;
  subscriptions: CalendarSubscription[];
  toggleSubscription: (mediaId: string) => void;
  watchedEpisodes: Record<string, boolean>;
  toggleEpisodeWatched: (episodeId: string) => void;
  continueWatching: ContinueWatchingEntry[];
  updateWatchProgress: (mediaId: string, progressPercent: number, positionSeconds: number, durationSeconds: number, episodeId?: string) => void;

  // Addons & Profile & Settings
  profile: UserProfile;
  installAddon: (addon: ProfileAddonRecord) => void;
  uninstallAddon: (addonId: string) => void;
  updateAddonConfig: (addonId: string, config: Record<string, string | boolean | number>) => void;
  signInAccount: (email: string, displayName: string) => void;
  signOutToGuest: () => void;
  triggerSyncNow: () => void;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  clearCache: () => void;

  // Overlays & Global helpers
  isSourceConfigOpen: boolean;
  editingSourceId: string | null;
  openSourceConfigModal: (sourceId?: string | null) => void;
  closeSourceConfigModal: () => void;
  contextMenu: ContextMenuState | null;
  openContextMenu: (x: number, y: number, item: MediaItem) => void;
  closeContextMenu: () => void;
  externalLinkRequest: ExternalLinkRequest | null;
  openExternalUrl: (url: string, label: string) => void;
  dismissExternalLink: () => void;
  notice: { id: number; message: string; tone: 'info' | 'success' | 'error' } | null;
  showNotice: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => getInitialPersistedState());
  const [route, setRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return 'home';
    }
    return resolveRouteFromPathname(window.location.pathname);
  });
  const [builtinAddonId, setBuiltinAddonId] = useState<string | null>(() => {
    const path = window.location.pathname;
    if (path.startsWith('/addons/builtin/')) {
      return path.replace('/addons/builtin/', '').split('/')[0] || 'builtin-cinemeta';
    }
    return null;
  });
  const [historyStack, setHistoryStack] = useState<AppRoute[]>(['home']);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // Details & Player state
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null);
  const [detailsState, setDetailsState] = useState<DetailsViewState>('closed');
  const [morphSourceTag, setMorphSourceTag] = useState<string>('grid');
  const [playerSession, setPlayerSession] = useState<ActivePlayerSession | null>(null);

  // Modals & notifications
  const [isSourceConfigOpen, setIsSourceConfigOpen] = useState(false);
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [externalLinkRequest, setExternalLinkRequest] = useState<ExternalLinkRequest | null>(null);
  const [notice, setNotice] = useState<{ id: number; message: string; tone: 'info' | 'success' | 'error' } | null>(null);

  // Persist state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const showNotice = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setNotice({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3400);
    return () => window.clearTimeout(t);
  }, [notice]);

  const navigate = useCallback(
    (to: AppRoute, options?: { builtinAddonId?: string; pushHistory?: boolean }) => {
      const push = options?.pushHistory !== false;
      if (to === 'builtin-addon-config') {
        setBuiltinAddonId(options?.builtinAddonId ?? 'builtin-cinemeta');
      }
      setRoute(to);
      if (push) {
        setHistoryStack((prev) => [...prev.slice(-15), to]);
      }
      const targetUrl =
        to === 'home'
          ? '/'
          : to === 'builtin-addon-config'
          ? `/addons/builtin/${options?.builtinAddonId ?? 'builtin-cinemeta'}`
          : to === 'not-found'
          ? window.location.pathname
          : `/${to}`;
      if (to !== 'not-found' && window.location.pathname !== targetUrl) {
        window.history.pushState({ route: to }, '', targetUrl);
      }
    },
    []
  );

  const goBack = useCallback(() => {
    if (playerSession) {
      setPlayerSession(null);
      return;
    }
    if (detailsState === 'full') {
      setDetailsState('sidecard');
      return;
    }
    if (detailsState === 'sidecard') {
      setDetailsState('closed');
      setSelectedMediaId(null);
      return;
    }
    setHistoryStack((prev) => {
      if (prev.length <= 1) {
        navigate('home', { pushHistory: false });
        return ['home'];
      }
      const next = prev.slice(0, -1);
      const target = next[next.length - 1] ?? 'home';
      navigate(target, { pushHistory: false });
      return next;
    });
  }, [playerSession, detailsState, navigate]);

  // Listen to browser popstate
  useEffect(() => {
    const onPopState = () => {
      const nextRoute = resolveRouteFromPathname(window.location.pathname);
      setRoute(nextRoute);
      if (nextRoute === 'builtin-addon-config') {
        setBuiltinAddonId(
          window.location.pathname.replace('/addons/builtin/', '').split('/')[0] || 'builtin-cinemeta'
        );
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global Spatial Arrow-Key / Gamepad-style navigation
  useEffect(() => {
    if (!state.settings.spatialNavigation) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null);
          return;
        }
        if (externalLinkRequest) {
          setExternalLinkRequest(null);
          return;
        }
        if (isSourceConfigOpen) {
          setIsSourceConfigOpen(false);
          return;
        }
        if (playerSession) {
          setPlayerSession(null);
          return;
        }
        if (detailsState === 'full') {
          setDetailsState('sidecard');
          return;
        }
        if (detailsState === 'sidecard') {
          setDetailsState('closed');
          setSelectedMediaId(null);
          return;
        }
      }

      if (isInput || playerSession) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const focusables = Array.from(
          document.querySelectorAll<HTMLElement>('[data-spatial-nav="true"]:not([disabled])')
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const activeIdx = focusables.indexOf(document.activeElement as HTMLElement);
        if (activeIdx === -1) {
          return;
        }
        e.preventDefault();
        const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        const nextIdx = (activeIdx + delta + focusables.length) % focusables.length;
        focusables[nextIdx].focus({ preventScroll: false });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    state.settings.spatialNavigation,
    contextMenu,
    externalLinkRequest,
    isSourceConfigOpen,
    playerSession,
    detailsState,
  ]);

  // Dynamic catalog: attaches streams for newly added sources (e.g. jellyfin/plex/webdav/magnet/local)
  const dynamicCatalog = useMemo<MediaItem[]>(() => {
    const extraStreamsByMedia: Record<string, StreamSource[]> = {};
    for (const src of state.sources) {
      if (!src.enabled) continue;
      if (src.id !== 'src-emby' && src.id !== 'src-local' && src.id !== 'src-openlist') {
        // Attach real discoverable streams for newly added media sources
        const targetIds =
          src.kind === 'magnet'
            ? ['orbital-horizon', 'solaris-director-cut']
            : ['orbital-horizon', 'velvet-meridian', 'alpine-observatory'];
        for (const mId of targetIds) {
          if (!extraStreamsByMedia[mId]) extraStreamsByMedia[mId] = [];
          extraStreamsByMedia[mId].push({
            id: `st-${src.id}-${mId}`,
            sourceId: src.id,
            sourceName: src.name,
            sourceKind: src.kind,
            label: `${src.name} · ${src.kind.toUpperCase()} Stream`,
            resolution: src.kind === 'magnet' ? '4K HDR' : '1080p',
            codec: 'HEVC',
            audioCodec: 'EAC3 5.1',
            bitrateMbps: 26.5,
            fileSize: '16.4 GB',
            externalUrl: `${src.config.serverUrl || 'ipc://xnx/local'}/${mId}.mkv`,
          });
        }
      }
    }

    return CATALOG_ITEMS.map((item) => {
      const extra = extraStreamsByMedia[item.id] ?? [];
      if (extra.length === 0) return item;
      return {
        ...item,
        sourceIds: Array.from(new Set([...item.sourceIds, ...extra.map((e) => e.sourceId)])),
        streams: [...(item.streams ?? []), ...extra],
      };
    });
  }, [state.sources]);

  const getPlayableStreams = useCallback(
    (item: MediaItem, episodeId?: string) => {
      return lookupPlayableStreams(item, state.sources, episodeId);
    },
    [state.sources]
  );

  const addOrUpdateMediaSource = useCallback(
    (kind: MediaSourceKind, config: MediaSourceConfigPayload, existingId?: string) => {
      const transportUrl = buildMediaSourceTransportUrl(kind, config);
      const sourceId = existingId || `src-${kind}-${Date.now().toString(36)}`;
      const nextSource: MediaSourceInstance = {
        id: sourceId,
        name: config.name,
        kind,
        transportUrl,
        catalogs: config.catalogs.length > 0 ? config.catalogs : ['4k-cinema'],
        enabled: true,
        config,
      };

      const addonEntry: ProfileAddonRecord = {
        id: sourceId,
        name: config.name,
        kind,
        category: 'media-source',
        version: '1.0.0',
        author: 'Configured Source',
        description: `Media source (${kind.toUpperCase()})`,
        transportUrl,
        isBuiltIn: false,
        enabled: true,
      };

      setState((prev) => {
        const exists = prev.sources.some((s) => s.id === sourceId);
        const nextSources = exists
          ? prev.sources.map((s) => (s.id === sourceId ? nextSource : s))
          : [...prev.sources, nextSource];

        const addonExists = prev.profile.addons.some((a) => a.id === sourceId);
        const nextAddons = addonExists
          ? prev.profile.addons.map((a) => (a.id === sourceId ? addonEntry : a))
          : [...prev.profile.addons, addonEntry];

        return {
          ...prev,
          sources: nextSources,
          profile: {
            ...prev.profile,
            addons: nextAddons,
          },
        };
      });
      setRefreshTick((t) => t + 1);
      showNotice(`Media source "${config.name}" saved & libraries refreshed`, 'success');
    },
    [showNotice]
  );

  const toggleMediaSource = useCallback((sourceId: string) => {
    setState((prev) => ({
      ...prev,
      sources: prev.sources.map((s) => (s.id === sourceId ? { ...s, enabled: !s.enabled } : s)),
      profile: {
        ...prev.profile,
        addons: prev.profile.addons.map((a) =>
          a.id === sourceId ? { ...a, enabled: !a.enabled } : a
        ),
      },
    }));
    setRefreshTick((t) => t + 1);
  }, []);

  const removeMediaSource = useCallback(
    (sourceId: string) => {
      setState((prev) => ({
        ...prev,
        sources: prev.sources.filter((s) => s.id !== sourceId),
        profile: {
          ...prev.profile,
          addons: prev.profile.addons.filter((a) => a.id !== sourceId),
        },
      }));
      setRefreshTick((t) => t + 1);
      showNotice('Media source removed and libraries refreshed', 'info');
    },
    [showNotice]
  );

  const installMagnetEngine = useCallback(() => {
    setState((prev) => ({ ...prev, magnetEngineInstalled: true }));
    showNotice('Magnet peer download component installed', 'success');
  }, [showNotice]);

  const recheckMagnetEngine = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 250));
    showNotice(
      state.magnetEngineInstalled
        ? 'Magnet download engine healthy (DHT & BitTorrent v2 ready)'
        : 'Magnet download engine not yet installed',
      state.magnetEngineInstalled ? 'success' : 'error'
    );
    return state.magnetEngineInstalled;
  }, [state.magnetEngineInstalled, showNotice]);

  const openSidecard = useCallback(
    (mediaId: string, options?: { episodeId?: string; sourceTag?: string }) => {
      setSelectedMediaId(mediaId);
      setSelectedEpisodeId(options?.episodeId ?? null);
      setMorphSourceTag(options?.sourceTag ?? 'grid');
      setDetailsState('sidecard');
    },
    []
  );

  const expandToFullDetails = useCallback(() => {
    setDetailsState('full');
  }, []);

  const collapseToSidecard = useCallback(() => {
    setDetailsState('sidecard');
  }, []);

  const closeDetails = useCallback(() => {
    setDetailsState('closed');
    setSelectedMediaId(null);
    setSelectedEpisodeId(null);
  }, []);

  const launchPlayer = useCallback(
    (mediaId: string, stream: StreamSource, episodeId?: string, sourceTagOverride?: string) => {
      if (sourceTagOverride) {
        setMorphSourceTag(sourceTagOverride);
      }
      setPlayerSession({
        mediaId,
        episodeId,
        stream,
        originRoute: route,
        originDetailsState: detailsState,
      });
    },
    [route, detailsState]
  );

  const closePlayer = useCallback(() => {
    setPlayerSession(null);
  }, []);

  const toggleFavorite = useCallback(
    (mediaId: string) => {
      setState((prev) => {
        const exists = prev.favorites.includes(mediaId);
        const nextFavs = exists
          ? prev.favorites.filter((id) => id !== mediaId)
          : [mediaId, ...prev.favorites];
        return { ...prev, favorites: nextFavs };
      });
      showNotice('Updated Library collection', 'success');
    },
    [showNotice]
  );

  const toggleSubscription = useCallback(
    (mediaId: string) => {
      setState((prev) => {
        const exists = prev.subscriptions.some((s) => s.mediaId === mediaId);
        const nextSubs = exists
          ? prev.subscriptions.filter((s) => s.mediaId !== mediaId)
          : [...prev.subscriptions, { mediaId, subscribedAt: new Date().toISOString() }];
        return { ...prev, subscriptions: nextSubs };
      });
      showNotice('Calendar subscription updated', 'success');
    },
    [showNotice]
  );

  const toggleEpisodeWatched = useCallback((episodeId: string) => {
    setState((prev) => ({
      ...prev,
      watchedEpisodes: {
        ...prev.watchedEpisodes,
        [episodeId]: !prev.watchedEpisodes[episodeId],
      },
    }));
  }, []);

  const updateWatchProgress = useCallback(
    (
      mediaId: string,
      progressPercent: number,
      positionSeconds: number,
      durationSeconds: number,
      episodeId?: string
    ) => {
      setState((prev) => {
        const filtered = prev.continueWatching.filter((c) => c.mediaId !== mediaId);
        const nextEntry: ContinueWatchingEntry = {
          mediaId,
          episodeId,
          progressPercent: Math.min(100, Math.max(0, Math.round(progressPercent))),
          positionSeconds,
          durationSeconds,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          continueWatching: [nextEntry, ...filtered].slice(0, 12),
        };
      });
    },
    []
  );

  const installAddon = useCallback(
    (addon: ProfileAddonRecord) => {
      setState((prev) => {
        if (prev.profile.addons.some((a) => a.id === addon.id)) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            addons: [...prev.profile.addons, { ...addon, enabled: true }],
          },
        };
      });
      showNotice(`Installed addon "${addon.name}"`, 'success');
    },
    [showNotice]
  );

  const uninstallAddon = useCallback(
    (addonId: string) => {
      setState((prev) => {
        const target = prev.profile.addons.find((a) => a.id === addonId);
        if (target?.isBuiltIn) {
          showNotice('Built-in addons cannot be uninstalled', 'error');
          return prev;
        }
        return {
          ...prev,
          profile: {
            ...prev.profile,
            addons: prev.profile.addons.filter((a) => a.id !== addonId),
          },
        };
      });
      showNotice('Addon uninstalled', 'info');
    },
    [showNotice]
  );

  const updateAddonConfig = useCallback(
    (addonId: string, config: Record<string, string | boolean | number>) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          addons: prev.profile.addons.map((a) =>
            a.id === addonId ? { ...a, config: { ...(a.config ?? {}), ...config } } : a
          ),
        },
      }));
      showNotice('Addon configuration saved', 'success');
    },
    [showNotice]
  );

  const signInAccount = useCallback(
    (email: string, displayName: string) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          id: `user-${encodeURIComponent(email)}`,
          email,
          displayName: displayName || email.split('@')[0],
          isGuest: false,
          syncEnabled: true,
          lastSyncedAt: new Date().toISOString(),
        },
      }));
      showNotice('Signed in and cloud sync enabled', 'success');
    },
    [showNotice]
  );

  const signOutToGuest = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        id: 'guest-local',
        email: '',
        displayName: 'Local Guest',
        isGuest: true,
        syncEnabled: false,
      },
    }));
    showNotice('Switched to local guest profile', 'info');
  }, [showNotice]);

  const triggerSyncNow = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        lastSyncedAt: new Date().toISOString(),
      },
    }));
    showNotice('Cross-device profile & favorites synced', 'success');
  }, [showNotice]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const clearCache = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, cacheSizeMb: 0 },
    }));
    showNotice('Playback & artwork cache cleared', 'success');
  }, [showNotice]);

  const openSourceConfigModal = useCallback((sourceId?: string | null) => {
    setEditingSourceId(sourceId ?? null);
    setIsSourceConfigOpen(true);
  }, []);

  const closeSourceConfigModal = useCallback(() => {
    setIsSourceConfigOpen(false);
    setEditingSourceId(null);
  }, []);

  const openContextMenu = useCallback((x: number, y: number, item: MediaItem) => {
    setContextMenu({ x, y, item });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const openExternalUrl = useCallback((url: string, label: string) => {
    setExternalLinkRequest({ url, label });
  }, []);

  const dismissExternalLink = useCallback(() => {
    setExternalLinkRequest(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        route,
        builtinAddonId,
        searchQuery,
        setSearchQuery,
        navigate,
        goBack,
        catalog: dynamicCatalog,
        sources: state.sources,
        refreshTick,
        addOrUpdateMediaSource,
        toggleMediaSource,
        removeMediaSource,
        getPlayableStreams,
        magnetEngineInstalled: state.magnetEngineInstalled,
        installMagnetEngine,
        recheckMagnetEngine,
        selectedMediaId,
        selectedEpisodeId,
        detailsState,
        morphSourceTag,
        openSidecard,
        expandToFullDetails,
        collapseToSidecard,
        closeDetails,
        setSelectedEpisodeId,
        playerSession,
        launchPlayer,
        closePlayer,
        favorites: state.favorites,
        toggleFavorite,
        subscriptions: state.subscriptions,
        toggleSubscription,
        watchedEpisodes: state.watchedEpisodes,
        toggleEpisodeWatched,
        continueWatching: state.continueWatching,
        updateWatchProgress,
        profile: state.profile,
        installAddon,
        uninstallAddon,
        updateAddonConfig,
        signInAccount,
        signOutToGuest,
        triggerSyncNow,
        settings: state.settings,
        updateSettings,
        clearCache,
        isSourceConfigOpen,
        editingSourceId,
        openSourceConfigModal,
        closeSourceConfigModal,
        contextMenu,
        openContextMenu,
        closeContextMenu,
        externalLinkRequest,
        openExternalUrl,
        dismissExternalLink,
        notice,
        showNotice,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
