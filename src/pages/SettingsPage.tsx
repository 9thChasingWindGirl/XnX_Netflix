import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleQuestion,
  faCloudArrowUp,
  faDesktop,
  faDownload,
  faRightFromBracket,
  faRightToBracket,
  faSliders,
  faTrash,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { faQq } from '@fortawesome/free-brands-svg-icons';
import { useApp } from '../context/AppContext';

type SettingsSection = 'preferences' | 'device' | 'account' | 'help';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    clearCache,
    profile,
    sources,
    signOutToGuest,
    triggerSyncNow,
    navigate,
    openExternalUrl,
    showNotice,
  } = useApp();

  const [section, setSection] = useState<SettingsSection>('preferences');

  const handleExportSources = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      product: 'XnX Player',
      sources: sources.map((s) => ({
        id: s.id,
        name: s.name,
        kind: s.kind,
        transportUrl: s.transportUrl,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xnx-media-sources.json';
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Exported media source bundle (JSON)', 'success');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 pb-16 pt-8">
      <div className="border-b border-white/[0.07] pb-5">
        <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">Settings</h1>
        <p className="mt-1 text-xs text-[#B3B3B3]">
          Preferences, hardware playback output, account synchronization, and desktop diagnostics.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Category Navigation */}
        <aside className="flex flex-col gap-1.5 lg:col-span-3">
          {(
            [
              { id: 'preferences', label: 'Preferences', icon: faSliders },
              { id: 'device', label: 'Device', icon: faDesktop },
              { id: 'account', label: 'Account', icon: faUser },
              { id: 'help', label: 'Help', icon: faCircleQuestion },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              data-spatial-nav="true"
              onClick={() => setSection(item.id)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                section === item.id
                  ? 'bg-[#E50914] text-white'
                  : 'text-[#E5E5E5] hover:bg-white/[0.05]'
              }`}
            >
              <FontAwesomeIcon icon={item.icon} className="w-4" />
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        {/* Right Detail Panel */}
        <div className="lg:col-span-9">
          {section === 'preferences' && (
            <div className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-[#181818] p-6">
              <h2 className="font-display text-lg font-bold text-[#FFFFFF]">Preferences</h2>

              {/* Interface */}
              <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Interface
                </h3>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">Poster Grid Density</p>
                    <p className="text-xs text-[#B3B3B3]">Controls card spacing on Discover and Library.</p>
                  </div>
                  <select
                    aria-label="Poster Grid Density"
                    value={settings.posterDensity}
                    onChange={(e) =>
                      updateSettings({
                        posterDensity: e.target.value as 'comfortable' | 'compact',
                      })
                    }
                    className="h-9 rounded-lg border border-white/10 bg-[#242424] px-3 text-xs text-[#FFFFFF]"
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">
                      Arrow-Key / Gamepad Spatial Navigation
                    </p>
                    <p className="text-xs text-[#B3B3B3]">
                      Navigate poster cards and controls with keyboard directional keys.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ spatialNavigation: !settings.spatialNavigation })
                    }
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      settings.spatialNavigation
                        ? 'bg-[#E50914] text-white'
                        : 'border border-white/10 bg-[#242424] text-[#B3B3B3]'
                    }`}
                  >
                    {settings.spatialNavigation ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>

              {/* Player */}
              <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Player
                </h3>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">Autoplay Next Episode</p>
                    <p className="text-xs text-[#B3B3B3]">
                      Automatically queue the next episode at end of playback.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ autoplayNextEpisode: !settings.autoplayNextEpisode })
                    }
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      settings.autoplayNextEpisode
                        ? 'bg-[#E50914] text-white'
                        : 'border border-white/10 bg-[#242424] text-[#B3B3B3]'
                    }`}
                  >
                    {settings.autoplayNextEpisode ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">Default Subtitle Language</p>
                  </div>
                  <select
                    aria-label="Default Subtitle Language"
                    value={settings.defaultSubtitleLang}
                    onChange={(e) =>
                      updateSettings({
                        defaultSubtitleLang: e.target.value as 'English' | '简体中文' | 'Off',
                      })
                    }
                    className="h-9 rounded-lg border border-white/10 bg-[#242424] px-3 text-xs text-[#FFFFFF]"
                  >
                    <option value="English">English</option>
                    <option value="简体中文">简体中文</option>
                    <option value="Off">Off</option>
                  </select>
                </div>
              </div>

              {/* Third-party Integrations */}
              <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Third-Party Integrations
                </h3>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">External Desktop Player</p>
                    <p className="text-xs text-[#B3B3B3]">
                      URI scheme generated when launching streams externally.
                    </p>
                  </div>
                  <select
                    aria-label="External Desktop Player Scheme"
                    value={settings.externalPlayerScheme}
                    onChange={(e) =>
                      updateSettings({
                        externalPlayerScheme: e.target.value as
                          | 'xnx://'
                          | 'iina://'
                          | 'vlc://'
                          | 'potplayer://',
                      })
                    }
                    className="h-9 rounded-lg border border-white/10 bg-[#242424] px-3 font-mono text-xs text-[#FFFFFF]"
                  >
                    <option value="xnx://">xnx://</option>
                    <option value="iina://">iina://</option>
                    <option value="vlc://">vlc://</option>
                    <option value="potplayer://">potplayer://</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {section === 'device' && (
            <div className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-[#181818] p-6">
              <h2 className="font-display text-lg font-bold text-[#FFFFFF]">Device &amp; Output</h2>

              <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">Hardware Video Decoding</p>
                    <p className="text-xs text-[#B3B3B3]">Decoder backend for 4K HEVC / AV1 streams.</p>
                  </div>
                  <select
                    aria-label="Hardware Video Decoding"
                    value={settings.hardwareDecoding}
                    onChange={(e) =>
                      updateSettings({
                        hardwareDecoding: e.target.value as
                          | 'auto-hw'
                          | 'vulkan'
                          | 'd3d11va'
                          | 'software',
                      })
                    }
                    className="h-9 rounded-lg border border-white/10 bg-[#242424] px-3 font-mono text-xs text-[#FFFFFF]"
                  >
                    <option value="auto-hw">Auto (Hardware)</option>
                    <option value="vulkan">Vulkan Video</option>
                    <option value="d3d11va">D3D11VA</option>
                    <option value="software">Software (CPU)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">HDR Tone Mapping</p>
                    <p className="text-xs text-[#B3B3B3]">Dynamic curve for SDR desktop displays.</p>
                  </div>
                  <select
                    aria-label="HDR Tone Mapping"
                    value={settings.hdrToneMapping}
                    onChange={(e) =>
                      updateSettings({
                        hdrToneMapping: e.target.value as 'hable' | 'bt2390' | 'passthrough',
                      })
                    }
                    className="h-9 rounded-lg border border-white/10 bg-[#242424] px-3 font-mono text-xs text-[#FFFFFF]"
                  >
                    <option value="bt2390">ITU-R BT.2390</option>
                    <option value="hable">Hable Filmic</option>
                    <option value="passthrough">HDR Passthrough</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Cache &amp; Data-Source Export
                </h3>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">Local Artwork &amp; Buffer Cache</p>
                    <p className="font-mono text-xs text-[#B3B3B3]">
                      {settings.cacheSizeMb} MB currently allocated
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearCache}
                    className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#242424] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:border-red-500/40 hover:text-red-300"
                  >
                    <FontAwesomeIcon icon={faTrash} />
                    <span>Clear Cache</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#FFFFFF]">Export Media Data Sources</p>
                    <p className="text-xs text-[#B3B3B3]">
                      Download configured `ipc://xnx/.../manifest.json` source bundle ({sources.length} sources).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportSources}
                    className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
                  >
                    <FontAwesomeIcon icon={faDownload} />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'account' && (
            <div className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-[#181818] p-6">
              <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
                Account &amp; Cross-Device Sync
              </h2>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#242424] p-4">
                <div>
                  <p className="text-sm font-bold text-[#FFFFFF]">{profile.displayName}</p>
                  <p className="mt-0.5 text-xs text-[#B3B3B3]">
                    {profile.isGuest
                      ? 'Guest local mode — Home, Discover, Library, Calendar, Details & Player work without login.'
                      : `${profile.email} · Sync ${profile.syncEnabled ? 'Active' : 'Paused'}`}
                  </p>
                </div>

                {profile.isGuest ? (
                  <button
                    type="button"
                    onClick={() => navigate('onboarding')}
                    className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <FontAwesomeIcon icon={faRightToBracket} />
                    <span>Sign In / Register</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={triggerSyncNow}
                      className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <FontAwesomeIcon icon={faCloudArrowUp} />
                      <span>Sync Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={signOutToGuest}
                      className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#E5E5E5] hover:text-[#FFFFFF]"
                    >
                      <FontAwesomeIcon icon={faRightFromBracket} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'help' && (
            <div className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-[#181818] p-6">
              <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
                Help, Shortcuts &amp; Diagnostics
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#202020] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                    Keyboard &amp; Spatial Shortcuts
                  </h3>
                  <ul className="mt-3 flex flex-col gap-2 text-xs text-[#E5E5E5]">
                    <li className="flex justify-between">
                      <span>Spatial Focus Move</span>
                      <span className="font-mono text-[#E50914]">Arrow Keys</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Close Overlay / Exit Player</span>
                      <span className="font-mono text-[#E50914]">Esc</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Play / Pause (In Player)</span>
                      <span className="font-mono text-[#E50914]">Space</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Seek ±10s (In Player)</span>
                      <span className="font-mono text-[#E50914]">Left / Right</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#202020] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                    Diagnostics Summary
                  </h3>
                  <ul className="mt-3 flex flex-col gap-2 text-xs text-[#E5E5E5]">
                    <li className="flex justify-between">
                      <span>Configured Sources</span>
                      <span className="font-mono text-[#FFFFFF]">{sources.length}</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Installed Addons</span>
                      <span className="font-mono text-[#FFFFFF]">{profile.addons.length}</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Decoder Profile</span>
                      <span className="font-mono text-[#FFFFFF]">{settings.hardwareDecoding}</span>
                    </li>
                    <li className="flex justify-between">
                      <span>External URI Scheme</span>
                      <span className="font-mono text-[#FFFFFF]">{settings.externalPlayerScheme}</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
                <div>
                  <p className="text-sm font-semibold text-[#FFFFFF]">XnX Player Community</p>
                  <p className="mt-0.5 text-xs text-[#B3B3B3]">
                    Join our official QQ community channel for desktop updates and codec support.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openExternalUrl('https://qm.qq.com/q/ysUSBmCAdW', 'XnX Player QQ Community')
                  }
                  className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
                >
                  <FontAwesomeIcon icon={faQq} />
                  <span>Join QQ Community</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
