import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AMENITY_KEYS,
  REGION_COLORS,
  type MapPin,
  type Review,
  type ReviewPage,
} from '../types';
import { api, useFetch } from '../hooks/useAPI';
import { useLanguage } from '../hooks/useLanguage';
import RatingStars from '../components/RatingStars';
import CleanlinessBar from '../components/CleanlinessBar';
import CrowdIndicator from '../components/CrowdIndicator';
import AmenityBadge from '../components/AmenityBadge';
import ReviewCard from '../components/ReviewCard';
import BeachMap from '../components/BeachMap';
import { SkeletonDetail } from '../components/Skeletons';

const FEE_LABEL_KEYS = {
  free: 'detail.free',
  paid: 'detail.paid',
  unknown: 'detail.unknown',
} as const;

const FEE_TEXT_CLASSES = {
  free: 'text-seafoam',
  paid: 'text-sunset',
  unknown: 'text-gray-500',
} as const;

function BackArrowIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

function PencilIcon({ className }: { className: string }) {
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
      <path d="M17 3.5a2.47 2.47 0 0 1 3.5 3.5L7.5 20 3 21l1-4.5L17 3.5z" />
      <path d="M14.5 6l3.5 3.5" />
    </svg>
  );
}

function WaveFallbackIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 13c2.25 0 2.25-2 4.5-2s2.25 2 4.5 2 2.25-2 4.5-2 2.25 2 4.5 2" />
      <path d="M2 18c2.25 0 2.25-2 4.5-2s2.25 2 4.5 2 2.25-2 4.5-2 2.25 2 4.5 2" />
      <circle cx="17" cy="6" r="2.5" />
    </svg>
  );
}

