import React, { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCalendarDay,
  faCalendarDays,
  faChevronLeft,
  faChevronRight,
  faFilm,
  faList,
  faTv,
} from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';
import { buildCalendarGrid } from '../utils/transportUrl';

type CalendarViewMode = 'table' | 'list' | 'day-detail' | 'episode';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

interface CalendarReleaseEvent {
  dateKey: string;
  mediaId: string;
  mediaTitle: string;
  mediaType: 'movie' | 'series';
  label: string;
  episodeId?: string;
}

export const CalendarPage: React.FC = () => {
  const { catalog, subscriptions, openSidecard, toggleSubscription, navigate } = useApp();

  const [year, setYear] = useState(2026);
  const [monthIdx, setMonthIdx] = useState(10); // November 2026
  const [viewMode, setViewMode] = useState<CalendarViewMode>('table');
  const [selectedDateKey, setSelectedDateKey] = useState<string>('2026-11-30');

  const subscribedItems = useMemo(
    () =>
      subscriptions
        .map((sub) => catalog.find((m) => m.id === sub.mediaId))
        .filter((m): m is NonNullable<typeof m> => m !== undefined),
    [subscriptions, catalog]
  );

  // Build release events strictly from subscribed items
  const allEvents = useMemo<CalendarReleaseEvent[]>(() => {
    const list: CalendarReleaseEvent[] = [];
    for (const item of subscribedItems) {
      if (item.nextAirDate) {
        list.push({
          dateKey: item.nextAirDate,
          mediaId: item.id,
          mediaTitle: item.title,
          mediaType: item.type,
          label: item.upcomingEpisodeLabel ?? 'Premiere Release',
        });
      }
      if (item.episodes) {
        for (const ep of item.episodes) {
          list.push({
            dateKey: ep.releaseDate,
            mediaId: item.id,
            mediaTitle: item.title,
            mediaType: 'series',
            label: `S${String(ep.season).padStart(2, '0')}E${String(ep.number).padStart(2, '0')} · ${ep.title}`,
            episodeId: ep.id,
          });
        }
      } else if (!item.nextAirDate) {
        list.push({
          dateKey: item.releaseDate,
          mediaId: item.id,
          mediaTitle: item.title,
          mediaType: item.type,
          label: 'Release Date',
        });
      }
    }
    return list.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [subscribedItems]);

  const monthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const monthEvents = useMemo(
    () => allEvents.filter((ev) => ev.dateKey.startsWith(monthPrefix)),
    [allEvents, monthPrefix]
  );

  const cells = useMemo(() => buildCalendarGrid(year, monthIdx), [year, monthIdx]);

  const dayEvents = useMemo(
    () => allEvents.filter((ev) => ev.dateKey === selectedDateKey),
    [allEvents, selectedDateKey]
  );

  const hasSubscriptions = subscribedItems.length > 0;

  const shiftMonth = (delta: number) => {
    const d = new Date(year, monthIdx + delta, 1);
    setYear(d.getFullYear());
    setMonthIdx(d.getMonth());
  };

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pb-16 pt-8">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">Calendar</h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Track premieres and upcoming episodes subscribed from Home. Works without login.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Year & Month Switcher */}
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#181818] p-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-xs text-[#B3B3B3] hover:bg-white/10 hover:text-[#FFFFFF]"
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>
            <select
              aria-label="Select month"
              value={monthIdx}
              onChange={(e) => setMonthIdx(Number(e.target.value))}
              className="h-7 bg-transparent px-1.5 text-xs font-medium text-[#FFFFFF] focus:outline-none"
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx} className="bg-[#181818]">
                  {m}
                </option>
              ))}
            </select>
            <select
              aria-label="Select year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-7 bg-transparent px-1.5 font-mono text-xs font-medium text-[#FFFFFF] focus:outline-none"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y} className="bg-[#181818]">
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-xs text-[#B3B3B3] hover:bg-white/10 hover:text-[#FFFFFF]"
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </div>

          {/* 4 Required View Modes */}
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#181818] p-1">
            {(
              [
                { id: 'table', label: 'Table', icon: faCalendarDays },
                { id: 'list', label: 'List', icon: faList },
                { id: 'day-detail', label: 'Day Detail', icon: faCalendarDay },
                { id: 'episode', label: 'Episode', icon: faTv },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === mode.id
                    ? 'bg-[#E50914] text-white'
                    : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
                }`}
              >
                <FontAwesomeIcon icon={mode.icon} className="text-[11px]" />
                <span>{mode.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty Subscription Banner (Never reserve an empty side column when no subscriptions exist!) */}
      {!hasSubscriptions && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#181818] px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-[#FFFFFF]">
              No Active Calendar Subscriptions
            </p>
            <p className="mt-0.5 text-xs text-[#B3B3B3]">
              Subscribe to upcoming movies or ongoing series from Home to populate release dates here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
          >
            Browse Upcoming on Home
          </button>
        </div>
      )}

      {/* Main Content Layout: Notice NO reserved empty column when !hasSubscriptions */}
      {viewMode === 'table' && (
        <div className={hasSubscriptions ? 'grid grid-cols-1 gap-6 lg:grid-cols-12' : 'w-full'}>
          <div className={hasSubscriptions ? 'lg:col-span-8' : 'w-full'}>
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#181818]">
              <div className="grid grid-cols-7 border-b border-white/[0.08] bg-[#202020] text-center text-xs font-medium text-[#B3B3B3]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-2.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {cells.map((cell) => {
                  const cellEvents = allEvents.filter((e) => e.dateKey === cell.dateKey);
                  const isSelected = cell.dateKey === selectedDateKey;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => {
                        setSelectedDateKey(cell.dateKey);
                      }}
                      className={`flex min-h-[88px] flex-col items-start justify-between border-b border-r border-white/[0.06] p-2 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#E50914]/12 ring-1 ring-inset ring-[#E50914]/60'
                          : cell.inMonth
                          ? 'hover:bg-white/[0.03]'
                          : 'bg-[#141414]/60 opacity-45'
                      }`}
                    >
                      <span className="font-mono text-xs text-[#E5E5E5]">{cell.day}</span>
                      <div className="mt-1 flex w-full flex-col gap-1">
                        {cellEvents.slice(0, 2).map((ev, i) => (
                          <span
                            key={`${ev.mediaId}-${i}`}
                            className="truncate rounded bg-[#E50914]/20 px-1.5 py-0.5 text-[10px] font-medium text-[#E50914]"
                          >
                            {ev.mediaTitle}
                          </span>
                        ))}
                        {cellEvents.length > 2 && (
                          <span className="font-mono text-[10px] text-[#B3B3B3]">
                            +{cellEvents.length - 2} more
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {hasSubscriptions && (
            <aside className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#181818] p-5 lg:col-span-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <h2 className="font-display text-sm font-bold text-[#FFFFFF]">
                  Day Schedule · <span className="font-mono text-[#E50914]">{selectedDateKey}</span>
                </h2>
              </div>

              {dayEvents.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {dayEvents.map((ev, idx) => (
                    <button
                      key={`${ev.mediaId}-${idx}`}
                      type="button"
                      onClick={() =>
                        openSidecard(ev.mediaId, {
                          episodeId: ev.episodeId,
                          sourceTag: 'calendar-day',
                        })
                      }
                      className="flex flex-col rounded-lg border border-white/10 bg-[#242424] p-3 text-left hover:border-[#E50914]/50"
                    >
                      <span className="text-sm font-semibold text-[#FFFFFF]">{ev.mediaTitle}</span>
                      <span className="mt-0.5 text-xs text-[#B3B3B3]">{ev.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#B3B3B3]">
                  No subscribed releases scheduled on {selectedDateKey}. Select a highlighted date or switch to List view.
                </p>
              )}

              <div className="mt-2 border-t border-white/[0.08] pt-4">
                <h3 className="text-xs font-semibold text-[#B3B3B3]">
                  Active Subscriptions ({subscribedItems.length})
                </h3>
                <div className="mt-2 flex flex-col gap-2">
                  {subscribedItems.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 text-xs text-[#E5E5E5]"
                    >
                      <button
                        type="button"
                        onClick={() => openSidecard(sub.id, { sourceTag: 'calendar-sub' })}
                        className="truncate hover:text-[#E50914]"
                      >
                        {sub.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSubscription(sub.id)}
                        className="shrink-0 text-[11px] text-[#B3B3B3] hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="rounded-xl border border-white/10 bg-[#181818]">
          {monthEvents.length > 0 ? (
            <div className="divide-y divide-white/[0.06]">
              {monthEvents.map((ev, i) => (
                <button
                  key={`${ev.mediaId}-${ev.dateKey}-${i}`}
                  type="button"
                  onClick={() =>
                    openSidecard(ev.mediaId, {
                      episodeId: ev.episodeId,
                      sourceTag: 'calendar-list',
                    })
                  }
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-[#E50914]">{ev.dateKey}</span>
                    <div>
                      <p className="text-sm font-semibold text-[#FFFFFF]">{ev.mediaTitle}</p>
                      <p className="text-xs text-[#B3B3B3]">{ev.label}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#B3B3B3]">
                    {ev.mediaType === 'movie' ? 'Film' : 'Series'}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="px-6 py-12 text-center text-xs text-[#B3B3B3]">
              No subscribed releases in {MONTH_NAMES[monthIdx]} {year}.
            </div>
          )}
        </div>
      )}

      {viewMode === 'day-detail' && (
        <div className="rounded-xl border border-white/10 bg-[#181818] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              Day Detail · <span className="font-mono text-[#E50914]">{selectedDateKey}</span>
            </h2>
            <input
              type="date"
              aria-label="Pick calendar date"
              value={selectedDateKey}
              onChange={(e) => setSelectedDateKey(e.target.value)}
              className="h-8 rounded-lg border border-white/10 bg-[#242424] px-2.5 font-mono text-xs text-[#FFFFFF]"
            />
          </div>
          {dayEvents.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {dayEvents.map((ev, i) => (
                <button
                  key={`${ev.mediaId}-${i}`}
                  type="button"
                  onClick={() =>
                    openSidecard(ev.mediaId, {
                      episodeId: ev.episodeId,
                      sourceTag: 'calendar-detail',
                    })
                  }
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#242424] p-4 text-left hover:border-[#E50914]"
                >
                  <FontAwesomeIcon
                    icon={ev.mediaType === 'movie' ? faFilm : faTv}
                    className="text-lg text-[#E50914]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#FFFFFF]">{ev.mediaTitle}</p>
                    <p className="mt-0.5 text-xs text-[#B3B3B3]">{ev.label}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-xs text-[#B3B3B3]">
              Nothing scheduled for {selectedDateKey}.
            </p>
          )}
        </div>
      )}

      {viewMode === 'episode' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {allEvents.filter((e) => e.mediaType === 'series').length > 0 ? (
            allEvents
              .filter((e) => e.mediaType === 'series')
              .map((ev, i) => (
                <button
                  key={`${ev.mediaId}-${ev.label}-${i}`}
                  type="button"
                  onClick={() =>
                    openSidecard(ev.mediaId, {
                      episodeId: ev.episodeId,
                      sourceTag: 'calendar-ep',
                    })
                  }
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#181818] p-4 text-left hover:border-[#E50914]/60"
                >
                  <div>
                    <p className="font-mono text-xs text-[#E50914]">{ev.dateKey}</p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#FFFFFF]">
                      {ev.mediaTitle}
                    </h3>
                    <p className="mt-1 text-xs text-[#E5E5E5]">{ev.label}</p>
                  </div>
                </button>
              ))
          ) : (
            <div className="col-span-full rounded-xl border border-white/10 bg-[#181818] p-10 text-center text-xs text-[#B3B3B3]">
              Subscribe to an ongoing series to see episode release breakdowns here.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
