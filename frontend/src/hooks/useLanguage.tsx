import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { dictionaries, type Lang } from '../i18n';

type Dir = 'ltr' | 'rtl';

interface LanguageContextValue {
  lang: Lang;
  dir: Dir;
  toggle: () => void;
  t: (path: string) => string;
  pick: (en: string, ar: string) => string;
}

const STORAGE_KEY = 'shate2na-lang';

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'ar') return stored;
  } catch {
    // localStorage unavailable (private mode etc.) — fall through to default
  }
  return 'en';
}

/** Resolve a dot-path like "crowd_levels.empty" inside a nested dictionary. */
function resolve(dict: unknown, path: string): string | undefined {
  let node: unknown = dict;
  for (const part of path.split('.')) {
    if (node !== null && typeof node === 'object' && part in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readStoredLang);

  const dir: Dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // persistence is best-effort
    }
  }, [lang, dir]);

  const toggle = useCallback(() => {
    setLang((current) => (current === 'en' ? 'ar' : 'en'));
  }, []);

  const t = useCallback(
    (path: string): string =>
      resolve(dictionaries[lang], path) ?? resolve(dictionaries.en, path) ?? path,
    [lang],
  );

  const pick = useCallback(
    (en: string, ar: string): string => (lang === 'ar' ? ar : en),
    [lang],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, dir, toggle, t, pick }),
    [lang, dir, toggle, t, pick],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a <LanguageProvider>');
  }
  return ctx;
}
