interface RatingStarsProps {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onChange?: (v: number) => void;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-3.5 h-3.5',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
};

const STAR_PATH =
  'M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.35l-5.8 3.05 1.1-6.47L2.6 9.35l6.5-.95L12 2.5z';

function Star({ className, outline = false }: { className: string; outline?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`block max-w-none ${className}`}
      fill={outline ? 'none' : 'currentColor'}
      stroke={outline ? 'currentColor' : 'none'}
      strokeWidth={outline ? 1.5 : 0}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

export function RatingStars({ value, size = 'md', interactive = false, onChange }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, Number.isFinite(value) ? value : 0));
  const sizeCls = SIZE_CLASSES[size];

  if (interactive) {
    return (
      <div className="flex" role="radiogroup" aria-label={clamped.toFixed(1)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={Math.round(clamped) === i}
            aria-label={String(i)}
            onClick={() => onChange?.(i)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-transform active:scale-90"
          >
            <Star
              className={`h-9 w-9 transition-colors ${
                clamped >= i ? 'text-amber-400' : 'text-gray-300 dark:text-slate-600'
              }`}
            />
          </button>
        ))}
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={clamped.toFixed(1)}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, clamped - (i - 1)));
        return (
          <span key={i} className={`relative shrink-0 ${sizeCls}`}>
            <Star className={`${sizeCls} text-gray-300 dark:text-slate-600`} />
            <span
              className="absolute inset-y-0 start-0 overflow-hidden"
              style={{ width: `${fill * 100}%` }}
            >
              <Star className={`${sizeCls} text-amber-400`} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default RatingStars;
