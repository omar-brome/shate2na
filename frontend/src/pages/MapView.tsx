import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import BeachMap from '../components/BeachMap';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import RatingStars from '../components/RatingStars';
import { useLanguage } from '../hooks/useLanguage';
import { api, useFetch } from '../hooks/useAPI';
import { REGION_COLORS, type MapPin, type Region } from '../types';

const LEBANON_CENTER: [number, number] = [33.87, 35.55];
const LEBANON_ZOOM = 9;

const REGIONS: Region[] = ['north', 'mount_lebanon', 'beirut', 'south'];
const RATING_OPTIONS = [0, 3, 4, 4.5];

/** Floating-control top offset that clears the notch on tall phones. */
const FLOAT_TOP = 'top-[calc(0.75rem_+_env(safe-area-inset-top))]';

function FunnelIcon({ className }: { className: string }) {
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
      <path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" />
    </svg>
  );
}

interface SheetProps {
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
}

/** Bottom sheet sliding up over the navbar, closed by tapping the backdrop. */
function BottomSheet({ onClose, closeLabel, children }: SheetProps) {
  return (
    <>
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="mapview-fade-in fixed inset-0 z-50 bg-black/40 dark:bg-black/60"
      />
      <div className="mapview-sheet-up fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="safe-bottom mx-auto max-w-md px-5 pb-5 pt-3">
          <div
            className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-gray-300 dark:bg-slate-700"
            aria-hidden="true"
          />
          {children}
        </div>
      </div>
    </>
  );
}

export default function MapView() {
  const { t, pick } = useLanguage();
  const { data: pins, loading, error, retry } = useFetch<MapPin[]>(() => api.getMapPins(), []);

  const [selectedPin, setSelectedPin] = useState<MapPin | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [regionFilter, setRegionFilter] = useState<Region | null>(null);
  const [minRating, setMinRating] = useState<number>(0);

  // Filters are applied client-side to the already-fetched pins array.
  const filteredPins = useMemo<MapPin[]>(() => {
    if (!pins) return [];
    return pins.filter(
      (pin) =>
        (regionFilter === null || pin.region === regionFilter) &&
        (minRating === 0 || (pin.avg_rating !== null && pin.avg_rating >= minRating)),
    );
  }, [pins, regionFilter, minRating]);

  const activeFilterCount = (regionFilter !== null ? 1 : 0) + (minRating > 0 ? 1 : 0);

  const clearFilters = () => {
    setRegionFilter(null);
    setMinRating(0);
  };

  return (
    <>
      <style>{`
        @keyframes mapview-sheet-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        @keyframes mapview-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .mapview-sheet-up { animation: mapview-sheet-up 0.28s cubic-bezier(0.21, 1.02, 0.73, 1) both; }
        .mapview-fade-in { animation: mapview-fade-in 0.2s ease-out both; }
      `}</style>

      {/* Full-screen map: viewport minus the bottom navbar (56px + safe inset). */}
      <div className="fixed inset-x-0 top-0 z-0 bottom-[calc(56px_+_env(safe-area-inset-bottom))]">
        <BeachMap
          center={LEBANON_CENTER}
          zoom={LEBANON_ZOOM}
          pins={filteredPins}
          height="100%"
          cluster
          onPinClick={setSelectedPin}
        />

        {/* Floating control cluster, top-start (flips automatically in RTL). */}
        <div className={`absolute start-3 z-10 flex items-center gap-2 ${FLOAT_TOP}`}>
          <LanguageToggle />
          <ThemeToggle />
        </div>

        {/* Floating filter button, top-end, with active-filter count badge. */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label={t('list.filters')}
          className={`absolute end-3 z-10 ${FLOAT_TOP} flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-med shadow-md backdrop-blur transition-transform active:scale-95 dark:border-slate-700 dark:bg-slate-800/90`}
        >
          <FunnelIcon className="h-6 w-6" />
          {activeFilterCount > 0 && (
            <span className="absolute -end-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sunset px-1 text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/70 backdrop-blur-sm dark:bg-slate-950/70">
            <div
              className="h-10 w-10 animate-spin rounded-full border-4 border-med border-t-transparent"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t('common.loading')}</p>
          </div>
        )}

        {!loading && error && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 p-6 backdrop-blur-sm dark:bg-slate-950/80">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-lg dark:bg-slate-900">
              <p className="text-base font-bold text-coral">{t('common.error')}</p>
              <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">{error}</p>
              <button
                type="button"
                onClick={retry}
                className="mt-4 min-h-[44px] w-full rounded-xl bg-med font-bold text-white transition-transform active:scale-[0.98]"
              >
                {t('common.retry')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Pin bottom sheet */}
      {selectedPin && (
        <BottomSheet onClose={() => setSelectedPin(null)} closeLabel={t('common.back')}>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {pick(selectedPin.name_en, selectedPin.name_ar)}
          </h2>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <RatingStars value={selectedPin.avg_rating ?? 0} size="sm" />
            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {selectedPin.avg_rating !== null ? selectedPin.avg_rating.toFixed(1) : '—'}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              ({selectedPin.total_reviews} {t('detail.reviews_count')})
            </span>
          </div>

          <span
            className="mt-3 inline-flex items-center rounded-full px-3 py-1.5 text-xs font-bold text-white"
            style={{ backgroundColor: REGION_COLORS[selectedPin.region] }}
          >
            {t(`regions.${selectedPin.region}`)}
          </span>

          <Link
            to={`/beaches/${selectedPin.id}`}
            className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-sunset text-base font-bold text-white transition-transform active:scale-[0.98]"
          >
            {t('common.view_beach')}
          </Link>
        </BottomSheet>
      )}

      {/* Filter bottom sheet */}
      {filterOpen && (
        <BottomSheet onClose={() => setFilterOpen(false)} closeLabel={t('common.back')}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('list.filters')}</h2>
            <button
              type="button"
              onClick={clearFilters}
              className="flex min-h-[44px] items-center px-2 text-sm font-semibold text-med"
            >
              {t('list.clear')}
            </button>
          </div>

          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('list.region')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRegionFilter(null)}
              aria-pressed={regionFilter === null}
              className={`flex min-h-[44px] items-center rounded-full border px-4 text-sm font-semibold transition-colors ${
                regionFilter === null
                  ? 'border-med bg-med text-white'
                  : 'border-gray-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {t('list.all_regions')}
            </button>
            {REGIONS.map((region) => {
              const selected = regionFilter === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(selected ? null : region)}
                  aria-pressed={selected}
                  className={`flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                    selected
                      ? 'text-white'
                      : 'border-gray-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                  style={
                    selected
                      ? {
                          backgroundColor: REGION_COLORS[region],
                          borderColor: REGION_COLORS[region],
                        }
                      : undefined
                  }
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${selected ? 'bg-white' : ''}`}
                    style={selected ? undefined : { backgroundColor: REGION_COLORS[region] }}
                    aria-hidden="true"
                  />
                  {t(`regions.${region}`)}
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('list.min_rating')}
          </p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {RATING_OPTIONS.map((option) => {
              const selected = minRating === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMinRating(option)}
                  aria-pressed={selected}
                  className={`flex min-h-[44px] items-center justify-center rounded-xl border text-sm font-semibold transition-colors ${
                    selected
                      ? 'border-med bg-med text-white'
                      : 'border-gray-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {option === 0 ? t('list.all') : <span dir="ltr">{`${option}+`}</span>}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen(false)}
            className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-med text-base font-bold text-white transition-transform active:scale-[0.98]"
          >
            {t('list.apply')}
          </button>
        </BottomSheet>
      )}
    </>
  );
}
