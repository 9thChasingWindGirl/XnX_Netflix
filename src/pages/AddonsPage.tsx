import React, { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faClosedCaptioning,
  faCube,
  faDatabase,
  faDownload,
  faGear,
  faMicrochip,
  faPlus,
  faPuzzlePiece,
  faServer,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import { COMMUNITY_ADDON_CATALOG } from '../data/seedCatalog';
import type { ProfileAddonRecord } from '../types/media';
import { AddonDetailModal } from '../components/AddonDetailModal';

export const AddonsPage: React.FC = () => {
  const {
    profile,
    installAddon,
    uninstallAddon,
    updateAddonConfig,
    navigate,
    openSourceConfigModal,
    showNotice,
  } = useApp();

  const [selectedAddon, setSelectedAddon] = useState<{
    addon: ProfileAddonRecord;
    installed: boolean;
  } | null>(null);
  const [manifestInput, setManifestInput] = useState('');

  // Exclude media sources here: Addons are not media sources
  const builtInAddons = useMemo(
    () => profile.addons.filter((a) => a.isBuiltIn && a.category !== 'media-source'),
    [profile.addons]
  );

  const thirdPartyInstalled = useMemo(
    () => profile.addons.filter((a) => !a.isBuiltIn && a.category !== 'media-source'),
    [profile.addons]
  );

  const availableCommunity = useMemo(
    () =>
      COMMUNITY_ADDON_CATALOG.filter(
        (c) => !profile.addons.some((installed) => installed.id === c.id)
      ),
    [profile.addons]
  );

  const getAddonGlyph = (addon: ProfileAddonRecord) => {
    if (addon.category === 'subtitles') return faClosedCaptioning;
    if (addon.category === 'metadata') return faDatabase;
    if (addon.kind === 'transcoder') return faMicrochip;
    return faPuzzlePiece;
  };

  const handleInstallManifest = (e: React.FormEvent) => {
    e.preventDefault();
    const url = manifestInput.trim();
    if (!url || !url.startsWith('http')) {
      showNotice('Enter a valid https:// addon manifest.json URL', 'error');
      return;
    }
    const id = `addon-custom-${Date.now().toString(36)}`;
    installAddon({
      id,
      name: `Custom Addon (${new URL(url).hostname})`,
      kind: 'integration',
      category: 'utilities',
      version: '1.0.0',
      author: 'External Manifest',
      description: `Installed via manifest URL: ${url}`,
      transportUrl: url,
      isBuiltIn: false,
      enabled: true,
      config: { enabled: true },
    });
    setManifestInput('');
  };

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-6 pb-16 pt-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">Addons</h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Manage subtitle providers, metadata enrichers, and utility modules. Media sources remain configured directly on Discover.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            navigate('discover');
            openSourceConfigModal();
          }}
          className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#202020] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:border-[#E50914]"
        >
          <FontAwesomeIcon icon={faServer} className="text-[#E50914]" />
          <span>Media Sources (Discover)</span>
        </button>
      </div>

      {/* Install Third-Party Addon via Manifest URL */}
      <form
        onSubmit={handleInstallManifest}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#181818] p-4"
      >
        <div className="flex items-center gap-2.5 text-xs font-medium text-[#E5E5E5]">
          <FontAwesomeIcon icon={faCube} className="text-[#E50914]" />
          <span>Install Third-Party Addon Manifest</span>
        </div>
        <div className="flex flex-1 items-center gap-2 sm:max-w-lg">
          <input
            type="url"
            aria-label="Third-party addon manifest URL"
            placeholder="https://addons.example.org/manifest.json"
            value={manifestInput}
            onChange={(e) => setManifestInput(e.target.value)}
            className="h-9 flex-1 rounded-lg border border-white/10 bg-[#242424] px-3 font-mono text-xs text-[#FFFFFF] placeholder-[#808080] focus:border-[#E50914] focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#E50914] px-3.5 text-xs font-semibold text-white hover:bg-[#F40612]"
          >
            <FontAwesomeIcon icon={faPlus} />
            <span>Install</span>
          </button>
        </div>
      </form>

      {/* Third-Party & Official Installed Addons */}
      <section aria-label="Installed Third-Party Addons">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
            Installed Addons ({thirdPartyInstalled.length})
          </h2>
          <span className="text-xs text-[#B3B3B3]">
            Configurable &amp; uninstallable here
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {thirdPartyInstalled.map((addon) => (
            <button
              key={addon.id}
              type="button"
              data-spatial-nav="true"
              onClick={() => setSelectedAddon({ addon, installed: true })}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#181818] p-5 text-left transition-colors hover:border-[#E50914]/50"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#242424] text-base text-[#E50914]">
                  <FontAwesomeIcon icon={getAddonGlyph(addon)} />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-bold text-[#FFFFFF]">
                    {addon.name}
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-[#B3B3B3]">
                    v{addon.version} · {addon.author}
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#E5E5E5]">
                {addon.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-[#B3B3B3]">
                <span className="capitalize">{addon.category}</span>
                <span className="inline-flex items-center gap-1 text-[#E50914]">
                  <FontAwesomeIcon icon={faGear} />
                  <span>Configure / Uninstall</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Available Official / Community Catalog */}
      {availableCommunity.length > 0 && (
        <section aria-label="Available Official and Third-Party Addons">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              Available Official &amp; Community Addons
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {availableCommunity.map((addon) => (
              <button
                key={addon.id}
                type="button"
                onClick={() => setSelectedAddon({ addon, installed: false })}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#181818] p-5 text-left transition-colors hover:border-[#E50914]/50"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#242424] text-base text-[#E5E5E5]">
                    <FontAwesomeIcon icon={getAddonGlyph(addon)} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-[#FFFFFF]">
                      {addon.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#B3B3B3]">
                      v{addon.version} · {addon.author}
                    </p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#E5E5E5]">
                  {addon.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-[#E50914]">
                  <span className="text-[#B3B3B3] capitalize">{addon.category}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <FontAwesomeIcon icon={faDownload} />
                    <span>Install</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Built-in Modules (Cannot be uninstalled here; dedicated associated page if configurable) */}
      <section aria-label="Built-in Core Modules">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
            Built-in Core Addons
          </h2>
          <span className="text-xs text-[#B3B3B3]">
            Protected system modules (non-removable)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {builtInAddons.map((addon) => (
            <div
              key={addon.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#181818] p-5"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#242424] text-base text-[#B3B3B3]">
                    <FontAwesomeIcon icon={getAddonGlyph(addon)} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-[#FFFFFF]">
                      {addon.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#B3B3B3]">
                      v{addon.version} · Built-in
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#B3B3B3]">
                  {addon.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#808080]">
                  <FontAwesomeIcon icon={faShieldHalved} />
                  <span>Locked</span>
                </span>
                {addon.hasAssociatedConfigPage ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate('builtin-addon-config', { builtinAddonId: addon.id })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E50914] hover:underline"
                  >
                    <FontAwesomeIcon icon={faGear} />
                    <span>Associated Config Page</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#808080]">Auto-configured</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <AddonDetailModal
        addon={selectedAddon?.addon ?? null}
        isInstalled={selectedAddon?.installed ?? false}
        onClose={() => setSelectedAddon(null)}
        onInstall={installAddon}
        onUninstall={uninstallAddon}
        onSaveConfig={updateAddonConfig}
        onOpenBuiltinPage={(id) =>
          navigate('builtin-addon-config', { builtinAddonId: id })
        }
      />
    </div>
  );
};
