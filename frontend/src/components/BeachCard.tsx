import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AMENITY_KEYS, REGION_COLORS, type Beach } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import RatingStars from './RatingStars';
import CrowdIndicator from './CrowdIndicator';
import CleanlinessBar from './CleanlinessBar';
import AmenityBadge from './AmenityBadge';

interface BeachCardProps {
  beach: Beach;
}

const FEE_LABEL_KEYS = {
  free: 'detail.free',
  paid: 'detail.paid',
  unknown: 'detail.unknown',
} as const;

const FEE_TEXT_CLASSES = {
  free: 'text-seafoam',
  paid: 'text-sunset',
  unknown: 'text-gray-500 dark:text-slate-300',
} as const;

export function BeachCard({ beach }: BeachCardProps) {
  const { t, pick } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);

  const name = pick(beach.name_en, beach.name_ar);
  const amenities = beach.amenities;
  const topAmenities = amenities ? AMENITY_KEYS.filter((key) => amenities[key]).slice(0, 3) : [];
  const rating = beach.stats.avg_overall_rating;

  return (
    <Link
      to={`/beaches/${beach.id}`}
      className="block overflow-hidden rounded-2xl bg-white shadow-md transition-transform active:scale-[0.98] dark:bg-slate-900"
    >
      <div className="relative h-44">
        {imgFailed ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-med via-med to-seafoam">
            <svg
              viewBox="0 0 24 24"
              className="h-12 w-12 text-white/40"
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
          </div>
        ) : (
          <img
            src={beach.cover_image_url}
            alt={name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        )}

        <span
          className="absolute start-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold text-white shadow-sm"
          style={{ backgroundColor: REGION_COLORS[beach.region] }}
        >
          {t(`regions.${beach.region}`)}
        </span>

        <span
          className={`absolute end-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold shadow-sm dark:bg-slate-800/95 ${FEE_TEXT_CLASSES[beach.entrance_fee]}`}
        >
          {t(FEE_LABEL_KEYS[beach.entrance_fee])}
        </span>
      </div>

      <div className="space-y-2.5 p-4">
        <h3 className="text-lg font-bold leading-snug text-gray-900 dark:text-slate-100">{name}</h3>

        <div className="flex items-center gap-2">
          <RatingStars value={rating ?? 0} size="sm" />
          <span className="text-sm font-semibold text-gray-700 dark:text-slate-300">
            {rating !== null ? rating.toFixed(1) : '—'}
          </span>
          <span className="text-sm text-gray-400 dark:text-slate-400">({beach.stats.total_reviews})</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <CrowdIndicator level={beach.stats.most_common_crowd_level} />
          {topAmenities.length > 0 && (
            <span className="flex items-center gap-1.5">
              {topAmenities.map((key) => (
                <AmenityBadge key={key} amenityKey={key} compact />
              ))}
            </span>
          )}
        </div>

        <CleanlinessBar score={beach.stats.avg_cleanliness_score} label={t('detail.cleanliness')} />
      </div>
    </Link>
  );
}

export default BeachCard;
