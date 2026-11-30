/*
 * Docs language (Indonesian / English).
 * Translatable text is written as { id: '...', en: '...' }; plain strings are used as-is in both languages.
 */
import { createContext, useContext, useEffect, useState } from 'react';

export const LANGS = ['id', 'en'];
const STORAGE_KEY = 'essential-docs-lang';
const LangContext = createContext({ lang: 'en', setLang: () => {} });

function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {
    // storage unavailable (private mode, etc.)
  }
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(initialLang);
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

/** Returns { lang, setLang, t }, where t(value) picks the text for the current language. */
export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  const t = (value) => (value && typeof value === 'object' && !Array.isArray(value) && 'en' in value ? value[lang] : value);
  return { lang, setLang, t };
}
