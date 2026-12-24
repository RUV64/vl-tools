/**
 * Нормализация текста: типографика (кавычки, тире, многоточие), пробелы и
 * пустые строки. Функции чистые (`string → string`), тестируются без Obsidian.
 */

/** Прямые кавычки → русские «ёлочки» (чередование открывающей и закрывающей). */
export function smartQuotes(text: string): string {
    let open = true;
    return text.replace(/"/g, () => {
        const quote = open ? '«' : '»';
        open = !open;
        return quote;
    });
}

/** Тире и многоточие: `---` → `—`, `--` → `–`, `...` → `…`. */
export function smartDashes(text: string): string {
    return text.replace(/---/g, '—').replace(/--/g, '–').replace(/\.\.\./g, '…');
}

/** Убирает хвостовые пробелы, лишние пустые строки и пустое начало. */
export function normalizeSpaces(text: string): string {
    return text
        .split(/\r?\n/)
        .map((line) => line.replace(/[ \t]+$/g, ''))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/^\n+/, '');
}

/** Полная типографская чистка. */
export function typographer(text: string): string {
    return normalizeSpaces(smartDashes(smartQuotes(text)));
}
