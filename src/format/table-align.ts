/**
 * Выравнивание столбцов Markdown-таблицы. Чистая функция (`string → string`).
 */
import { parseTable } from '../table';

/** Выравнивание столбцов. */
export type TableAlign = 'left' | 'center' | 'right';

/** Ячейка строки-разделителя для выравнивания. */
const CELL: Record<TableAlign, string> = {
    left: ':---',
    center: ':--:',
    right: '---:',
};

/**
 * Выравнивает все столбцы таблицы (перезаписывает строку-разделитель).
 * Если таблица не распознана — возвращает текст без изменений.
 */
export function alignTable(text: string, align: TableAlign): string {
    const rows = parseTable(text);
    if (rows.length < 2) return text;

    const columns = Math.max(...rows.map((row) => row.length));
    const pad = (row: string[]): string[] => [
        ...row,
        ...Array.from({ length: columns - row.length }, () => ''),
    ];

    rows[1] = Array.from({ length: columns }, () => CELL[align]);
    return rows.map((row) => `| ${pad(row).join(' | ')} |`).join('\n');
}
