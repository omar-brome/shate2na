import { useEffect, useRef, useState } from 'react';
import {
  AMENITY_KEYS,
  REGION_COLORS,
  type Amenities,
  type BeachFilters,
  type Region,
} from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { AMENITY_LABEL_KEYS, AmenityIcon } from './AmenityBadge';

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  filters: BeachFilters;
  onApply: (f: BeachFilters) => void;
}

const REGIONS: Region[] = ['north', 'mount_lebanon', 'beirut', 'south'];

type FeeOption = 'free' | 'paid' | null;

const FEE_OPTIONS: { value: FeeOption; labelKey: string }[] = [
  { value: null, labelKey: 'list.all' },
  { value: 'free', labelKey: 'list.free' },
  { value: 'paid', labelKey: 'list.paid' },
];

export function FilterDrawer({ open, onClose, filters, onApply }: FilterDrawerProps) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState<BeachFilters>(filters);
  const wasOpen = useRef(false);

  // Re-seed the draft from the live filters only on the closed -> open transition,
  // so in-progress edits are never clobbered by parent re-renders.
  useEffect(() => {
    if (open && !wasOpen.current) {
      setDraft(filters);
    }
    wasOpen.current = open;
  }, [open, filters]);

  // Lock body scroll while the sheet is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const setRegion = (region: Region | null) => setDraft((d) => ({ ...d, region }));

  const setFee = (entrance_fee: FeeOption) => setDraft((d) => ({ ...d, entrance_fee }));

  const setMinRating = (min_rating: number) => setDraft((d) => ({ ...d, min_rating }));

  const toggleAmenity = (key: keyof Amenities) =>
    setDraft((d) => ({
      ...d,
      amenities: d.amenities.includes(key)
        ? d.amenities.filter((k) => k !== key)
        : [...d.amenities, key],
    }));

  const handleClear = () =>
    setDraft((d) => ({
      region: null,
      entrance_fee: null,
      min_rating: 0,
      amenities: [],
      search: d.search,
    }));

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Bottom sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('list.filters')}
        className={`absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl transition-transform duration-300 ease-out dark:bg-slate-900 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="sticky top-0 z-10 rounded-t-3xl bg-white pb-2 pt-3 dark:bg-slate-900">
          <div className="mx-auto h-1.5 w-12 rounded-full bg-gray-300 dark:bg-slate-600" aria-hidden="true" />
        </div>

        <div className="safe-bottom space-y-6 px-5 pb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100">{t('list.filters')}</h2>

          {/* Region */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-gray-500 dark:text-slate-400">{t('list.region')}</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRegion(null)}
                aria-pressed={draft.region === null}
                className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors ${
                  draft.region === null
                    ? 'border-med bg-med text-white'
                    : 'border-gray-300 bg-white text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t('list.all_regions')}
              </button>
              {REGIONS.map((region) => {
                const selected = draft.region === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setRegion(region)}
                    aria-pressed={selected}
                    className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors ${
                      selected
                        ? 'text-white'
                        : 'border-gray-300 bg-white text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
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
                    {t(`regions.${region}`)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Entrance fee */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-gray-500 dark:text-slate-400">{t('list.entrance_fee')}</h3>
            <div className="flex overflow-hidden rounded-xl border border-gray-300 dark:border-slate-700">
              {FEE_OPTIONS.map(({ value, labelKey }, index) => {
                const selected = draft.entrance_fee === value;
                return (
                  <button
                    key={labelKey}
                    type="button"
                    onClick={() => setFee(value)}
                    aria-pressed={selected}
                    className={`min-h-[44px] flex-1 text-sm font-medium transition-colors ${
                      selected
                        ? 'bg-med text-white'
                        : 'bg-white text-gray-600 dark:bg-slate-800 dark:text-slate-300'
                    } ${index > 0 ? 'border-s border-gray-300 dark:border-slate-700' : ''}`}
                  >
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Minimum rating */}
          <section>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-slate-400">{t('list.min_rating')}</h3>
              <span className="text-sm font-bold text-med">
                {draft.min_rating > 0 ? draft.min_rating.toFixed(1) : t('list.all')}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.5}
              value={draft.min_rating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label={t('list.min_rating')}
              className="h-11 w-full cursor-pointer accent-med dark:[color-scheme:dark]"
            />
          </section>

          {/* Amenities */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-gray-500 dark:text-slate-400">
              {t('list.amenities_label')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {AMENITY_KEYS.map((key) => {
                const checked = draft.amenities.includes(key);
                return (
                  <label
                    key={key}
                    className={`flex min-h-[48px] cursor-pointer select-none items-center gap-2.5 rounded-xl border px-3 transition-colors ${
                      checked
                        ? 'border-med bg-med/10 text-med-dark dark:border-med dark:bg-med/20 dark:text-med'
                        : 'border-gray-200 bg-white text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => toggleAmenity(key)}
                    />
                    <AmenityIcon
                      amenityKey={key}
                      className={`h-5 w-5 ${checked ? 'text-med' : 'text-gray-400 dark:text-slate-400'}`}
                    />
                    <span className="text-sm font-medium leading-tight">
                      {t(AMENITY_LABEL_KEYS[key])}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleClear}
              className="min-h-[48px] flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-600 transition-colors active:bg-gray-100 dark:border-slate-700 dark:text-slate-300 dark:active:bg-slate-800"
            >
              {t('list.clear')}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="min-h-[48px] flex-[2] rounded-xl bg-sunset text-sm font-semibold text-white shadow-md transition-transform active:scale-[0.98]"
            >
              {t('list.apply')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FilterDrawer;
