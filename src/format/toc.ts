/**
 * Оглавление (TOC): извлечение заголовков и построение списка ссылок. Чистые
 * функции (`string → string`), тестируются без Obsidian.
 */

/** Заголовок документа. */
export interface Heading {
    level: number;
    text: string;
}

/** Извлекает заголовки Markdown (ATX: `# … ######`). */
export function extractHeadings(text: string): Heading[] {
    const out: Heading[] = [];
    for (const line of text.split('\n')) {
        const atx = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
        if (atx) out.push({ level: atx[1].length, text: atx[2].trim() });
    }
    return out;
}

/** Ссылка-анкер на заголовок (пробелы → `%20`). */
function anchor(text: string): string {
    return `#${text.replace(/ /g, '%20')}`;
}

/**
 * Строит Markdown-оглавление: вложенный список ссылок на заголовки, начиная с
 * указанного минимального уровня. Пустая строка, если заголовков нет.
 */
export function buildToc(text: string, minLevel = 1): string {
    const headings = extractHeadings(text).filter((heading) => heading.level >= minLevel);
    if (headings.length === 0) return '';
    const base = Math.min(...headings.map((heading) => heading.level));
    return headings
        .map((heading) => `${'  '.repeat(heading.level - base)}- [${heading.text}](${anchor(heading.text)})`)
        .join('\n');
}
