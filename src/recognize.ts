/**
 * Умные действия по выделению (общие, не VL): URL, CSV/TSV, список.
 * VL-действия (`{figure}`, `{cite}`, метка) — в `vl-markdown` (`src/author/`).
 *
 * Функции чистые (`string → Suggestion[]`), тестируются без Obsidian.
 */

import { t } from './i18n/core';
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
const LIST_RE = /^[ \t]*(?:[-*+]|\d+\.)[ \t]+\S/m;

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
            label: t('recognize.urlAutolink'),
            hint: t('recognize.urlAutolink.hint'),
            apply: (sel) => `<${sel.trim()}>`,
        });
        out.push({
            id: 'url-link',
            label: t('recognize.urlLink'),
            hint: t('recognize.urlLink.hint'),
            apply: (sel) => `[${sel.trim()}](${sel.trim()})`,
        });
    }

    const delimiter = detectDelimiter(text);
    if (delimiter) {
        out.push({
            id: 'csv-table',
            label: t('recognize.csvTable'),
            hint: t('recognize.csvTable.hint', { delimiter: delimiter === '\t' ? t('recognize.tab') : delimiter }),
            apply: (sel) => csvToTable(sel, detectDelimiter(sel) ?? delimiter, false),
        });
    }

    if (LIST_RE.test(text)) {
        out.push({
            id: 'list-table',
            label: t('recognize.listTable'),
            hint: t('recognize.listTable.hint'),
            apply: (sel) =>
                linesToTable(
                    sel.replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+/gm, ''),
                    2,
                    false,
                ),
        });
    }

    return out;
}

/** Действия для контекстного меню (не более `max`). */
export function menuSuggestions(text: string, max = 4): Suggestion[] {
    return suggestions(text).slice(0, max);
}
