interface CleanlinessBarProps {
  score: number | null;
  label?: string;
}

const SEAFOAM = '#52B788';
const AMBER = '#F2C14E';
const CORAL = '#E63946';

export function CleanlinessBar({ score, label }: CleanlinessBarProps) {
  const hasScore = score !== null && Number.isFinite(score);
  const clamped = score === null || !Number.isFinite(score) ? 0 : Math.max(0, Math.min(5, score));
  const pct = (clamped / 5) * 100;
  const color = clamped >= 3.5 ? SEAFOAM : clamped >= 2.5 ? AMBER : CORAL;

  return (
    <div className="w-full">
      {label && (
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-gray-500 dark:text-slate-400">{label}</span>
          <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">
            {hasScore ? clamped.toFixed(1) : '—'}
          </span>
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={hasScore ? clamped : undefined}
        aria-label={label}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%`, backgroundColor: hasScore ? color : 'transparent' }}
        />
      </div>
    </div>
  );
}

export default CleanlinessBar;
