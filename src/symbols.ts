import symbolsData from './constants/symbols.json';

/** Формат вставки символа: «сырой» Unicode или HTML-запись. */
export type InsertFormat = 'unicode' | 'html';

/** Описание спецсимвола и вариантов его записи. */
export interface SpecialSymbol {
    /** Устойчивый идентификатор (для команд и меню). */
    id: string;
    /** Название для интерфейса. */
    label: string;
    /** Подпись с кодами символа. */
    hint: string;
    /** Символ как кодовая точка Unicode, если применимо. */
    unicode?: string;
    /** Символ в виде HTML-сущности или тега. */
    html: string;
}

/** Каталог поддерживаемых спецсимволов (`constants/symbols.json`). */
export const SPECIAL_SYMBOLS: SpecialSymbol[] = symbolsData;

/** Форматы, применимые к символу (для разрыва страницы — только HTML). */
export function availableFormats(symbol: SpecialSymbol): InsertFormat[] {
    return symbol.unicode === undefined ? ['html'] : ['unicode', 'html'];
}

/** Формат по умолчанию: Unicode, а для разрыва страницы — HTML. */
export function defaultFormat(symbol: SpecialSymbol): InsertFormat {
    return symbol.unicode === undefined ? 'html' : 'unicode';
}

/** Возвращает текст для вставки в выбранном формате. */
export function insertText(symbol: SpecialSymbol, format: InsertFormat): string {
    if (format === 'unicode' && symbol.unicode !== undefined) {
        return symbol.unicode;
    }
    return symbol.html;
}

/** Находит символ по идентификатору. */
export function findSymbol(id: string): SpecialSymbol | undefined {
    return SPECIAL_SYMBOLS.find((symbol) => symbol.id === id);
}

/** Открывающий тег запрета переноса. */
export const NO_BREAK_OPEN = '<nobr>';
/** Закрывающий тег запрета переноса. */
export const NO_BREAK_CLOSE = '</nobr>';

/**
 * Замены для очистки: спецсимволы и их HTML-записи превращаются в обычный
 * текст. Разрыв строки становится переводом строки, разрыв страницы и
 * невидимые служебные знаки (мягкий перенос, соединитель) удаляются.
 * Порядок важен: сначала обрабатываются HTML-записи.
 */
const CLEANUP_REPLACEMENTS: ReadonlyArray<readonly [string, string]> = [
    [NO_BREAK_OPEN, ''],
    [NO_BREAK_CLOSE, ''],
    ['<div style="page-break-after: always;"></div>', ''],
    ['<br>', '\n'],
    ['&nbsp;', ' '],
    ['&#8209;', '-'],
    ['&shy;', ''],
    ['&#8239;', ' '],
    ['&NoBreak;', ''],
    ['\u00A0', ' '],
    ['\u2011', '-'],
    ['\u00AD', ''],
    ['\u202F', ' '],
    ['\u2060', ''],
];

/** Оборачивает текст в тег запрета переноса. */
export function wrapNoBreak(text: string): string {
    return `${NO_BREAK_OPEN}${text}${NO_BREAK_CLOSE}`;
}

/**
 * Очищает текст от спецсимволов: заменяет неразрывные пробелы и переносы
 * обычными, а невидимые служебные знаки, теги запрета переноса и HTML-разрыв
 * страницы удаляет.
 */
export function cleanupSpecialSymbols(text: string): string {
    let result = text;
    for (const [from, to] of CLEANUP_REPLACEMENTS) {
        result = result.split(from).join(to);
    }
    return result;
}
