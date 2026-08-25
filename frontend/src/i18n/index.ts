// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** i18next 初始化：中英文；语言偏好持久化于 localStorage。 */

import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import en from "./locales/en";
import zh from "./locales/zh";
import { I18N_STORAGE_KEY, normalizeAppLanguage } from "./storage";

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      zh: { translation: zh },
    },
    fallbackLng: "zh",
    supportedLngs: ["en", "zh"],
    nonExplicitSupportedLngs: true,
    load: "languageOnly",
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: I18N_STORAGE_KEY,
      caches: ["localStorage"],
      convertDetectedLanguage: (lng) => normalizeAppLanguage(lng),
    },
  });

i18n.on("languageChanged", (lng) => {
  const lang = normalizeAppLanguage(lng);
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
  localStorage.setItem(I18N_STORAGE_KEY, lang);
});

document.documentElement.lang = normalizeAppLanguage(i18n.language) === "zh" ? "zh-Hans" : "en";

export default i18n;
