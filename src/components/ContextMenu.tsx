import React, { useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookmark,
  faCalendarPlus,
  faExpand,
  faEye,
  faPlay,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';

export const ContextMenu: React.FC = () => {
  const {
    contextMenu,
    closeContextMenu,
    openSidecard,
    expandToFullDetails,
    getPlayableStreams,
    launchPlayer,
    favorites,
    toggleFavorite,
    subscriptions,
    toggleSubscription,
  } = useApp();

  useEffect(() => {
    if (!contextMenu) return;
    const onDismiss = () => closeContextMenu();
    window.addEventListener('click', onDismiss);
    return () => window.removeEventListener('click', onDismiss);
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu) return null;

  const { item, x, y } = contextMenu;
  const streams = getPlayableStreams(item);
  const isFavorited = favorites.includes(item.id);
  const isSubscribed = subscriptions.some((s) => s.mediaId === item.id);
  const canSubscribe = item.lifecycle === 'upcoming' || item.lifecycle === 'ongoing';

  const left = Math.min(x, window.innerWidth - 230);
  const top = Math.min(y, window.innerHeight - 220);

  return (
    <div
      role="menu"
      aria-label={`Context actions for ${item.title}`}
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 w-56 rounded-xl border border-white/15 bg-[#202020] p-1.5 shadow-2xl"
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          closeContextMenu();
          openSidecard(item.id, { sourceTag: 'context' });
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#FFFFFF] hover:bg-white/10"
      >
        <FontAwesomeIcon icon={faEye} className="w-3.5 text-[#B3B3B3]" />
        <span>Open Sidecard Preview</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          closeContextMenu();
          openSidecard(item.id, { sourceTag: 'context' });
          window.setTimeout(() => expandToFullDetails(), 20);
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#FFFFFF] hover:bg-white/10"
      >
        <FontAwesomeIcon icon={faExpand} className="w-3.5 text-[#B3B3B3]" />
        <span>Open Full Details</span>
      </button>

      {streams.length > 0 && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            closeContextMenu();
            launchPlayer(item.id, streams[0], item.episodes?.[0]?.id);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#E50914] hover:bg-[#E50914]/15"
        >
          <FontAwesomeIcon icon={faPlay} className="w-3.5" />
          <span>Play Best Stream</span>
        </button>
      )}

      <div className="my-1 border-t border-white/[0.08]" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          toggleFavorite(item.id);
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#FFFFFF] hover:bg-white/10"
      >
        <FontAwesomeIcon icon={faBookmark} className="w-3.5 text-[#B3B3B3]" />
        <span>{isFavorited ? 'Remove from Library' : 'Save to Library'}</span>
      </button>

      {canSubscribe && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            toggleSubscription(item.id);
            closeContextMenu();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#FFFFFF] hover:bg-white/10"
        >
          <FontAwesomeIcon icon={faCalendarPlus} className="w-3.5 text-[#B3B3B3]" />
          <span>{isSubscribed ? 'Unsubscribe Calendar' : 'Subscribe to Calendar'}</span>
        </button>
      )}
    </div>
  );
};
