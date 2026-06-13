import { Link } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { dictionaries } from '../i18n';
import { api, useFetch } from '../hooks/useAPI';
import BeachCard from '../components/BeachCard';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { SkeletonCard } from '../components/Skeletons';

const REGIONS_COVERED = 4;

/**
 * Seamlessly looping wave path: the curve repeats every 1440 units and the
 * tangent at x=0 matches the tangent at x=1440, so translateX(-50%) on a
 * 200%-wide SVG loops without a visible jump.
 */
const WAVE_PATH =
  'M0,64 C360,112 360,16 720,64 C1080,112 1080,16 1440,64 ' +
  'C1800,112 1800,16 2160,64 C2520,112 2520,16 2880,64 L2880,120 L0,120 Z';

interface WaveLayerProps {
  /** Fill color of the wave layer. */
  fill: string;
  /** Tailwind height class, e.g. "h-16". */
  heightClass: string;
  /** Animation duration in seconds — slower for back layers. */
  duration: number;
  /** Layer opacity 0–1. */
  opacity: number;
}

function WaveLayer({ fill, heightClass, duration, opacity }: WaveLayerProps) {
  return (
    <svg
      viewBox="0 0 2880 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute bottom-0 left-0 w-[200%] ${heightClass}`}
      style={{
        animation: `home-wave-drift ${duration}s linear infinite`,
        opacity,
        willChange: 'transform',
      }}
    >
      <path d={WAVE_PATH} fill={fill} />
    </svg>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="animate-pulse rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-900">
          <div className="mx-auto h-7 w-12 rounded bg-gray-200 dark:bg-slate-700" />
          <div className="mx-auto mt-2 h-4 w-16 rounded bg-gray-200 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  );
}

interface StatCellProps {
  value: number;
  label: string;
}

function StatCell({ value, label }: StatCellProps) {
  return (
    <div className="rounded-2xl bg-white p-4 text-center shadow-sm dark:bg-slate-900">
      <div className="text-2xl font-extrabold text-med">{value}</div>
      <div className="mt-1 text-sm font-medium text-gray-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

export default function Home() {
  const { t } = useLanguage();
  const { theme } = useTheme();

  // The front hero wave blends into the page background below it, so its fill
  // tracks the active theme's page bg (slate-50 in light, slate-950 in dark).
  const blendWaveFill = theme === 'dark' ? '#020617' : '#f8fafc';

  const { data: beaches, loading, error, retry } = useFetch(
    () => api.getBeaches({ sort: 'rating' }),
    [],
  );

  const totalBeaches = beaches?.length ?? 0;
  const totalReviews =
    beaches?.reduce((sum, beach) => sum + beach.stats.total_reviews, 0) ?? 0;
  const featured = beaches?.slice(0, 5) ?? [];

  return (
    <div className="page-fade-in bg-slate-50 pb-24 transition-colors dark:bg-slate-950">
      {/* Keyframes for the layered hero waves (translateX loop). */}
      <style>{`
        @keyframes home-wave-drift {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
      `}</style>

      {/* ---------- Hero ---------- */}
      <section className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-med to-med-dark px-6 text-center">
        <div
          className="absolute end-4 z-20 flex items-center gap-2"
          style={{ top: 'calc(env(safe-area-inset-top) + 1rem)' }}
        >
          <ThemeToggle />
          <LanguageToggle />
        </div>

        {/* Soft sun glow, purely decorative */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 start-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-sand/25 blur-3xl rtl:translate-x-1/2"
        />

        <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
          <h1 className="flex flex-col items-center">
            <span lang="ar" dir="rtl" className="block text-6xl font-extrabold leading-tight text-white drop-shadow-md">
              {dictionaries.ar.app_name}
            </span>
            <span lang="en" dir="ltr" className="mt-1 block text-3xl font-bold tracking-widest text-sand">
              {dictionaries.en.app_name}
            </span>
          </h1>

          <p className="mt-4 max-w-xs text-lg font-medium text-white/90">{t('tagline')}</p>

          <div className="mt-10 flex w-full flex-col gap-3">
            <Link
              to="/beaches"
              className="flex min-h-[52px] w-full items-center justify-center rounded-full bg-sunset px-6 text-lg font-bold text-white shadow-lg transition-transform active:scale-95"
            >
              {t('explore_beaches')}
            </Link>
            <Link
              to="/map"
              className="flex min-h-[52px] w-full items-center justify-center rounded-full border-2 border-white/80 bg-white/10 px-6 text-lg font-bold text-white backdrop-blur transition-transform active:scale-95"
            >
              {t('open_map')}
            </Link>
          </div>
        </div>

        {/* Layered animated waves at the bottom of the hero */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 overflow-hidden">
          <WaveLayer fill="#ffffff" heightClass="h-24" duration={22} opacity={0.25} />
          <WaveLayer fill="#ffffff" heightClass="h-20" duration={15} opacity={0.4} />
          {/* Front wave matches the page background so the hero blends into the content below */}
          <WaveLayer fill={blendWaveFill} heightClass="h-14" duration={10} opacity={1} />
        </div>
      </section>

      {/* ---------- Quick stats ---------- */}
      <section className="mx-auto w-full max-w-2xl px-4 pt-6">
        {loading ? (
          <StatsSkeleton />
        ) : error ? null : (
          <div className="grid grid-cols-3 gap-3">
            <StatCell value={totalBeaches} label={t('home.stats_beaches')} />
            <StatCell value={totalReviews} label={t('home.stats_reviews')} />
            <StatCell value={REGIONS_COVERED} label={t('home.stats_regions')} />
          </div>
        )}
      </section>

      {/* ---------- Featured carousel ---------- */}
      <section className="mt-8">
        <h2 className="px-4 text-xl font-bold text-gray-900 dark:text-slate-100">{t('home.featured')}</h2>

        {loading ? (
          <div className="no-scrollbar mt-4 flex gap-4 overflow-x-auto px-4 pb-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-72 flex-none">
                <SkeletonCard />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mx-4 mt-4 rounded-2xl bg-white p-6 text-center shadow-sm dark:bg-slate-900">
            <p className="font-semibold text-gray-800 dark:text-slate-100">{t('common.error')}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-med px-8 font-semibold text-white transition-transform active:scale-95"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <div className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
            {featured.map((beach) => (
              <div key={beach.id} className="w-72 flex-none snap-center">
                <BeachCard beach={beach} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
