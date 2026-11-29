import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faClosedCaptioning,
  faDatabase,
  faDownload,
  faGear,
  faPuzzlePiece,
  faTrash,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import type { ProfileAddonRecord } from '../types/media';

interface AddonDetailModalProps {
  addon: ProfileAddonRecord | null;
  isInstalled: boolean;
  onClose: () => void;
  onInstall: (addon: ProfileAddonRecord) => void;
  onUninstall: (id: string) => void;
  onSaveConfig: (id: string, config: Record<string, string | boolean | number>) => void;
  onOpenBuiltinPage: (id: string) => void;
}

export const AddonDetailModal: React.FC<AddonDetailModalProps> = ({
  addon,
  isInstalled,
  onClose,
  onInstall,
  onUninstall,
  onSaveConfig,
  onOpenBuiltinPage,
}) => {
  const [localConfig, setLocalConfig] = useState<Record<string, string | boolean | number>>(
    addon?.config ?? {}
  );

  if (!addon) return null;

  const icon =
    addon.category === 'subtitles'
      ? faClosedCaptioning
      : addon.category === 'metadata'
      ? faDatabase
      : faPuzzlePiece;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${addon.name} details`}
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#181818] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#242424] text-lg text-[#E50914]">
              <FontAwesomeIcon icon={icon} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#FFFFFF]">{addon.name}</h2>
              <p className="mt-0.5 text-xs text-[#B3B3B3]">
                <span className="font-mono">v{addon.version}</span>
                <span aria-hidden="true"> · </span>
                <span>{addon.author}</span>
                <span aria-hidden="true"> · </span>
                <span>{addon.isBuiltIn ? 'Built-in Module' : 'Third-Party Addon'}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close addon details"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-xs text-[#B3B3B3] hover:text-[#FFFFFF]"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#E5E5E5]">{addon.description}</p>

        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141414] p-3">
          <p className="text-[11px] text-[#B3B3B3]">Manifest Endpoint</p>
          <p className="mt-1 break-all font-mono text-[11px] text-[#E5E5E5]">
            {addon.transportUrl}
          </p>
        </div>

        {/* Configuration options for non-built-in installed addons */}
        {!addon.isBuiltIn && isInstalled && addon.config && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#202020] p-4">
            <h3 className="text-xs font-semibold text-[#FFFFFF]">Addon Configuration</h3>
            {Object.entries(addon.config).map(([k, val]) => {
              const current = localConfig[k] ?? val;
              return (
                <div key={k} className="flex items-center justify-between gap-3">
                  <label className="text-xs text-[#E5E5E5]">{k}</label>
                  {typeof current === 'boolean' ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLocalConfig((prev) => ({ ...prev, [k]: !current }))
                      }
                      className={`rounded-md px-3 py-1 text-xs font-medium ${
                        current
                          ? 'bg-[#E50914] text-white'
                          : 'bg-white/10 text-[#B3B3B3]'
                      }`}
                    >
                      {current ? 'Enabled' : 'Disabled'}
                    </button>
                  ) : (
                    <input
                      type={typeof current === 'number' ? 'number' : 'text'}
                      value={String(current)}
                      onChange={(e) =>
                        setLocalConfig((prev) => ({
                          ...prev,
                          [k]:
                            typeof current === 'number'
                              ? Number(e.target.value)
                              : e.target.value,
                        }))
                      }
                      className="h-8 w-36 rounded-md border border-white/10 bg-[#141414] px-2.5 font-mono text-xs text-[#FFFFFF]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          {addon.isBuiltIn ? (
            addon.hasAssociatedConfigPage ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBuiltinPage(addon.id);
                }}
                className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
              >
                <FontAwesomeIcon icon={faGear} />
                <span>Open Associated Configuration Page</span>
              </button>
            ) : (
              <span className="text-xs text-[#B3B3B3]">
                Managed automatically by system pipeline
              </span>
            )
          ) : isInstalled ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onUninstall(addon.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
              >
                <FontAwesomeIcon icon={faTrash} />
                <span>Uninstall</span>
              </button>
              {addon.config && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveConfig(addon.id, localConfig);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
                >
                  <FontAwesomeIcon icon={faCheck} />
                  <span>Save Config</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                onInstall(addon);
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
            >
              <FontAwesomeIcon icon={faDownload} />
              <span>Install Addon</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
