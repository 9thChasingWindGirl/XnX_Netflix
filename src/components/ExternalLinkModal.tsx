import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowUpRightFromSquare,
  faCheck,
  faCopy,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';

export const ExternalLinkModal: React.FC = () => {
  const { externalLinkRequest, dismissExternalLink } = useApp();
  const [copied, setCopied] = useState(false);

  if (!externalLinkRequest) return null;

  const isHttp = externalLinkRequest.url.startsWith('http');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(externalLinkRequest.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={dismissExternalLink}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Open external link"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#181818] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#FFFFFF]">
            {externalLinkRequest.label}
          </h2>
          <button
            type="button"
            aria-label="Close external link dialog"
            onClick={dismissExternalLink}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-xs text-[#B3B3B3] hover:text-[#FFFFFF]"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <p className="mt-2 text-xs text-[#B3B3B3]">
          Desktop shell external link dispatcher (`openExternal`):
        </p>

        <div className="mt-3 rounded-lg border border-white/10 bg-[#141414] p-3">
          <p className="break-all font-mono text-xs text-[#E50914]">{externalLinkRequest.url}</p>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#242424] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:border-white/30"
          >
            <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>

          {isHttp && (
            <a
              href={externalLinkRequest.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={dismissExternalLink}
              className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
            >
              <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
              <span>Open in Browser</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
