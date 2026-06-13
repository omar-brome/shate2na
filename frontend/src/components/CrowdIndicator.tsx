import { CROWD_COLORS, type CrowdLevel } from '../types';
import { useLanguage } from '../hooks/useLanguage';

interface CrowdIndicatorProps {
  level: CrowdLevel | null;
  showLabel?: boolean;
}

export function CrowdIndicator({ level, showLabel = true }: CrowdIndicatorProps) {
  const { t } = useLanguage();

  if (!level) return null;

  const label = t(`crowd_levels.${level}`);

  return (
    <span className="inline-flex items-center gap-1.5" title={showLabel ? undefined : label}>
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: CROWD_COLORS[level] }}
        aria-hidden="true"
      />
      {showLabel ? (
        <span className="text-sm font-medium text-gray-600 dark:text-slate-300">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}

export default CrowdIndicator;
