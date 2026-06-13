import type { ReactElement } from 'react';
import type { Amenities } from '../types';
import { useLanguage } from '../hooks/useLanguage';

interface AmenityBadgeProps {
  amenityKey: keyof Amenities;
  compact?: boolean;
}

/** i18n label key for each amenity field. */
export const AMENITY_LABEL_KEYS: Record<keyof Amenities, string> = {
  has_parking: 'amenities.parking',
  has_showers: 'amenities.showers',
  has_toilets: 'amenities.toilets',
  has_restaurants: 'amenities.restaurants',
  has_cafes: 'amenities.cafes',
  has_sun_beds: 'amenities.sun_beds',
  has_water_sports: 'amenities.water_sports',
  has_lifeguard: 'amenities.lifeguard',
  is_pet_friendly: 'amenities.pet_friendly',
  is_family_friendly: 'amenities.family_friendly',
};

interface StrokeIconProps {
  className: string;
  children: ReactElement | ReactElement[];
}

function StrokeIcon({ className, children }: StrokeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`block shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS: Record<keyof Amenities, (className: string) => ReactElement> = {
  has_parking: (cls) => (
    <StrokeIcon className={cls}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 16.5v-9h2.6a2.7 2.7 0 0 1 0 5.4H10" />
    </StrokeIcon>
  ),
  has_showers: (cls) => (
    <StrokeIcon className={cls}>
      <path d="M8 8V7a4 4 0 0 1 8 0v1" />
      <path d="M7 8h10" />
      <path d="M8 11.5V13M12 11.5v2M16 11.5V13M9.5 16.5V18M14.5 16.5V18M12 17.5v2" />
    </StrokeIcon>
  ),
  has_toilets: (cls) => (
    <StrokeIcon className={cls}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fill="currentColor"
        stroke="none"
      >
        WC
      </text>
    </StrokeIcon>
  ),
  has_restaurants: (cls) => (
    <StrokeIcon className={cls}>
      <path d="M7 3v4a2 2 0 0 0 2 2 2 2 0 0 0 2-2V3" />
      <path d="M9 3v6" />
      <path d="M9 9v12" />
      <path d="M17 21V3c-2 2.2-3 4.8-3 7a3 3 0 0 0 3 3" />
    </StrokeIcon>
  ),
  has_cafes: (cls) => (
    <StrokeIcon className={cls}>
      <path d="M4 9h12v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9z" />
      <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M8 3.5v2M12 3.5v2" />
    </StrokeIcon>
  ),
  has_sun_beds: (cls) => (
    <StrokeIcon className={cls}>
      <path d="M3 15h18" />
      <path d="M4 15l3.5-7 5 4.5" />
      <path d="M6.5 15v4M18.5 15v4" />
      <circle cx="18" cy="6" r="2.2" />
    </StrokeIcon>
  ),
  has_water_sports: (cls) => (
    <StrokeIcon className={cls}>
      <path d="M3 9.5c2.25 0 2.25-2 4.5-2s2.25 2 4.5 2 2.25-2 4.5-2 2.25 2 4.5 2" />
      <path d="M3 15.5c2.25 0 2.25-2 4.5-2s2.25 2 4.5 2 2.25-2 4.5-2 2.25 2 4.5 2" />
    </StrokeIcon>
  ),
  has_lifeguard: (cls) => (
    <StrokeIcon className={cls}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5" />
    </StrokeIcon>
  ),
  is_pet_friendly: (cls) => (
    <svg viewBox="0 0 24 24" className={`block shrink-0 ${cls}`} fill="currentColor" aria-hidden="true">
      <circle cx="6.5" cy="10.5" r="1.9" />
      <circle cx="10" cy="7.5" r="1.9" />
      <circle cx="14" cy="7.5" r="1.9" />
      <circle cx="17.5" cy="10.5" r="1.9" />
      <path d="M12 11c-2.8 0-5 2.2-5 4.3 0 1.7 1.3 2.9 2.8 2.9 1 0 1.6-.5 2.2-.5s1.2.5 2.2.5c1.5 0 2.8-1.2 2.8-2.9 0-2.1-2.2-4.3-5-4.3z" />
    </svg>
  ),
  is_family_friendly: (cls) => (
    <StrokeIcon className={cls}>
      <circle cx="8.5" cy="6.5" r="2.5" />
      <path d="M4.5 20v-4.5a4 4 0 0 1 8 0V20" />
      <circle cx="16.5" cy="9.5" r="2" />
      <path d="M13.8 20v-3a2.7 2.7 0 0 1 5.4 0v3" />
    </StrokeIcon>
  ),
};

/** Bare amenity icon — exported so other components (e.g. FilterDrawer) can reuse it. */
export function AmenityIcon({
  amenityKey,
  className = 'w-5 h-5',
}: {
  amenityKey: keyof Amenities;
  className?: string;
}) {
  return ICONS[amenityKey](className);
}

export function AmenityBadge({ amenityKey, compact = false }: AmenityBadgeProps) {
  const { t } = useLanguage();
  const label = t(AMENITY_LABEL_KEYS[amenityKey]);

  if (compact) {
    return (
      <span
        title={label}
        role="img"
        aria-label={label}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-med/10 text-med dark:bg-med/20"
      >
        <AmenityIcon amenityKey={amenityKey} className="h-4 w-4" />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-med/10 px-3 py-1.5 text-sm font-medium text-med-dark dark:bg-med/20 dark:text-med">
      <AmenityIcon amenityKey={amenityKey} className="h-[18px] w-[18px]" />
      <span>{label}</span>
    </span>
  );
}

export default AmenityBadge;
