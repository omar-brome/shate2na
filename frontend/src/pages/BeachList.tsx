import { useEffect, useRef, useState } from 'react';
import type { BeachFilters } from '../types';
import { api, useFetch } from '../hooks/useAPI';
import { useLanguage } from '../hooks/useLanguage';
import BeachCard from '../components/BeachCard';
import FilterDrawer from '../components/FilterDrawer';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { SkeletonCard } from '../components/Skeletons';

interface BeachListProps {
  topRated?: boolean;
}

const EMPTY_FILTERS: BeachFilters = {
  region: null,
  entrance_fee: null,
  min_rating: 0,
  amenities: [],
  search: '',
};

/** Raw finger-travel (px) required to trigger a refresh. */
const PULL_THRESHOLD = 70;
/** Dampening applied to finger travel for the indicator, and its max height. */
const PULL_DAMPING = 0.45;
const PULL_MAX = 90;

function SearchIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

function FunnelIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" />
    </svg>
  );
}

function Spinner({ spinning, progress }: { spinning: boolean; progress: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`h-6 w-6 text-med ${spinning ? 'animate-spin' : ''}`}
      style={
        spinning
          ? undefined
          : { transform: `rotate(${progress * 360}deg)`, opacity: Math.min(progress, 1) }
      }
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function BeachList({ topRated = false }: BeachListProps) {
  const { t } = useLanguage();

  const [filters, setFilters] = useState<BeachFilters>(EMPTY_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Pull-to-refresh state. `pull` is the dampened indicator height in px.
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const { data: beaches, loading, error, retry } = useFetch(
    () => api.getBeaches({ ...filters, sort: topRated ? 'rating' : 'name' }),
    [filters, topRated],
  );

  // Debounce the search input into filters.search (300ms).
  useEffect(() => {
    const handle = setTimeout(() => {
      setFilters((f) => (f.search === searchInput ? f : { ...f, search: searchInput }));
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  // Clear the refreshing flag once a fetch actually finishes (true -> false edge,
  // so the synchronous render right after retry() doesn't reset it prematurely).
  const wasLoading = useRef(loading);
  useEffect(() => {
    if (wasLoading.current && !loading) setRefreshing(false);
    wasLoading.current = loading;
  }, [loading]);

  // --- Pull-to-refresh: native passive touch listeners on the scroll container ---
  const scrollRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number | null>(null);
  const deltaRef = useRef(0);
  const busyRef = useRef(false);
  busyRef.current = loading || refreshing;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const reset = () => {
      startYRef.current = null;
      deltaRef.current = 0;
      setPull(0);
    };

    const onTouchStart = (e: TouchEvent) => {
      deltaRef.current = 0;
      startYRef.current = el.scrollTop === 0 ? e.touches[0].clientY : null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (startYRef.current === null) return;
      // The container scrolled normally — abandon the pull gesture entirely.
      if (el.scrollTop > 0) {
        reset();
        return;
      }
      const dy = e.touches[0].clientY - startYRef.current;
      if (dy <= 0) {
        deltaRef.current = 0;
        setPull(0);
        return;
      }
      deltaRef.current = dy;
      setPull(Math.min(dy * PULL_DAMPING, PULL_MAX));
    };

    const onTouchEnd = () => {
      if (startYRef.current !== null && deltaRef.current > PULL_THRESHOLD && !busyRef.current) {
        setRefreshing(true);
        retry();
      }
      reset();
    };

    // Passive listeners: we never call preventDefault, so normal scrolling
    // and browser optimizations are untouched.
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [retry]);

  const activeFilterCount =
    (filters.region !== null ? 1 : 0) +
    (filters.entrance_fee !== null ? 1 : 0) +
    (filters.min_rating > 0 ? 1 : 0) +
    filters.amenities.length;

  const clearFilters = () => {
    setSearchInput('');
    setFilters(EMPTY_FILTERS);
  };

  const showSkeletons = loading && !refreshing;
  const indicatorVisible = refreshing || pull > 0;

  return (
    <div
      ref={scrollRef}
      className="h-dvh overflow-y-auto overscroll-y-contain bg-slate-50 transition-colors dark:bg-slate-950"
    >
      {/* Sticky top bar: search + filters + language toggle */}
      <header className="safe-top sticky top-0 z-30 border-b border-gray-200/70 bg-slate-50/90 backdrop-blur transition-colors dark:border-slate-700/70 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-md items-center gap-2 px-4 py-3">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
            <input
              type="search"
              inputMode="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('list.search_placeholder')}
              aria-label={t('list.search_placeholder')}
              className="h-11 w-full rounded-full border border-gray-200 bg-white pe-4 ps-10 text-sm text-gray-800 shadow-sm outline-none transition-colors placeholder:text-gray-400 focus:border-med focus:ring-2 focus:ring-med/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
            />
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={t('list.filters')}
            className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-transform active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <FunnelIcon className="h-5 w-5" />
            {activeFilterCount > 0 && (
              <span
                className="absolute -end-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sunset px-1 text-[11px] font-bold text-white shadow"
                aria-label={`${t('list.filters')}: ${activeFilterCount}`}
              >
                {activeFilterCount}
              </span>
            )}
          </button>

          <ThemeToggle className="shrink-0" />
          <LanguageToggle className="shrink-0" />
        </div>
      </header>

      {/* Pull-to-refresh indicator */}
      <div
        className="flex items-end justify-center overflow-hidden"
        style={{
          height: refreshing ? 48 : pull,
          transition: refreshing || pull === 0 ? 'height 0.2s ease-out' : 'none',
        }}
        aria-hidden={!indicatorVisible}
        role={refreshing ? 'status' : undefined}
      >
        <div className="pb-3">
          <Spinner spinning={refreshing} progress={deltaRef.current / PULL_THRESHOLD} />
        </div>
        {refreshing && <span className="sr-only">{t('common.loading')}</span>}
      </div>

      <main className="page-fade-in mx-auto max-w-md px-4 pb-24">
        <h1 className="pb-3 pt-4 text-2xl font-extrabold text-gray-900 dark:text-slate-100">
          {topRated ? t('list.top_rated_title') : t('list.title')}
        </h1>

        {showSkeletons ? (
          <div className="space-y-4" aria-busy="true" aria-label={t('common.loading')}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl bg-white p-6 text-center shadow-md dark:bg-slate-900">
            <p className="text-base font-semibold text-coral">{t('common.error')}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 min-h-[44px] rounded-xl bg-med px-6 text-sm font-semibold text-white shadow-md transition-transform active:scale-[0.98]"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : beaches && beaches.length === 0 ? (
          <div className="mt-10 flex flex-col items-center px-4 text-center">
            <SearchIcon className="h-10 w-10 text-gray-300 dark:text-slate-600" />
            <p className="mt-3 font-medium text-gray-600 dark:text-slate-300">{t('list.no_results')}</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-[44px] rounded-xl border border-med px-6 text-sm font-semibold text-med transition-colors active:bg-med/10"
            >
              {t('list.clear')}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {(beaches ?? []).map((beach) => (
              <BeachCard key={beach.id} beach={beach} />
            ))}
          </div>
        )}
      </main>

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filters={filters}
        onApply={(f) => setFilters({ ...f, search: searchInput })}
      />
    </div>
  );
}
