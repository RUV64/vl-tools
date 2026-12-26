/** Настройки построения таблицы, которые пользователь задаёт в диалоге. */
export interface TableOptions {
    /** Число колонок в таблице. */
    columns: number;
    /** Считать ли первую строку заголовком таблицы. */
    hasHeader: boolean;
}

/** Полные параметры преобразования: настройки таблицы плюс разбор входа. */
export interface ConversionOptions extends TableOptions {
    /** Разделитель значений во входном тексте (по умолчанию — знак абзаца). */
    separator: string;
}

/**
 * Делит строку на значения по разделителю, не разрывая значения в кавычках.
 * Парная кавычка внутри значения экранируется удвоением (`""`).
 */
function splitBySeparator(line: string, separator: string): string[] {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    let i = 0;

    while (i < line.length) {
        const char = line[i];

        if (inQuotes) {
            if (char === '"') {
                if (line[i + 1] === '"') {
                    current += '"';
                    i += 2;
                    continue;
                }
                inQuotes = false;
                i += 1;
                continue;
            }
            current += char;
            i += 1;
            continue;
        }

        if (char === '"' && current.trim() === '') {
            current = '';
            inQuotes = true;
            i += 1;
            continue;
        }

        if (line.startsWith(separator, i)) {
            cells.push(current);
            current = '';
            i += separator.length;
            continue;
        }

        current += char;
        i += 1;
    }

    cells.push(current);
    return cells;
}

/**
 * Разбирает выделенный текст в непустые ячейки.
 *
 * При разделителе-знаке абзаца (`\n`) каждая строка становится отдельной
 * ячейкой. При любом другом разделителе строка делится на значения, причём
 * значения в кавычках не разрываются и попадают в ячейку целиком.
 */
export function parseCells(text: string, separator: string = '\n'): string[] {
    if (!separator || separator === '\n') {
        return text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.length > 0);
    }

    return text
        .split(/\r?\n/)
        .flatMap((line) => splitBySeparator(line, separator))
        .map((cell) => cell.trim())
        .filter((cell) => cell.length > 0);
}

/** Экранирует символы, которые ломают разметку Markdown-таблицы. */
function escapeCell(cell: string): string {
    return cell.replace(/\|/g, '\\|');
}

/**
 * Собирает Markdown-таблицу из списка ячеек.
 *
 * Ячейки раскладываются последовательно: слева направо внутри строки
 * и сверху вниз по строкам. Если заголовков нет, добавляется пустая
 * строка заголовка, потому что этого требует синтаксис Markdown.
 */
export function buildTable(cells: string[], options: TableOptions): string {
    const columns = Math.max(1, Math.floor(options.columns));
    const rows = Math.max(1, Math.ceil(cells.length / columns));

    const grid: string[][] = Array.from({ length: rows }, () =>
        Array.from({ length: columns }, () => ''),
    );

    cells.forEach((cell, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        grid[row][column] = escapeCell(cell);
    });

    const formatRow = (row: string[]): string => `| ${row.join(' | ')} |`;
    const separator = `| ${Array.from({ length: columns }, () => '---').join(' | ')} |`;

    if (!options.hasHeader) {
        // Markdown-таблица обязана иметь строку заголовка — оставляем её пустой.
        const emptyHeader = Array.from({ length: columns }, () => '');
        return [formatRow(emptyHeader), separator, ...grid.map(formatRow)].join('\n');
    }

    const [headerRow, ...bodyRows] = grid;
    return [formatRow(headerRow), separator, ...bodyRows.map(formatRow)].join('\n');
}

/** Оборачивает блок пустыми строками сверху и снизу. */
export function surroundWithBlankLines(block: string): string {
    return `\n${block}\n`;
}

/** Ячейка строки-разделителя Markdown-таблицы: `---`, `:--`, `--:`, `:-:`. */
const SEPARATOR_CELL = /^:?-+:?$/;

/** Разбивает строку таблицы на ячейки, учитывая экранирование `\|`. */
function splitRow(line: string): string[] {
    const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    const placeholder = '\u0000';
    return body
        .replace(/\\\|/g, placeholder)
        .split('|')
        .map((cell) => cell.split(placeholder).join('|').trim());
}

/** Является ли строка строкой-разделителем (например, `| --- | :--: |`). */
function isSeparatorRow(cells: string[]): boolean {
    return cells.length > 0 && cells.every((cell) => SEPARATOR_CELL.test(cell));
}

/** Разбирает текст Markdown-таблицы в массив строк с ячейками. */
export function parseTable(text: string): string[][] {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.includes('|'))
        .map(splitRow);
}

/**
 * Обратное преобразование: разбирает Markdown-таблицу и возвращает ячейки
 * по одной на строку, слева направо и сверху вниз.
 *
 * Пустая строка заголовка (заглушка, которую добавляет {@link buildTable}
 * при выключенных заголовках) отбрасывается, а пустые ячейки в конце
 * (дополнение последней строки) не выводятся.
 */
export function tableToLines(text: string): string[] {
    const rows = parseTable(text);
    if (rows.length === 0) return [];

    const separatorIndex = rows.findIndex(isSeparatorRow);
    const headerRows = separatorIndex === -1 ? [] : rows.slice(0, separatorIndex);
    const bodyRows = separatorIndex === -1 ? rows : rows.slice(separatorIndex + 1);

    const width = Math.max(...rows.map((row) => row.length));
    const pad = (row: string[]): string[] => [
        ...row,
        ...Array.from({ length: Math.max(0, width - row.length) }, () => ''),
    ];

    const headerCells = headerRows.flatMap(pad);
    const bodyCells = bodyRows.flatMap(pad);

    // Пустая строка заголовка — заглушка из прямой конвертации, её не выводим.
    const hasHeader = headerCells.some((cell) => cell.length > 0);
    const cells = hasHeader ? [...headerCells, ...bodyCells] : bodyCells;

    while (cells.length > 0 && cells[cells.length - 1].length === 0) {
        cells.pop();
    }
    return cells;
}
