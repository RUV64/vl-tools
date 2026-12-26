/**
 * Блочное форматирование строк выделения: заголовки и списки. Чистые функции
 * (`string → string`), тестируются без Obsidian. Применение — в `main.ts`
 * (через `transform`).
 */

/** Уровень заголовка: 1–6 или 0 (обычный текст). */
export type HeadingLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Вид списка. */
export type ListKind = 'bullet' | 'numbered' | 'checklist';

const HEADING_RE = /^\s{0,3}#{1,6}\s+/;

/** Префиксы существующей разметки списков (для снятия/переключения). */
const LIST_PREFIXES: RegExp[] = [
    /^\s{0,3}[-*+]\s+\[[ xX]\]\s+/,
    /^\s{0,3}[-*+]\s+/,
    /^\s{0,3}\d+\.\s+/,
];

/** Префикс для конкретного вида списка. */
const LIST_PREFIX: Record<ListKind, RegExp> = {
    bullet: /^\s{0,3}[-*+]\s+/,
    numbered: /^\s{0,3}\d+\.\s+/,
    checklist: /^\s{0,3}[-*+]\s+\[[ xX]\]\s+/,
};

/** Применяет функцию к каждой строке; пустые строки не трогает. */
function mapBodyLines(text: string, fn: (line: string, index: number) => string): string {
    let index = 0;
    return text
        .split('\n')
        .map((line) => (line.trim().length > 0 ? fn(line, index++) : line))
        .join('\n');
}

/** Первая непустая строка (или `null`). */
function firstBodyLine(text: string): string | null {
    for (const line of text.split('\n')) {
        if (line.trim().length > 0) return line;
    }
    return null;
}

/** Задаёт уровень заголовка каждой непустой строке (`0` — снять заголовок). */
export function applyHeading(text: string, level: HeadingLevel): string {
    return mapBodyLines(text, (line) => {
        const stripped = line.replace(HEADING_RE, '');
        return level === 0 ? stripped : `${'#'.repeat(level)} ${stripped}`;
    });
}

/** Активен ли уровень заголовка (для подсветки кнопки). */
export function isHeadingActive(text: string, level: HeadingLevel): boolean {
    const line = firstBodyLine(text);
    if (line === null) return false;
    if (level === 0) return !HEADING_RE.test(line);
    return new RegExp(`^\\s{0,3}#{${level}}\\s+`).test(line);
}

/** Маркер строки списка. */
function listMarker(kind: ListKind, index: number): string {
    switch (kind) {
        case 'numbered':
            return `${index + 1}. `;
        case 'checklist':
            return '- [ ] ';
        default:
            return '- ';
    }
}

/** Снимает любую разметку списка со строки. */
function stripListPrefix(line: string): string {
    for (const prefix of LIST_PREFIXES) {
        if (prefix.test(line)) return line.replace(prefix, '');
    }
    return line;
}

/**
 * Включает/выключает список: если все непустые строки уже размечены этим
 * видом — маркеры снимаются, иначе — ставятся (нумерация с 1).
 */
export function applyList(text: string, kind: ListKind): string {
    const body = text.split('\n').filter((line) => line.trim().length > 0);
    const already = body.length > 0 && body.every((line) => LIST_PREFIX[kind].test(line));
    return mapBodyLines(text, (line, index) => {
        const stripped = stripListPrefix(line);
        return already ? stripped : listMarker(kind, index) + stripped;
    });
}

/** Активен ли этот вид списка (для подсветки кнопки). */
export function isListActive(text: string, kind: ListKind): boolean {
    const line = firstBodyLine(text);
    return line !== null && LIST_PREFIX[kind].test(line);
}

/** Отступ (4 пробела) на уровень. */
const INDENT = '    ';

/** Увеличивает (`delta > 0`) или уменьшает (`delta < 0`) отступ строк. */
export function indentLines(text: string, delta: number): string {
    return text
        .split('\n')
        .map((line) => {
            if (line.trim().length === 0) return line;
            if (delta > 0) return INDENT.repeat(delta) + line;
            let out = line;
            for (let step = 0; step < -delta; step += 1) {
                if (out.startsWith('\t')) out = out.slice(1);
                else if (out.startsWith(INDENT)) out = out.slice(INDENT.length);
                else if (out.startsWith(' ')) out = out.replace(/^ {1,4}/, '');
                else break;
            }
            return out;
        })
        .join('\n');
}

/** Префикс цитаты. */
const QUOTE_RE = /^\s{0,3}>\s?/;

/**
 * Переключает цитату: если все непустые строки уже в цитате — снимает, иначе —
 * добавляет `> `.
 */
export function toggleQuote(text: string): string {
    const body = text.split('\n').filter((line) => line.trim().length > 0);
    const already = body.length > 0 && body.every((line) => QUOTE_RE.test(line));
    return text
        .split('\n')
        .map((line) => {
            if (line.trim().length === 0) return line;
            return already ? line.replace(QUOTE_RE, '') : `> ${line}`;
        })
        .join('\n');
}

/** Активна ли цитата (для подсветки кнопки). */
export function isQuoteActive(text: string): boolean {
    const line = firstBodyLine(text);
    return line !== null && QUOTE_RE.test(line);
}
