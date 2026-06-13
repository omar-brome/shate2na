import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api, useFetch } from '../hooks/useAPI';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import RatingStars from '../components/RatingStars';
import {
  CROWD_COLORS,
  CROWD_LEVELS,
  type CrowdLevel,
  type ReviewCreate,
} from '../types';

/* ---------- helpers ---------- */

function todayISO(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function fireConfetti(): void {
  const colors = ['#0077B6', '#F77F00', '#52B788', '#F4E1C1', '#48CAE4'];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 }, colors });
  window.setTimeout(() => {
    confetti({ particleCount: 45, spread: 110, origin: { y: 0.4 }, scalar: 0.8, colors });
  }, 300);
}

/* ---------- inline icons (stroke-based, inherit currentColor) ---------- */

const ICON_TRASH = (
  <>
    <path d="M3 6h18" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </>
);

const ICON_WIND = (
  <>
    <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
    <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
    <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
  </>
);

const ICON_DROPLET = (
  <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />
);

const ICON_SPARKLE = (
  <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
);

const ICON_SPARKLES = (
  <>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    <path d="M20 3v4" />
    <path d="M22 5h-4" />
    <path d="M4 17v2" />
    <path d="M6 18H2" />
  </>
);

const ICON_WAVE = (
  <>
    <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
    <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
    <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
  </>
);

/** dirty → clean: trash, dust, droplet, sparkle, sparkles */
const CLEANLINESS_ICONS: ReactNode[] = [
  ICON_TRASH,
  ICON_WIND,
  ICON_DROPLET,
  ICON_SPARKLE,
  ICON_SPARKLES,
];

const WATER_ICONS: ReactNode[] = [ICON_WAVE, ICON_WAVE, ICON_WAVE, ICON_WAVE, ICON_WAVE];

/** score 1 (bad) → 5 (good): coral → seafoam */
const CLEANLINESS_COLORS = ['#E63946', '#F77F00', '#F2C14E', '#8AC926', '#52B788'];
/** score 1 → 5: shallow → deep Mediterranean blue */
const WATER_COLORS = ['#90E0EF', '#48CAE4', '#00B4D8', '#0096C7', '#0077B6'];

const INACTIVE_COLOR = '#CBD5E1';
/** Inactive icon track color on dark surfaces — slate-600, dimmer than the
 *  near-white light-mode value so unselected score icons read as "off". */
const INACTIVE_COLOR_DARK = '#475569';

/** The `.wave-divider-white` CSS rule paints a wave filled with slate-50
 *  (#f8fafc) to blend the med header into the light page body. On dark the page
 *  body is slate-950, so override the wave fill to match (#020617). The CSS file
 *  is owned by the infra agent, so this is gated inline via useTheme(). */
const WAVE_DIVIDER_DARK_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 120' preserveAspectRatio='none'%3E%3Cpath d='M0,60 C150,110 350,10 600,60 C850,110 1050,10 1200,60 L1200,120 L0,120 Z' fill='%23020617'/%3E%3C/svg%3E\")";

/* ---------- tappable 1–5 icon row ---------- */

interface ScoreRowProps {
  value: number;
  onChange: (v: number) => void;
  icons: ReactNode[];
  colors: string[];
  ariaLabel: string;
  /** Color for unselected icons; varies by theme so they stay visible on dark. */
  inactiveColor: string;
}

