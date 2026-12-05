import { databaseState, persistPreference } from './databaseState';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { translations } from './translations';

export type Language = 'tr' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Always default to 'tr' as requested: Türkçe first, English second.
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = databaseState.getItem('eximera_lang');
    return (saved === 'en' || saved === 'tr') ? saved : 'tr';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    // Persist directly to SQLite without queueing a deferred save, so the
    // "SQLite veritabanına kaydediliyor…" banner never flashes on a
    // language switch. The local state updates immediately regardless.
    void persistPreference('eximera_lang', lang).catch(() => {});
    document.documentElement.lang = lang;
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = (text: string): string => {
    if (language === 'tr') {
      return translations[text] ?? text;
    }
    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
