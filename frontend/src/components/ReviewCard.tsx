import type { Review } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import RatingStars from './RatingStars';
import CrowdIndicator from './CrowdIndicator';

interface ReviewCardProps {
  review: Review;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const { t, lang, pick } = useLanguage();

  // Prefer the comment in the active language, fall back to whichever exists.
  const comment = pick(
    review.comment_en ?? review.comment_ar ?? '',
    review.comment_ar ?? review.comment_en ?? '',
  );

  const visitDate = new Date(review.visit_date).toLocaleDateString(
    lang === 'ar' ? 'ar-LB' : 'en-GB',
    { year: 'numeric', month: 'long', day: 'numeric' },
  );

  return (
    <article className="space-y-2.5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-gray-900 dark:text-slate-100">{review.display_name}</p>
          <p className="text-xs text-gray-400 dark:text-slate-400">{visitDate}</p>
        </div>
        <RatingStars value={review.overall_rating} size="sm" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 dark:bg-slate-800">
          <CrowdIndicator level={review.crowd_level} />
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-slate-800 dark:text-slate-300">
          {t('detail.cleanliness')}
          <span className="font-bold text-gray-800 dark:text-slate-100">{review.cleanliness_score}/5</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-slate-800 dark:text-slate-300">
          {t('detail.water_quality')}
          <span className="font-bold text-gray-800 dark:text-slate-100">{review.water_quality}/5</span>
        </span>
      </div>

      {comment && (
        <p className="text-sm leading-relaxed text-gray-700 dark:text-slate-300" dir="auto">
          {comment}
        </p>
      )}
    </article>
  );
}

export default ReviewCard;
