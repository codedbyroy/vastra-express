'use client';

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { t as translate, type Language, type TranslationKey } from '@/lib/i18n';

type LanguageContextValue = { lang: Language; toggleLang: () => void; t: (key: TranslationKey) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);
let currentLanguage: Language = 'hi';
const listeners = new Set<() => void>();
function readLanguage(): Language {
  try {
    const stored = localStorage.getItem('lang');
    if (stored === 'en' || stored === 'hi') currentLanguage = stored;
  } catch { /* Keep the in-memory choice. */ }
  return currentLanguage;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => { listeners.delete(listener); window.removeEventListener('storage', listener); };
}
function toggleLang() {
  currentLanguage = readLanguage() === 'hi' ? 'en' : 'hi';
  try { localStorage.setItem('lang', currentLanguage); } catch { /* Keep the in-memory choice. */ }
  listeners.forEach(listener => listener());
}
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLanguage, () => 'hi' as Language);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <LanguageContext.Provider value={{ lang, toggleLang, t: key => translate(lang, key) }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}
