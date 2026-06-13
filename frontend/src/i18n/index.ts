import en from './en';
import ar from './ar';

export type Lang = 'en' | 'ar';

export type Dictionary = typeof en;

export const dictionaries: Record<Lang, Dictionary> = { en, ar };
