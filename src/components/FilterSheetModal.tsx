import React from 'react';
import { motion } from 'motion/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilter, faRotateLeft, faXmark } from '@fortawesome/free-solid-svg-icons';

interface FilterSheetModalProps {
  open: boolean;
  onClose: () => void;
  genres: string[];
  years: string[];
  filters: {
    type: 'all' | 'movie' | 'series';
    genre: string;
    year: string;
    keyword: string;
  };
  onChange: (next: {
    type: 'all' | 'movie' | 'series';
    genre: string;
    year: string;
    keyword: string;
  }) => void;
}

export const FilterSheetModal: React.FC<FilterSheetModalProps> = ({
  open,
  onClose,
  genres,
  years,
  filters,
  onChange,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Catalog Filters"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#181818] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#FFFFFF]">
            <FontAwesomeIcon icon={faFilter} className="text-[#E50914]" />
            <span>Catalog Content Filters</span>
          </div>
          <button
            type="button"
            aria-label="Close filter sheet"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-xs text-[#B3B3B3] hover:text-[#FFFFFF]"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <div>
            <label className="mb-2 block text-xs font-medium text-[#B3B3B3]">Media Type</label>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#242424] p-1">
              {(['all', 'movie', 'series'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChange({ ...filters, type: t })}
                  className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                    filters.type === t
                      ? 'bg-[#E50914] text-white'
                      : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
                  }`}
                >
                  {t === 'all' ? 'All Types' : t === 'movie' ? 'Movies' : 'Series'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="sheet-genre" className="mb-1.5 block text-xs font-medium text-[#B3B3B3]">
              Genre
            </label>
            <select
              id="sheet-genre"
              value={filters.genre}
              onChange={(e) => onChange({ ...filters, genre: e.target.value })}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
            >
              <option value="all">All Genres</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sheet-year" className="mb-1.5 block text-xs font-medium text-[#B3B3B3]">
              Release Year
            </label>
            <select
              id="sheet-year"
              value={filters.year}
              onChange={(e) => onChange({ ...filters, year: e.target.value })}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
            >
              <option value="all">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sheet-keyword" className="mb-1.5 block text-xs font-medium text-[#B3B3B3]">
              Keyword
            </label>
            <input
              id="sheet-keyword"
              type="text"
              value={filters.keyword}
              onChange={(e) => onChange({ ...filters, keyword: e.target.value })}
              placeholder="Title, tag, or format..."
              className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] placeholder-[#808080] focus:border-[#E50914] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              onChange({ type: 'all', genre: 'all', year: 'all', keyword: '' })
            }
            className="flex items-center gap-1.5 text-xs text-[#B3B3B3] hover:text-[#FFFFFF]"
          >
            <FontAwesomeIcon icon={faRotateLeft} />
            <span>Reset Filters</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F40612]"
          >
            Apply Filters
          </button>
        </div>
      </motion.div>
    </div>
  );
};
