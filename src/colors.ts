/**
 * Цвет редакционного примечания.
 *
 * Цвет **выводится детерминированно из имени автора** (совпадает на всех
 * компьютерах без синхронизации), но может быть **переопределён** записью в
 * vault-глобальном конфиге (`config.ts`). Новому автору цвет назначается из
 * палитры и записывается в конфиг (см. `assignAuthorColor`).
 *
 * Функции чистые (`string → string`), тестируются без Obsidian.
 */

/** Цвет примечания по умолчанию (автор не задан). */
export const DEFAULT_REVIEW_COLOR = '#e93147';

/** Палитра для автоназначения новым авторам. */
export const AUTHOR_PALETTE = [
    '#e93147',
    '#086ddd',
    '#00a17a',
    '#d97706',
    '#8b5cf6',
    '#0891b2',
    '#db2777',
    '#65a30d',
];

/**
 * Цвет по имени автора: переопределение из vault-конфига, иначе —
 * детерминированно из имени (совпадает на всех компьютерах без настройки).
 */
export function colorForAuthor(author: string, overrides: Record<string, string> = {}): string {
    const name = author.trim();
    const override = overrides[name];
    if (override) return override;
    if (!name) return DEFAULT_REVIEW_COLOR;

    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue} 65% 45%)`;
}

/**
 * Назначает цвет автору, если его ещё нет в карте: первый свободный из палитры
 * (или детерминированный, если палитра исчерпана). Возвращает цвет.
 */
export function assignAuthorColor(author: string, mapping: Record<string, string>): string {
    const name = author.trim();
    if (!name) return '';
    const existing = mapping[name];
    if (existing) return existing;

    const used = new Set(Object.values(mapping));
    const next = AUTHOR_PALETTE.find((color) => !used.has(color)) ?? colorForAuthor(name);
    mapping[name] = next;
    return next;
}