function ScoreRow({ value, onChange, icons, colors, ariaLabel, inactiveColor }: ScoreRowProps) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label={ariaLabel}>
      {[1, 2, 3, 4, 5].map((i) => {
        const active = value >= i;
        const selected = value === i;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={String(i)}
            onClick={() => onChange(i)}
            className={`flex min-h-[48px] min-w-[44px] flex-1 items-center justify-center rounded-xl transition-all duration-150 active:scale-90 ${
              selected ? 'scale-110' : ''
            }`}
            style={{
              color: active ? colors[i - 1] : inactiveColor,
              backgroundColor: selected ? `${colors[i - 1]}1f` : 'transparent',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icons[i - 1]}
            </svg>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- page ---------- */

export function SubmitReview() {
  const { id } = useParams<{ id: string }>();
  const beachId = id ?? '';
  const { lang, t, pick } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const inactiveScoreColor = isDark ? INACTIVE_COLOR_DARK : INACTIVE_COLOR;

  const today = useRef(todayISO()).current;

  // Beach fetched only for the name header — a failure must not block the form.
  const { data: beach, loading: beachLoading } = useFetch(
    () => api.getBeach(beachId),
    [beachId],
  );

  // form state
  const [displayName, setDisplayName] = useState('');
  const [visitDate, setVisitDate] = useState(today);
  const [overallRating, setOverallRating] = useState(0);
  const [cleanliness, setCleanliness] = useState(3);
  const [waterQuality, setWaterQuality] = useState(3);
  const [crowdLevel, setCrowdLevel] = useState<CrowdLevel>('moderate');
  const [comment, setComment] = useState('');

  // flow state
  const [nameError, setNameError] = useState(false);
  const [ratingError, setRatingError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);

  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = displayName.trim();
    const nameOk = trimmedName.length >= 2;
    const ratingOk = overallRating >= 1;
    setNameError(!nameOk);
    setRatingError(!ratingOk);
    if (!nameOk || !ratingOk) return;

    const trimmedComment = comment.trim();
    const payload: ReviewCreate = {
      beach_id: beachId,
      display_name: trimmedName,
      overall_rating: overallRating,
      cleanliness_score: cleanliness,
      crowd_level: crowdLevel,
      water_quality: waterQuality,
      comment_en: lang === 'en' && trimmedComment !== '' ? trimmedComment : null,
      comment_ar: lang === 'ar' && trimmedComment !== '' ? trimmedComment : null,
      visit_date: visitDate || today,
    };

    // Optimistic: flip to the success screen immediately, post in flight.
    setFailed(false);
    setSubmitting(true);
    setSubmitted(true);
    fireConfetti();
    window.scrollTo({ top: 0 });

    api
      .postReview(payload)
      .then(() => {
        if (mountedRef.current) setSubmitting(false);
      })
      .catch(() => {
        if (!mountedRef.current) return;
        // Roll back: return to the form with all values intact + error banner.
        setSubmitting(false);
        setSubmitted(false);
        setFailed(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
  };

  /* ----- success screen ----- */
  if (submitted) {
    return (
      <div className="page-fade-in safe-bottom flex min-h-[100dvh] flex-col items-center justify-center bg-slate-50 px-6 pb-28 text-center transition-colors dark:bg-slate-950">
        <div className="relative">
          <span className="text-8xl" role="img" aria-hidden="true">
            🏖️
          </span>
          <span className="absolute -bottom-1 -end-2 flex h-12 w-12 items-center justify-center rounded-full bg-seafoam shadow-lg">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </span>
        </div>
        <h1 className="mt-6 text-3xl font-bold text-med-dark dark:text-med">{t('review.success_title')}</h1>
        <p className="mt-2 max-w-xs text-slate-600 dark:text-slate-300">{t('review.success_message')}</p>
        <Link
          to={`/beaches/${beachId}`}
          className="mt-8 flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-xl bg-sunset px-6 font-semibold text-white shadow-lg transition-transform active:scale-95"
        >
          {t('review.back_to_beach')}
        </Link>
      </div>
    );
  }

  /* ----- form ----- */
  const inputCls =
    'w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-800 placeholder:text-slate-400 focus:border-med focus:outline-none focus:ring-2 focus:ring-med/30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400';
  const labelCls = 'mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300';

  return (
    <div className="page-fade-in safe-bottom min-h-screen bg-slate-50 pb-28 transition-colors dark:bg-slate-950">
      {/* header */}
      <header className="safe-top bg-med px-4 pb-5 pt-4 text-white dark:bg-med-dark">
        <Link
          to={`/beaches/${beachId}`}
          className="-ms-2 inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-xl px-2 text-sm font-medium text-white/90 transition-colors active:bg-white/10"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 rtl:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {t('common.back')}
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{t('review.title')}</h1>
        {beachLoading ? (
          <div className="mt-2 h-5 w-44 animate-pulse rounded-full bg-white/30" aria-hidden="true" />
        ) : beach ? (
          <p className="mt-1 text-base text-white/90">{pick(beach.name_en, beach.name_ar)}</p>
        ) : null}
      </header>
      <div
        className="wave-divider-white -mt-px bg-med dark:bg-med-dark"
        style={isDark ? { backgroundImage: WAVE_DIVIDER_DARK_BG } : undefined}
        aria-hidden="true"
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-6 px-4 pt-2">
        {/* failure banner */}
        {failed && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm font-medium text-coral"
          >
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 h-5 w-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4" />
              <path d="M12 16h.01" />
            </svg>
            {t('review.error_failed')}
          </div>
        )}

        {/* display name */}
        <div>
          <label htmlFor="display_name" className={labelCls}>
            {t('review.display_name')}
          </label>
          <input
            id="display_name"
            type="text"
            value={displayName}
            maxLength={40}
            autoComplete="name"
            placeholder={t('review.display_name_placeholder')}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (nameError && e.target.value.trim().length >= 2) setNameError(false);
            }}
            className={`${inputCls} ${nameError ? 'border-coral ring-2 ring-coral/30' : ''}`}
            aria-invalid={nameError}
          />
          {nameError && (
            <p className="mt-1.5 text-sm font-medium text-coral">
              {t('review.error_name_required')}
            </p>
          )}
        </div>

        {/* visit date */}
        <div>
          <label htmlFor="visit_date" className={labelCls}>
            {t('review.visit_date')}
          </label>
          <input
            id="visit_date"
            type="date"
            value={visitDate}
            max={today}
            onChange={(e) => setVisitDate(e.target.value)}
            className={inputCls}
          />
        </div>

        {/* overall rating */}
        <div>
          <span className={labelCls}>{t('review.overall_rating')}</span>
          <RatingStars
            value={overallRating}
            size="lg"
            interactive
            onChange={(v) => {
              setOverallRating(v);
              setRatingError(false);
            }}
          />
          {ratingError && (
            <p className="mt-1.5 text-sm font-medium text-coral">
              {t('review.error_rating_required')}
            </p>
          )}
        </div>

        {/* cleanliness */}
        <div>
          <span className={labelCls}>{t('review.cleanliness')}</span>
          <ScoreRow
            value={cleanliness}
            onChange={setCleanliness}
            icons={CLEANLINESS_ICONS}
            colors={CLEANLINESS_COLORS}
            ariaLabel={t('review.cleanliness')}
            inactiveColor={inactiveScoreColor}
          />
        </div>

        {/* water quality */}
        <div>
          <span className={labelCls}>{t('review.water_quality')}</span>
          <ScoreRow
            value={waterQuality}
            onChange={setWaterQuality}
            icons={WATER_ICONS}
            colors={WATER_COLORS}
            ariaLabel={t('review.water_quality')}
            inactiveColor={inactiveScoreColor}
          />
        </div>

        {/* crowd level */}
        <div>
          <span className={labelCls}>{t('review.crowd_level')}</span>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={t('review.crowd_level')}>
            {CROWD_LEVELS.map((level) => {
              const selected = crowdLevel === level;
              const color = CROWD_COLORS[level];
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCrowdLevel(level)}
                  className={`min-h-[48px] rounded-xl border-2 px-1 text-[11px] font-semibold leading-tight transition-all duration-150 active:scale-95 ${
                    selected ? 'text-white shadow-md' : ''
                  }`}
                  style={
                    selected
                      ? { backgroundColor: color, borderColor: color }
                      : { borderColor: color, color, backgroundColor: `${color}14` }
                  }
                >
                  {t(`crowd_levels.${level}`)}
                </button>
              );
            })}
          </div>
        </div>

        {/* comment */}
        <div>
          <label htmlFor="comment" className={labelCls}>
            {t('review.comment')}
          </label>
          <textarea
            id="comment"
            value={comment}
            rows={4}
            maxLength={1000}
            placeholder={t('review.comment_placeholder')}
            onChange={(e) => setComment(e.target.value)}
            className={`${inputCls} resize-y`}
          />
        </div>

        {/* submit */}
        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sunset px-6 text-lg font-bold text-white shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? t('review.submitting') : t('review.submit')}
        </button>
      </form>
    </div>
  );
}

export default SubmitReview;
