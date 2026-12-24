/**
 * Умные действия по выделению: определить, что выделено, и предложить
 * подходящее преобразование.
 *
 * Функции чистые (`string → Suggestion[]`), тестируются без Obsidian.
 */

import { csvToTable, linesToTable } from './transform';

/** Предлагаемое действие: подпись и чистое преобразование выделения. */
export interface Suggestion {
    id: string;
    label: string;
    /** Короткая подсказка (что получится). */
    hint?: string;
    /** Преобразует выделение в готовый текст. */
    apply: (selection: string) => string;
}

const URL_RE = /^https?:\/\/\S+$/i;
const IMAGE_RE = /\.(?:png|jpe?g|gif|svg|webp|avif|bmp)(?:[?#].*)?$/i;
const LIST_RE = /^[ \t]*(?:[-*+]|\d+\.)[ \t]+\S/m;
const HEADING_RE = /^#{1,6}[ \t]+\S/m;
const CITATION_RE = /^[A-Za-z][\w.:-]*\d{4}[\w.-]*$/;

/** Однострочный текст без пробелов по краям (для URL/пути/ключа). */
function singleLine(text: string): string | null {
    const trimmed = text.trim();
    if (!trimmed || /\s/.test(trimmed)) return null;
    return trimmed;
}

/** Разделитель табличных данных, если строки согласованы (иначе `null`). */
export function detectDelimiter(text: string): string | null {
    const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    if (lines.length < 2) return null;

    const delimiters = ['\t', ';', ','];
    for (const delim of delimiters) {
        if (!lines[0].includes(delim)) continue;
        const counts = lines.map((line) => line.split(delim).length);
        if (counts[0] >= 2 && counts.every((count) => count === counts[0])) return delim;
    }
    return null;
}

/** Действия, подходящие выделенному тексту (в порядке убывания приоритета). */
export function suggestions(text: string): Suggestion[] {
    const out: Suggestion[] = [];
    const token = singleLine(text);

    if (token && URL_RE.test(token)) {
        out.push({
            id: 'url-autolink',
            label: 'Автоссылка',
            hint: '<url>',
            apply: (sel) => `<${sel.trim()}>`,
        });
        out.push({
            id: 'url-link',
            label: 'Ссылка',
            hint: '[текст](url)',
            apply: (sel) => `[${sel.trim()}](${sel.trim()})`,
        });
    }

    if (token && IMAGE_RE.test(token)) {
        out.push({
            id: 'image-figure',
            label: 'Вставить рисунок',
            hint: '```{figure}',
            apply: (sel) => `\n\`\`\`{figure} ${sel.trim()}\n:alt: \n:align: left\n\nПодпись рисунка.\n\`\`\`\n`,
        });
    }

    const delimiter = detectDelimiter(text);
    if (delimiter) {
        out.push({
            id: 'csv-table',
            label: 'Таблица из CSV',
            hint: `разделитель «${delimiter === '\t' ? 'таб' : delimiter}»`,
            apply: (sel) => csvToTable(sel, detectDelimiter(sel) ?? delimiter, false),
        });
    }

    if (HEADING_RE.test(text)) {
        out.push({
            id: 'heading-label',
            label: 'Метка раздела',
            hint: '{#sec:…}',
            apply: (sel) => `${sel.trimEnd()} {#sec:}`,
        });
    }

    if (LIST_RE.test(text)) {
        out.push({
            id: 'list-table',
            label: 'Список → таблица',
            hint: 'в 2 колонки',
            apply: (sel) =>
                linesToTable(
                    sel.replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+/gm, ''),
                    2,
                    false,
                ),
        });
    }

    if (token && CITATION_RE.test(token)) {
        out.push({
            id: 'citation',
            label: 'Оформить как {cite}',
            hint: '{cite}`…`',
            apply: (sel) => `{cite}\`${sel.trim()}\``,
        });
    }

    return out;
}

/** Действия для контекстного меню (не более `max`). */
export function menuSuggestions(text: string, max = 4): Suggestion[] {
    return suggestions(text).slice(0, max);
}
