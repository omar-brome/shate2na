import { useLanguage } from '../hooks/useLanguage';

interface LanguageToggleProps {
  className?: string;
}

export function LanguageToggle({ className = '' }: LanguageToggleProps) {
  const { lang, toggle } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gray-200 bg-white/90 px-3 text-base font-bold text-med shadow-md backdrop-blur transition-transform active:scale-95 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 ${className}`}
    >
      {lang === 'en' ? 'ع' : 'EN'}
    </button>
  );
}

export default LanguageToggle;
