/**
 * Ядро локализации (без Obsidian): словари, `t()`, выбор локали по коду языка.
 *
 * Схема — как в `rutypograph-ob`/`vl-spell`: строки в `locales/{ru,en}.json`
 * (плоские ключи через точку), JSON импортируется и компилируется в бандл.
 * `index.ts` добавляет определение языка Obsidian (`getLanguage`).
 */
import ruBundled from '../../locales/ru.json';
import enBundled from '../../locales/en.json';

/** Поддерживаемые локали. */
export type Locale = 'ru' | 'en';

/** Настройка «Язык интерфейса»: `auto` — по языку Obsidian/системы. */
export type LanguageSetting = 'auto' | Locale;

/** Тип ключа локализации — выводится из `ru.json`. */
export type MessageKey = keyof typeof ruBundled;

/** Плоский словарь: ключ (с точками) → строка (с плейсхолдерами `{name}`). */
type Dictionary = Record<string, string>;

/** Только собственные ключи: не путать `t('toString')` с методом Object.prototype. */
function hasOwn(object: object, key: PropertyKey): boolean {
    return Object.prototype.hasOwnProperty.call(object, key);
}

/** Бандл-версии локалей — всегда в `main.js` (импортированы из JSON). */
const bundled: Record<Locale, Dictionary> = { ru: ruBundled, en: enBundled };

/** Рабочие словари (независимая копия бандл-версий). */
const messages: Record<Locale, Dictionary> = { ...bundled };

/** Текущая локаль. До `setLocale()` — `en` (safe default). */
let currentLocale: Locale = 'en';

/** Код языка Obsidian → наша локаль. */
const STORED_LOCALE_MAP: Record<string, Locale> = { ru: 'ru', en: 'en' };

/** Префиксы `navigator.language`, однозначно определяющие локаль. */
const NAV_LOCALE_PREFIXES: ReadonlyArray<readonly [string, Locale]> = [
    ['ru', 'ru'],
    ['en', 'en'],
];

/** Устанавливает текущую локаль (с защитой от повреждённых данных). */
export function setLocale(locale: Locale): void {
    currentLocale = hasOwn(messages, locale) ? locale : 'en';
}

/** Текущая локаль (для отладки/тестов). */
export function getLocale(): Locale {
    return currentLocale;
}

/** Нативное название языка — для выпадающего списка в настройках. */
export function nativeName(locale: Locale): string {
    return { ru: 'Русский', en: 'English' }[locale];
}

/**
 * Возвращает строку для ключа на текущем языке.
 *
 * Приоритет: текущая локаль → `en` → сам ключ. Интерполяция `{name}`.
 */
export function t(key: string, params?: Record<string, string | number>): string {
    const dict = messages[currentLocale] ?? messages.en;
    const template = hasOwn(dict, key)
        ? dict[key]
        : hasOwn(messages.en, key)
            ? messages.en[key]
            : key;
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (_: string, k: string) => {
        const value = params[k];
        return value !== undefined ? String(value) : `{${k}}`;
    });
}

/** Локаль по коду языка Obsidian (`ru`, `en`, `zh-CN`…) или `null`. */
export function localeFromLanguageTag(tag: string): Locale | null {
    const stored = tag.toLowerCase().replace(/_/g, '-');
    return hasOwn(STORED_LOCALE_MAP, stored) ? STORED_LOCALE_MAP[stored] : null;
}

/** Локаль по `navigator.language` (например, `ru-RU`) или `null`. */
export function localeFromNavigator(nav: string): Locale | null {
    const normalized = nav.toLowerCase().replace(/_/g, '-');
    for (const [prefix, locale] of NAV_LOCALE_PREFIXES) {
        if (normalized.startsWith(prefix)) return locale;
    }
    return null;
}
