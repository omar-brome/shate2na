import type { ReactElement } from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';

function UmbrellaIcon({ className }: { className: string }) {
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
      <path d="M12 3a8.5 8.5 0 0 1 8.5 8.5h-17A8.5 8.5 0 0 1 12 3z" />
      <path d="M12 3c2.3 2.1 3.4 5.1 3.4 8.5M12 3C9.7 5.1 8.6 8.1 8.6 11.5" />
      <path d="M12 11.5V19a2 2 0 0 0 4 0" />
    </svg>
  );
}

function MapIcon({ className }: { className: string }) {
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
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" />
      <path d="M9 4v14" />
      <path d="M15 6v14" />
    </svg>
  );
}

function StarIcon({ className }: { className: string }) {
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
      <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6L12 16.9l-5.4 2.8 1-6-4.4-4.3 6.1-.9L12 3z" />
    </svg>
  );
}

interface Tab {
  to: string;
  labelKey: string;
  icon: (props: { className: string }) => ReactElement;
}

const TABS: Tab[] = [
  { to: '/beaches', labelKey: 'nav.beaches', icon: UmbrellaIcon },
  { to: '/map', labelKey: 'nav.map', icon: MapIcon },
  { to: '/top', labelKey: 'nav.top_rated', icon: StarIcon },
];

export function Navbar() {
  const { t } = useLanguage();

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-md">
        {TABS.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-med' : 'text-gray-400 dark:text-slate-400'
              }`
            }
          >
            <Icon className="h-6 w-6" />
            <span>{t(labelKey)}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default Navbar;
