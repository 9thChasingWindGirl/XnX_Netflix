import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faCheck,
  faClosedCaptioning,
  faDatabase,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';

export const BuiltinAddonConfigPage: React.FC = () => {
  const { builtinAddonId, profile, updateAddonConfig, navigate } = useApp();

  const addon =
    profile.addons.find((a) => a.id === builtinAddonId) ??
    profile.addons.find((a) => a.isBuiltIn && a.hasAssociatedConfigPage);

  const [formState, setFormState] = useState<Record<string, string | boolean | number>>(
    addon?.config ?? {}
  );

  if (!addon) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="text-sm text-[#B3B3B3]">Built-in module not found.</p>
        <button
          type="button"
          onClick={() => navigate('addons')}
          className="mt-4 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Addons
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pb-16 pt-8">
      <button
        type="button"
        onClick={() => navigate('addons')}
        className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#B3B3B3] hover:text-[#FFFFFF]"
      >
        <FontAwesomeIcon icon={faArrowLeft} />
        <span>Back to Addons</span>
      </button>

      <div className="rounded-2xl border border-white/10 bg-[#181818] p-6">
        <div className="flex items-center gap-3.5 border-b border-white/[0.08] pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#242424] text-lg text-[#E50914]">
            <FontAwesomeIcon
              icon={addon.category === 'subtitles' ? faClosedCaptioning : faDatabase}
            />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#FFFFFF]">{addon.name}</h1>
            <p className="mt-0.5 text-xs text-[#B3B3B3]">
              Dedicated Associated Configuration Page · Built-in v{addon.version}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#E5E5E5]">{addon.description}</p>

        <div className="mt-6 flex flex-col gap-4">
          {Object.entries(formState).map(([key, val]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#202020] px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-[#FFFFFF]">{key}</p>
                <p className="text-[11px] text-[#B3B3B3]">Built-in module parameter</p>
              </div>
              {typeof val === 'boolean' ? (
                <button
                  type="button"
                  onClick={() => setFormState((prev) => ({ ...prev, [key]: !val }))}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                    val
                      ? 'bg-[#E50914] text-white'
                      : 'border border-white/10 bg-[#141414] text-[#B3B3B3]'
                  }`}
                >
                  {val ? 'Enabled' : 'Disabled'}
                </button>
              ) : (
                <input
                  type="text"
                  value={String(val)}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="h-9 w-48 rounded-lg border border-white/10 bg-[#141414] px-3 font-mono text-xs text-[#FFFFFF]"
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => updateAddonConfig(addon.id, formState)}
            className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
          >
            <FontAwesomeIcon icon={faCheck} />
            <span>Save Built-in Configuration</span>
          </button>
        </div>
      </div>
    </div>
  );
};
