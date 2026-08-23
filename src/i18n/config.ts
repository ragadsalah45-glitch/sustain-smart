import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./locales/en";
import { ar } from "./locales/ar";

export const LANG_STORAGE_KEY = "sustainiq_lang";

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: "en", // deterministic for SSR; stored preference is applied after hydration
    fallbackLng: "en",
    supportedLngs: ["en", "ar"],
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });
}

export function applyDirection(lang: string) {
  if (typeof document === "undefined") return;
  const dir = lang === "ar" ? "rtl" : "ltr";
  document.documentElement.setAttribute("dir", dir);
  document.documentElement.setAttribute("lang", lang);
}

export function getStoredLanguage(): "en" | "ar" {
  if (typeof localStorage === "undefined") return "en";
  return localStorage.getItem(LANG_STORAGE_KEY) === "ar" ? "ar" : "en";
}

export function setLanguage(lang: "en" | "ar") {
  if (typeof localStorage !== "undefined") localStorage.setItem(LANG_STORAGE_KEY, lang);
  i18n.changeLanguage(lang);
  applyDirection(lang);
}

export default i18n;
