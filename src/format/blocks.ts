/**
 * Вставка блочных элементов: чистые генераторы разметки (`string → string`).
 * Применение к редактору — в `main.ts` (`insertText`).
 */

/** Горизонтальная линия (разрыв). */
export function horizontalRule(): string {
    return '\n---\n';
}

/** Блок кода с содержимым выделения и необязательным языком. */
export function codeBlock(selection: string, language = ''): string {
    return `\`\`\`${language}\n${selection}\n\`\`\``;
}

/** Сноска-заглушка. */
export function footnote(): string {
    return '[^1]';
}

/** Ссылка вокруг выделения (иначе — с плейсхолдером). */
export function link(selection: string): string {
    return `[${selection || 'текст'}](url)`;
}

/** Изображение вокруг подписи (иначе — с плейсхолдером). */
export function image(selection: string): string {
    return `![${selection || 'alt'}](url)`;
}

/** Дата в формате `YYYY-MM-DD`. */
export function dateStamp(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/** Блок формулы (`$$`) с содержимым выделения. */
export function mathBlock(selection: string): string {
    return `$$\n${selection}\n$$`;
}

/** Выноска (callout) с содержимым выделения. */
export function calloutBlock(selection: string): string {
    const text = selection.trim();
    if (!text) return '> [!note] ';
    const lines = text.split('\n');
    return [`> [!note] ${lines[0]}`, ...lines.slice(1).map((line) => `> ${line}`)].join('\n');
}

/** Текущее время `HH:MM`. */
export function timeStamp(date: Date = new Date()): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/** Пустая Markdown-таблица: пустой заголовок + строка-разделитель + `rows` строк. */
export function emptyTable(columns = 2, rows = 2): string {
    const emptyRow = `| ${Array.from({ length: columns }, () => '').join(' | ')} |`;
    const separator = `| ${Array.from({ length: columns }, () => '---').join(' | ')} |`;
    return [emptyRow, separator, ...Array.from({ length: rows }, () => emptyRow)].join('\n');
}