export default function BeachDetail() {
  const { id } = useParams<{ id: string }>();
  const beachId = id ?? '';
  const navigate = useNavigate();
  const { t, pick } = useLanguage();

  const beachFetch = useFetch(() => api.getBeach(beachId), [beachId]);
  const beach = beachFetch.data;

  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [beachId]);

  // ---- Reviews: paginated, pages accumulate in local state ----
  const [page, setPage] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    setPage(1);
    setReviews([]);
  }, [beachId]);

  const reviewsFetch = useFetch(() => api.getReviews(beachId, page), [beachId, page]);

  // Append each fetched page exactly once (ref guard survives StrictMode re-runs).
  const appliedPageRef = useRef<ReviewPage | null>(null);
  useEffect(() => {
    const data = reviewsFetch.data;
    if (!data || appliedPageRef.current === data) return;
    appliedPageRef.current = data;
    setReviews((prev) => (data.page === 1 ? data.items : [...prev, ...data.items]));
  }, [reviewsFetch.data]);

  const hasMore = reviewsFetch.data?.has_more ?? false;
  const loadingMoreReviews = reviewsFetch.loading && page > 1;
  const loadingFirstReviews = reviewsFetch.loading && reviews.length === 0;
  const totalReviews = reviewsFetch.data?.total ?? beach?.stats.total_reviews ?? 0;

  const name = beach ? pick(beach.name_en, beach.name_ar) : '';
  const avgRating = beach?.stats.avg_overall_rating ?? null;
  const amenities = beach?.amenities ?? null;
  const activeAmenities = amenities ? AMENITY_KEYS.filter((key) => amenities[key]) : [];

  const mapPin: MapPin | null = beach
    ? {
        id: beach.id,
        name_en: beach.name_en,
        name_ar: beach.name_ar,
        region: beach.region,
        latitude: beach.latitude,
        longitude: beach.longitude,
        avg_rating: beach.stats.avg_overall_rating,
        total_reviews: beach.stats.total_reviews,
      }
    : null;

  return (
    <div className="relative mx-auto min-h-screen max-w-md bg-slate-50 pb-28 transition-colors dark:bg-slate-950">
      {/* Floating circular back button — overlays the cover photo */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        aria-label={t('common.back')}
        className="absolute start-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-md backdrop-blur transition-transform active:scale-90"
      >
        <BackArrowIcon className="h-5 w-5 rtl:rotate-180" />
      </button>

      {beachFetch.loading && <SkeletonDetail />}

      {!beachFetch.loading && beachFetch.error && (
        <div className="px-4 pt-24">
          <div
            role="alert"
            className="rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-none"
          >
            <p className="font-bold text-gray-900 dark:text-slate-100">{t('common.error')}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{beachFetch.error}</p>
            <button
              type="button"
              onClick={beachFetch.retry}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-med font-semibold text-white transition-colors active:bg-med-dark"
            >
              {t('common.retry')}
            </button>
          </div>
        </div>
      )}

      {!beachFetch.loading && !beachFetch.error && beach && (
        <>
          {/* ---- Cover photo with gradient scrim ---- */}
          <div className="relative h-64 w-full overflow-hidden">
            {imgFailed ? (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-med via-med to-seafoam">
                <WaveFallbackIcon className="h-16 w-16 text-white/40" />
              </div>
            ) : (
              <img
                src={beach.cover_image_url}
                alt={name}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            )}

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pb-4 pt-16">
              <h1 className="text-3xl font-extrabold leading-tight text-white drop-shadow-sm">
                {name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-1 text-xs font-semibold text-white shadow-sm"
                  style={{ backgroundColor: REGION_COLORS[beach.region] }}
                >
                  {t(`regions.${beach.region}`)}
                </span>
                <span
                  className={`rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold shadow-sm ${FEE_TEXT_CLASSES[beach.entrance_fee]}`}
                >
                  {t(FEE_LABEL_KEYS[beach.entrance_fee])}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-6 px-4 pt-5">
            {/* ---- Rating summary card ---- */}
            <section className="space-y-3.5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-none">
              <div className="flex items-center gap-2">
                <RatingStars value={avgRating ?? 0} size="md" />
                <span className="text-lg font-bold text-gray-900 dark:text-slate-100">
                  {avgRating !== null ? avgRating.toFixed(1) : '—'}
                </span>
                <span className="text-sm text-gray-400 dark:text-slate-400">
                  ({beach.stats.total_reviews} {t('detail.reviews_count')})
                </span>
              </div>

              <CleanlinessBar
                score={beach.stats.avg_cleanliness_score}
                label={t('detail.cleanliness')}
              />
              <CleanlinessBar
                score={beach.stats.avg_water_quality}
                label={t('detail.water_quality')}
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                  {t('detail.crowd_level')}
                </span>
                {beach.stats.most_common_crowd_level ? (
                  <CrowdIndicator level={beach.stats.most_common_crowd_level} />
                ) : (
                  <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">—</span>
                )}
              </div>
            </section>

            {/* ---- About ---- */}
            <section>
              <h2 className="mb-2 text-base font-bold text-gray-900 dark:text-slate-100">{t('detail.about')}</h2>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                {pick(beach.description_en, beach.description_ar)}
              </p>
            </section>

            {/* ---- Amenities ---- */}
            {activeAmenities.length > 0 && (
              <section>
                <h2 className="mb-2 text-base font-bold text-gray-900 dark:text-slate-100">
                  {t('detail.amenities')}
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {activeAmenities.map((key) => (
                    <AmenityBadge key={key} amenityKey={key} />
                  ))}
                </div>
              </section>
            )}

            {/* ---- Location ---- */}
            <section>
              <h2 className="mb-2 text-base font-bold text-gray-900 dark:text-slate-100">{t('detail.location')}</h2>
              <div className="overflow-hidden rounded-2xl border border-gray-100 shadow-sm dark:border-slate-700 dark:shadow-none">
                <BeachMap
                  center={[beach.latitude, beach.longitude]}
                  zoom={13}
                  pins={mapPin ? [mapPin] : []}
                  height="12rem"
                  cluster={false}
                />
              </div>
            </section>

            {/* ---- Reviews ---- */}
            <section>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-gray-900 dark:text-slate-100">{t('detail.reviews')}</h2>
                <span className="text-sm text-gray-400 dark:text-slate-400">
                  {totalReviews} {t('detail.reviews_count')}
                </span>
              </div>

              {loadingFirstReviews && (
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-28 animate-pulse rounded-2xl bg-gray-200 dark:bg-slate-700" />
                  <div className="h-28 animate-pulse rounded-2xl bg-gray-200 dark:bg-slate-700" />
                </div>
              )}

              {!reviewsFetch.loading && reviewsFetch.error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-none"
                >
                  <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{t('common.error')}</p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">{reviewsFetch.error}</p>
                  <button
                    type="button"
                    onClick={reviewsFetch.retry}
                    className="mt-4 min-h-[44px] w-full rounded-xl bg-med text-sm font-semibold text-white transition-colors active:bg-med-dark"
                  >
                    {t('common.retry')}
                  </button>
                </div>
              )}

              {!loadingFirstReviews && !reviewsFetch.error && reviews.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white/60 p-6 text-center dark:border-slate-700 dark:bg-slate-900/60">
                  <WaveFallbackIcon className="mx-auto h-10 w-10 text-med/30" />
                  <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">{t('detail.no_reviews')}</p>
                </div>
              )}

              {reviews.length > 0 && (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}

                  {hasMore && !reviewsFetch.error && (
                    <button
                      type="button"
                      onClick={() => setPage((p) => p + 1)}
                      disabled={reviewsFetch.loading}
                      className="min-h-[48px] w-full rounded-2xl border border-med/30 bg-white font-semibold text-med transition-colors active:bg-med/5 disabled:opacity-60 dark:border-med/40 dark:bg-slate-900 dark:active:bg-med/10"
                    >
                      {loadingMoreReviews ? t('common.loading') : t('detail.load_more')}
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* ---- Write-a-review FAB (sits above the bottom navbar) ---- */}
          <Link
            to={`/beaches/${beach.id}/review`}
            className="fixed bottom-24 end-4 z-30 flex min-h-[56px] items-center gap-2 rounded-full bg-sunset px-5 font-semibold text-white shadow-xl shadow-sunset/30 transition-transform active:scale-95"
          >
            <PencilIcon className="h-5 w-5" />
            <span>{t('write_review')}</span>
          </Link>
        </>
      )}
    </div>
  );
}
