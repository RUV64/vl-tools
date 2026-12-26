/**
 * Копирование выделения в разных формах: markdown / обычный текст / HTML /
 * инлайн-код.
 *
 * Функции чистые (`string → string`) — тестируются без Obsidian. Работа с
 * буфером обмена — в `main.ts`.
 */

import { t } from './i18n/core';

/** Форма, в которой текст кладётся в буфер. */
export type CopyFormat = 'markdown' | 'plain' | 'html' | 'inline-code';

/** Ключ i18n для формы копирования. */
const COPY_FORMAT_KEYS: Record<CopyFormat, string> = {
    markdown: 'copyFormats.markdown',
    plain: 'copyFormats.plain',
    html: 'copyFormats.html',
    'inline-code': 'copyFormats.inlineCode',
};

/** Название формы для интерфейса (локализовано). */
export function copyFormatLabel(format: CopyFormat): string {
    return t(COPY_FORMAT_KEYS[format]);
}

/** Экранирует HTML-спецсимволы (`&`, `<`, `>`) — для вставки «как HTML». */
export function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Снимает Markdown-разметку, оставляя читаемый обычный текст.
 *
 * Убирает обрамление код-блоков (содержимое сохраняется), разметку ссылок и
 * картинок, инлайн-код, выделения (`**`, `*`, `~~`, `==`), маркеры заголовков,
 * цитат и списков, HTML-теги и служебную VL-разметку.
 */
export function toPlainText(markdown: string): string {
    let text = markdown;

    // Строки-фенсы код-блоков (` ```js `) убираем вместе с переводом строки.
    text = text.replace(/^[ \t]{0,3}`{3,}[^\n]*\n?/gm, '');
    text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1'); // ![alt](url) → alt
    text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'); // [text](url) → text
    text = text.replace(/`([^`]*)`/g, '$1'); // `code` → code
    text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
    text = text.replace(/\*([^*]+)\*/g, '$1');
    text = text.replace(/~~([^~]+)~~/g, '$1');
    text = text.replace(/==([^=]+)==/g, '$1');
    text = text.replace(/^\s{0,3}#{1,6}\s+/gm, ''); // заголовки
    text = text.replace(/^\s{0,3}>\s?/gm, ''); // цитаты
    text = text.replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+/gm, ''); // списки
    text = text.replace(/<[^>]+>/g, ''); // HTML-теги

    return text.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Оборачивает текст в инлайн-код, подбирая длину обрамления так, чтобы
 * одиночные обратные кавычки внутри не разорвали код (по правилам Markdown).
 */
export function toInlineCode(text: string): string {
    const runs: string[] = text.match(/`+/g) ?? [];
    const longestRun = runs.reduce((max: number, run: string) => Math.max(max, run.length), 0);
    const fence = '`'.repeat(longestRun + 1);
    const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
    return `${fence}${pad}${text}${pad}${fence}`;
}

/** Готовит текст для буфера обмена в выбранной форме. */
export function formatCopy(text: string, format: CopyFormat): string {
    switch (format) {
        case 'plain':
            return toPlainText(text);
        case 'html':
            return escapeHtml(text);
        case 'inline-code':
            return toInlineCode(text);
        default:
            return text;
    }
}
