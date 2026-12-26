/**
 * Каталог вставок `vl-tools`: **спецсимволы** (+ свои) и сниппеты.
 *
 * VL-конструкции (директивы, роли, метки, подстановки, контейнеры) вынесены в
 * рендерер `vl-markdown` (`src/author/`) — там знание диалекта.
 *
 * Данные, а не код. Шаблоны содержат маркеры `${cursor}` и `${sel}`.
 */

import { insertText, SPECIAL_SYMBOLS, type InsertFormat } from './symbols';

/** Вид вставки: спецсимвол, инлайн-конструкция или блочная. */
export type InsertKind = 'symbol' | 'inline' | 'block';

/** Описание вставки в каталоге. */
export interface Insertable {
    id: string;
    /** Категория для группировки в палитре. */
    category: string;
    /** Название для интерфейса. */
    label: string;
    /** Подпись с кодами/синтаксисом. */
    hint?: string;
    kind: InsertKind;
    /** Текст-шаблон; `${cursor}` — позиция курсора после вставки. */
    template?: string;
    /** Обёртка выделения; `${sel}` — выделенный текст. */
    wrap?: string;
}

/** Категория спецсимволов. */
export const SYMBOL_CATEGORY = 'Спецсимволы';

/** Спецсимволы как вставки каталога (в заданном формате). */
export function symbolInsertables(format: InsertFormat = 'unicode'): Insertable[] {
    return SPECIAL_SYMBOLS.map((symbol) => ({
        id: `symbol:${symbol.id}`,
        category: SYMBOL_CATEGORY,
        label: symbol.label,
        hint: symbol.hint,
        kind: 'symbol' as const,
        template: insertText(symbol, format),
    }));
}

/** Пользовательский символ (расширение каталога). */
export interface CustomSymbol {
    id: string;
    label: string;
    text: string;
}

/** Свои символы как вставки каталога. */
export function customSymbolInsertables(symbols: CustomSymbol[]): Insertable[] {
    return symbols.map((symbol) => ({
        id: `custom:${symbol.id}`,
        category: 'Свои символы',
        label: symbol.label,
        hint: symbol.text,
        kind: 'symbol' as const,
        template: symbol.text,
    }));
}

/** Проверяет и очищает список своих символов. */
export function parseCustomSymbols(raw: unknown): CustomSymbol[] {
    if (!Array.isArray(raw)) return [];
    const out: CustomSymbol[] = [];
    for (const value of raw) {
        if (!value || typeof value !== 'object') continue;
        const item = value as Record<string, unknown>;
        const text = String(item.text ?? '');
        if (!text) continue;
        out.push({
            id: String(item.id ?? `custom-${out.length}`),
            label: String(item.label ?? '').trim() || text,
            text,
        });
    }
    return out;
}

/** Все встроенные вставки `vl-tools` (спецсимволы в формате). */
export function allInsertables(format: InsertFormat = 'unicode'): Insertable[] {
    return symbolInsertables(format);
}

/** Отбор вставок по подстроке (метка/категория/подсказка). */
export function filterInsertables(query: string, items: Insertable[] = allInsertables()): Insertable[] {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
        `${item.label} ${item.category} ${item.hint ?? ''}`.toLowerCase().includes(q),
    );
}

/** Фильтр по категории (`''` — все). Работает для любых элементов с `category`. */
export function filterByCategory<T extends { category: string }>(items: T[], category: string): T[] {
    return category ? items.filter((item) => item.category === category) : items;
}

/**
 * Готовит текст для вставки и позицию курсора (относительно начала вставки).
 *
 * Для обёртки (`wrap`) текст обрамляет выделение; для шаблона подставляются
 * `${sel}` (выделение) и `${cursor}` (позиция курсора).
 */
export function applyInsertable(
    item: Insertable,
    selection: string,
): { text: string; cursorOffset: number } {
    const expand = (chunk: string): string => chunk.split('${sel}').join(selection);

    if (item.wrap) {
        const marker = '${sel}';
        const at = item.wrap.indexOf(marker);
        const prefix = at === -1 ? item.wrap : item.wrap.slice(0, at);
        const suffix = at === -1 ? '' : item.wrap.slice(at + marker.length);
        return { text: `${prefix}${selection}${suffix}`, cursorOffset: prefix.length };
    }

    const template = item.template ?? '';
    const marker = '${cursor}';
    const at = template.indexOf(marker);
    const before = at === -1 ? template : template.slice(0, at);
    const after = at === -1 ? '' : template.slice(at + marker.length);
    const textBefore = expand(before);
    return { text: textBefore + expand(after), cursorOffset: textBefore.length };
}

/**
 * Однострочное превью результата вставки для палитры: подставляет пример
 * (выделение или слово «текст»), сворачивает переводы строк в `⏎` и обрезает.
 */
export function previewText(item: Insertable, selection: string, maxLength = 60): string {
    const sample = selection || 'текст';
    const oneLine = applyInsertable(item, sample).text.replace(/\n/g, '⏎');
    return oneLine.length > maxLength ? `${oneLine.slice(0, maxLength - 1)}…` : oneLine;
}
