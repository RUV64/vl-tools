/**
 * Локализация: ядро (`./core`) + определение языка Obsidian/системы.
 *
 * Все строки — из `locales/{ru,en}.json` (см. `./core`). Здесь —
 * `detectLocale` (через `getLanguage()` и `navigator.language`) и `resolveLocale`.
 */
import { getLanguage } from 'obsidian';
import {
    localeFromLanguageTag,
    localeFromNavigator,
    type LanguageSetting,
    type Locale,
} from './core';

export * from './core';

/**
 * Определяет язык системы.
 *
 * Приоритет: `getLanguage()` (язык интерфейса Obsidian) → `navigator.language`
 * → `'en'`. Может вызываться вне приложения (тесты) — тогда `'en'`.
 */
export function detectLocale(): Locale {
    try {
        const locale = localeFromLanguageTag(getLanguage());
        if (locale) return locale;
    } catch { /* вне приложения — идём к navigator */ }

    try {
        const nav = (typeof navigator === 'undefined' ? '' : navigator.language) || 'en';
        const locale = localeFromNavigator(nav);
        if (locale) return locale;
    } catch { /* ignore */ }

    return 'en';
}

/** Преобразует настройку в конкретную локаль (`auto` → `detectLocale()`). */
export function resolveLocale(setting: LanguageSetting): Locale {
    return setting === 'auto' ? detectLocale() : setting;
}
