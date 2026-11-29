import React, { useLayoutEffect, useRef, useState } from 'react';

interface ProgressiveImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  skeletonClassName?: string;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  loading?: 'eager' | 'lazy';
  onError?: () => void;
  onLoad?: () => void;
}

/**
 * Progressive cinema image with Netflix-dark shimmer Skeleton placeholder.
 * Synchronous cache check prevents flicker during Framer Motion one-shot morphs.
 */
export const ProgressiveImage: React.FC<ProgressiveImageProps> = ({
  src,
  alt,
  className = '',
  wrapperClassName = 'relative h-full w-full',
  skeletonClassName = '',
  referrerPolicy = 'no-referrer',
  loading = 'eager',
  onError,
  onLoad,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const isLoaded = loadedSrc === src;
  const isFailed = failedSrc === src;

  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  return (
    <div className={wrapperClassName}>
      {!isLoaded && !isFailed && (
        <div
          aria-hidden="true"
          data-testid="image-skeleton"
          className={`skeleton-shimmer pointer-events-none absolute inset-0 z-[2] ${skeletonClassName}`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        referrerPolicy={referrerPolicy}
        loading={loading}
        decoding="async"
        onLoad={() => {
          setLoadedSrc(src);
          onLoad?.();
        }}
        onError={() => {
          setFailedSrc(src);
          onError?.();
        }}
        className={`relative z-[1] transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
};

interface SkeletonBlockProps {
  className?: string;
}

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({ className = '' }) => (
  <div aria-hidden="true" className={`skeleton-shimmer rounded ${className}`} />
);

interface PosterCardSkeletonProps {
  compact?: boolean;
}

export const PosterCardSkeleton: React.FC<PosterCardSkeletonProps> = ({ compact = false }) => (
  <div className="flex flex-col" aria-hidden="true">
    <div
      className={`skeleton-shimmer w-full rounded-md border border-white/[0.06] ${
        compact ? 'aspect-[16/10]' : 'aspect-[3/4]'
      }`}
    />
    <div className="mt-2.5 flex flex-col gap-1.5 pr-4">
      <SkeletonBlock className="h-3.5 w-3/4 rounded-sm" />
      <SkeletonBlock className="h-3 w-1/2 rounded-sm opacity-75" />
    </div>
  </div>
);

interface PosterGridSkeletonProps {
  count?: number;
  compact?: boolean;
  label?: string;
}

export const PosterGridSkeleton: React.FC<PosterGridSkeletonProps> = ({
  count = 6,
  compact = false,
  label = 'Loading titles...',
}) => (
  <div
    role="status"
    aria-live="polite"
    aria-label={label}
    data-testid="poster-grid-skeleton"
    className={
      compact
        ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
    }
  >
    {Array.from({ length: count }).map((_, idx) => (
      <PosterCardSkeleton key={idx} compact={compact} />
    ))}
    <span className="sr-only">{label}</span>
  </div>
);

export const HomeFeedSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading Home cinema feed..."
    data-testid="home-feed-skeleton"
    className="flex flex-col gap-10 pb-16"
  >
    {/* Hero Spotlight Skeleton */}
    <section className="relative -mt-16 h-[560px] w-full overflow-hidden bg-[#141414]">
      <div className="skeleton-shimmer absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/65 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/25 to-transparent" />
      <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-6 pb-20 pt-20">
        <div className="max-w-2xl">
          <SkeletonBlock className="h-3.5 w-48" />
          <SkeletonBlock className="mt-3 h-11 w-80 max-w-full rounded-md" />
          <SkeletonBlock className="mt-4 h-3.5 w-full max-w-[54ch]" />
          <SkeletonBlock className="mt-2 h-3.5 w-4/5 max-w-[42ch]" />
          <div className="mt-6 flex items-center gap-3">
            <SkeletonBlock className="h-10 w-28 rounded" />
            <SkeletonBlock className="h-10 w-32 rounded" />
          </div>
        </div>
      </div>
    </section>

    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-6">
      <div>
        <SkeletonBlock className="mb-4 h-6 w-48" />
        <PosterGridSkeleton count={3} compact label="Loading Continue Watching..." />
      </div>
      <div>
        <SkeletonBlock className="mb-4 h-6 w-56" />
        <PosterGridSkeleton count={6} label="Loading Curated Data Source Feed..." />
      </div>
    </div>
    <span className="sr-only">Loading Home cinema feed...</span>
  </div>
);
