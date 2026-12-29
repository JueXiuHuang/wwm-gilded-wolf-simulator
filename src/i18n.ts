export type Lang = 'zh' | 'en';

export type BiText = readonly [zh: string, en: string];

const STORAGE_KEY = 'heros_realm_lang';

function detectInitialLang(): Lang {
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('lang');
    if (q === 'en' || q === 'zh') return q;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // Ignore storage errors in sandboxed frames
  }
  return 'zh';
}

let currentLang: Lang = detectInitialLang();
const listeners = new Set<(lang: Lang) => void>();

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang) {
  if (currentLang === lang) return;
  currentLang = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  document.title =
    lang === 'en'
      ? "Gilded Wolf | Gilded Lament & Xiao Han — Hero's Realm Raid Trainer"
      : '白裳歿天狼｜離思賦・蕭翰 副本機制演練';
  listeners.forEach((fn) => fn(lang));
}

export function toggleLang(): Lang {
  const next: Lang = currentLang === 'zh' ? 'en' : 'zh';
  setLang(next);
  return next;
}

export function onLangChange(fn: (lang: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(zh: string, en: string): string {
  return currentLang === 'en' ? en : zh;
}

export function pick(pair: BiText): string {
  return currentLang === 'en' ? pair[1] : pair[0];
}
