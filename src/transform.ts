/**
 * Трансформеры выделения: чистые функции `string → string` (тестируются без
 * Obsidian). Используются командами «Преобразовать».
 */

import { buildTable } from './table';

/** Делит строку по разделителю, не разрывая значения в кавычках. */
function splitDelimited(line: string, delim: string): string[] {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inQuotes) {
            if (ch === '"') {
                if (line[i + 1] === '"') {
                    current += '"';
                    i++;
                    continue;
                }
                inQuotes = false;
                continue;
            }
            current += ch;
            continue;
        }
        if (ch === '"' && current.trim() === '') {
            current = '';
            inQuotes = true;
            continue;
        }
        if (line.startsWith(delim, i)) {
            out.push(current);
            current = '';
            i += delim.length - 1;
            continue;
        }
        current += ch;
    }
    out.push(current);
    return out.map((cell) => cell.trim());
}

/** CSV/TSV → Markdown-таблица (значения в кавычках не разрываются). */
export function csvToTable(text: string, delim = ',', hasHeader = false): string {
    const rows = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => splitDelimited(line, delim));
    if (rows.length === 0) return '';

    const columns = Math.max(1, ...rows.map((row) => row.length));
    const flat = rows.flatMap((row) => [...row, ...new Array<string>(columns - row.length).fill('')]);
    return buildTable(flat, { columns, hasHeader });
}

/** Список строк → таблица (каждая строка — ячейка). */
export function linesToTable(text: string, columns = 2, hasHeader = false): string {
    const cells = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    if (cells.length === 0) return '';
    return buildTable(cells, { columns, hasHeader });
}

/** Экранирует символы Markdown. */
export function escapeMarkdown(text: string): string {
    return text.replace(/([\\`*_{}[\]()#+\-.!|])/g, '\\$1');
}

/** Снимает экранирование Markdown. */
export function unescapeMarkdown(text: string): string {
    return text.replace(/\\([\\`*_{}[\]()#+\-.!|])/g, '$1');
}

/** Снимает служебную VL-разметку: метки/атрибуты/блок-ссылки, роли `{role}`…``. */
export function stripVlMarkup(text: string): string {
    return text
        .replace(/\{#[\p{L}\p{N}_:-]+[^}\n]*\}/gu, '') // `{#id}` / `{#kind:label}` + `.class`
        .replace(/\{-?\}/g, '') // `{-}`
        .replace(/^\s*\([\p{L}][\p{L}\p{N}_.:-]*\)=\s*$/gmu, '') // `(label)=` строкой
        .replace(/\s\^[\p{L}\p{N}][\p{L}\p{N}-]*\s*$/gmu, '') // `^block-id`
        .replace(/\{[a-zA-Z]+(?::[a-zA-Z]+)?\}\`([^\`\n]+)\`/g, '$1'); // `{role}`target`` → target
}
