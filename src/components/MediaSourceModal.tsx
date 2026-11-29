import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faCloud,
  faDownload,
  faFolderOpen,
  faHardDrive,
  faMagnet,
  faRotate,
  faServer,
  faTrash,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import type { MediaSourceKind } from '../types/media';
import {
  buildMediaSourceTransportUrl,
  scanLocalDirectoriesPreview,
} from '../utils/transportUrl';

const SOURCE_TYPES: { kind: MediaSourceKind; label: string; icon: typeof faServer }[] = [
  { kind: 'local', label: 'Local Files', icon: faFolderOpen },
  { kind: 'magnet', label: 'Magnet', icon: faMagnet },
  { kind: 'emby', label: 'Emby', icon: faServer },
  { kind: 'jellyfin', label: 'Jellyfin', icon: faServer },
  { kind: 'plex', label: 'Plex', icon: faHardDrive },
  { kind: 'webdav', label: 'WebDAV', icon: faCloud },
  { kind: 'openlist', label: 'OpenList', icon: faCloud },
];

export const MediaSourceModal: React.FC = () => {
  const {
    isSourceConfigOpen,
    editingSourceId,
    closeSourceConfigModal,
    sources,
    addOrUpdateMediaSource,
    removeMediaSource,
    toggleMediaSource,
    magnetEngineInstalled,
    installMagnetEngine,
    recheckMagnetEngine,
  } = useApp();

  const editingSource = useMemo(
    () => sources.find((s) => s.id === editingSourceId) ?? null,
    [sources, editingSourceId]
  );

  const [kind, setKind] = useState<MediaSourceKind>('emby');
  const [name, setName] = useState('');
  const [serverUrl, setServerUrl] = useState('https://media.local:8096');
  const [username, setUsername] = useState('desktop-client');
  const [token, setToken] = useState('');
  const [movieDir, setMovieDir] = useState('/Volumes/Cinema/Movies');
  const [seriesDir, setSeriesDir] = useState('/Volumes/Cinema/Series');
  const [recheckStatus, setRecheckStatus] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSourceConfigOpen) return;
    setValidationError(null);
    setRecheckStatus(null);
    if (editingSource) {
      setKind(editingSource.kind);
      setName(editingSource.name);
      setServerUrl(editingSource.config.serverUrl ?? '');
      setUsername(editingSource.config.username ?? '');
      setToken(editingSource.config.token ?? '');
      setMovieDir(editingSource.config.movieDir ?? '/Volumes/Cinema/Movies');
      setSeriesDir(editingSource.config.seriesDir ?? '/Volumes/Cinema/Series');
    } else {
      setKind('jellyfin');
      setName('Home Jellyfin Server');
      setServerUrl('https://jellyfin.local:8096');
      setUsername('viewer');
      setToken('');
      setMovieDir('/Volumes/Cinema/Movies');
      setSeriesDir('/Volumes/Cinema/Series');
    }
  }, [isSourceConfigOpen, editingSource]);

  const localScanPreview = useMemo(
    () => scanLocalDirectoriesPreview(movieDir, seriesDir),
    [movieDir, seriesDir]
  );

  const previewTransportUrl = useMemo(() => {
    const safeName = name.trim() || `${kind.toUpperCase()} Source`;
    return buildMediaSourceTransportUrl(kind, {
      name: safeName,
      kind,
      serverUrl: kind === 'local' ? undefined : serverUrl,
      username: kind === 'local' || kind === 'magnet' ? undefined : username,
      movieDir: kind === 'local' ? movieDir : undefined,
      seriesDir: kind === 'local' ? seriesDir : undefined,
      catalogs: kind === 'local' ? ['local-movies', 'local-series'] : ['4k-cinema', 'prestige-series'],
      downloadEngineInstalled: kind === 'magnet' ? magnetEngineInstalled : undefined,
    });
  }, [kind, name, serverUrl, username, movieDir, seriesDir, magnetEngineInstalled]);

  if (!isSourceConfigOpen) return null;

  const handleKindChange = (nextKind: MediaSourceKind) => {
    setKind(nextKind);
    setValidationError(null);
    if (!editingSource) {
      const defaults: Record<MediaSourceKind, { name: string; url: string }> = {
        local: { name: 'Local Media Folders', url: '' },
        magnet: { name: 'Magnet Peer Cache', url: 'dht://bootstrap.xnx.local' },
        emby: { name: 'Studio Emby', url: 'https://emby.local:8096' },
        jellyfin: { name: 'Home Jellyfin', url: 'https://jellyfin.local:8096' },
        plex: { name: 'Plex Media Hub', url: 'https://plex.local:32400' },
        webdav: { name: 'NAS WebDAV', url: 'https://nas.local/webdav' },
        openlist: { name: 'OpenList Drive', url: 'https://openlist.local/dav' },
      };
      setName(defaults[nextKind].name);
      setServerUrl(defaults[nextKind].url);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidationError('Please provide a source display name.');
      return;
    }
    if (kind === 'local' && !movieDir.trim() && !seriesDir.trim()) {
      setValidationError('Specify at least a movie directory or a series directory.');
      return;
    }
    if (kind !== 'local' && kind !== 'magnet' && !serverUrl.trim()) {
      setValidationError('Please enter a valid server endpoint URL.');
      return;
    }

    addOrUpdateMediaSource(
      kind,
      {
        name: name.trim(),
        kind,
        serverUrl: kind === 'local' ? undefined : serverUrl.trim(),
        username: username.trim() || undefined,
        token: token.trim() || undefined,
        movieDir: kind === 'local' ? movieDir.trim() : undefined,
        seriesDir: kind === 'local' ? seriesDir.trim() : undefined,
        catalogs:
          kind === 'local'
            ? ['local-movies', 'local-series']
            : ['4k-cinema', 'prestige-series'],
        downloadEngineInstalled: kind === 'magnet' ? magnetEngineInstalled : undefined,
        lastScanCount:
          kind === 'local'
            ? localScanPreview.moviesCount +
              Object.values(localScanPreview.seriesGrouped).reduce(
                (acc, s) => acc + s.episodesCount,
                0
              )
            : undefined,
      },
      editingSource?.id
    );
    closeSourceConfigModal();
  };

  const handleRecheck = async () => {
    const ok = await recheckMagnetEngine();
    setRecheckStatus(ok ? 'Engine verified and online' : 'Engine missing — click Install');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={closeSourceConfigModal}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Configure Media Sources"
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#181818] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              Media Source Configuration
            </h2>
            <p className="mt-0.5 text-xs text-[#B3B3B3]">
              Manage media libraries for Discover, Search, and cross-library Home playback.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close media source dialog"
            onClick={closeSourceConfigModal}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-sm text-[#B3B3B3] hover:text-[#FFFFFF]"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-12">
          {/* Left: Configured Sources List */}
          <div className="flex flex-col gap-3 md:col-span-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
              Configured Sources ({sources.length})
            </h3>
            <div className="flex flex-col gap-2">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#FFFFFF]">{src.name}</p>
                    <p className="truncate font-mono text-[11px] text-[#B3B3B3]">
                      {src.kind.toUpperCase()} · {src.enabled ? 'Enabled' : 'Paused'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleMediaSource(src.id)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                        src.enabled
                          ? 'bg-[#E50914]/20 text-[#E50914]'
                          : 'bg-white/5 text-[#B3B3B3]'
                      }`}
                    >
                      {src.enabled ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${src.name}`}
                      onClick={() => removeMediaSource(src.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-xs text-[#B3B3B3] hover:bg-red-500/15 hover:text-red-400"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Add / Edit Source Form */}
          <form onSubmit={handleSave} className="flex flex-col gap-4 md:col-span-7">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                Source Protocol
              </label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {SOURCE_TYPES.map((st) => (
                  <button
                    key={st.kind}
                    type="button"
                    onClick={() => handleKindChange(st.kind)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                      kind === st.kind
                        ? 'border-[#E50914] bg-[#E50914]/15 text-[#E50914]'
                        : 'border-white/10 bg-[#242424] text-[#B3B3B3] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <FontAwesomeIcon icon={st.icon} className="text-[11px]" />
                    <span className="truncate">{st.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="source-name-input" className="mb-1.5 block text-xs text-[#E5E5E5]">
                Display Name
              </label>
              <input
                id="source-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Home Jellyfin Server"
                className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
              />
            </div>

            {kind === 'local' ? (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#202020] p-4">
                <div>
                  <label htmlFor="local-movie-dir" className="mb-1 block text-xs text-[#E5E5E5]">
                    Movie Directory
                  </label>
                  <input
                    id="local-movie-dir"
                    type="text"
                    value={movieDir}
                    onChange={(e) => setMovieDir(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/10 bg-[#0F1117] px-3 font-mono text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="local-series-dir" className="mb-1 block text-xs text-[#E5E5E5]">
                    Series Directory (grouped by show into episode lists)
                  </label>
                  <input
                    id="local-series-dir"
                    type="text"
                    value={seriesDir}
                    onChange={(e) => setSeriesDir(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/10 bg-[#0F1117] px-3 font-mono text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
                  />
                </div>
                <div className="border-t border-white/[0.06] pt-2.5 text-xs text-[#B3B3B3]">
                  Scan preview: <span className="font-mono text-[#FFFFFF]">{localScanPreview.moviesCount}</span> movies ·{' '}
                  <span className="font-mono text-[#FFFFFF]">
                    {Object.keys(localScanPreview.seriesGrouped).length}
                  </span>{' '}
                  grouped series
                </div>
              </div>
            ) : kind === 'magnet' ? (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#202020] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#FFFFFF]">
                      Magnet Download Component
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#B3B3B3]">
                      {magnetEngineInstalled
                        ? 'Installed and ready for magnet peer resolution.'
                        : 'Download component required to stream magnet sources.'}
                    </p>
                  </div>
                  {!magnetEngineInstalled ? (
                    <button
                      type="button"
                      onClick={installMagnetEngine}
                      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#E50914] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#F40612]"
                    >
                      <FontAwesomeIcon icon={faDownload} />
                      <span>Install Engine</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <FontAwesomeIcon icon={faCheck} />
                      <span>Installed</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                  <span className="text-[11px] text-[#B3B3B3]">
                    {recheckStatus ?? 'Verify component health before mounting magnet streams'}
                  </span>
                  <button
                    type="button"
                    onClick={handleRecheck}
                    className="flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs text-[#FFFFFF] hover:border-white/30"
                  >
                    <FontAwesomeIcon icon={faRotate} />
                    <span>Recheck</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div>
                  <label htmlFor="source-url-input" className="mb-1 block text-xs text-[#E5E5E5]">
                    Server Endpoint URL
                  </label>
                  <input
                    id="source-url-input"
                    type="url"
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 font-mono text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="source-user-input" className="mb-1 block text-xs text-[#E5E5E5]">
                      Username
                    </label>
                    <input
                      id="source-user-input"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="source-token-input" className="mb-1 block text-xs text-[#E5E5E5]">
                      Access Token (Optional)
                    </label>
                    <input
                      id="source-token-input"
                      type="password"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="••••••••"
                      className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-xs text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Generated transportUrl Preview */}
            <div className="rounded-lg border border-white/[0.08] bg-[#141414] p-3">
              <p className="text-[11px] font-medium text-[#B3B3B3]">
                Generated Profile Addon Transport URL
              </p>
              <p className="mt-1 break-all font-mono text-[11px] text-[#E50914]">
                {previewTransportUrl}
              </p>
            </div>

            {validationError && (
              <p role="alert" className="text-xs text-red-400">
                {validationError}
              </p>
            )}

            <div className="mt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={closeSourceConfigModal}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-[#E5E5E5] hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
              >
                Save &amp; Refresh Libraries
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};
