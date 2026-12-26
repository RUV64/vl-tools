/**
 * Операции с Markdown-таблицей: строки и столбцы. Чистые функции над строками
 * ячеек (`string[][]`), тестируются без Obsidian. Нахождение таблицы у курсора и
 * запись — в `main.ts`.
 *
 * Соглашение: `rows[0]` — заголовок, `rows[1]` — строка-разделитель.
 */

/** Дополняет строки до одинаковой ширины (строка-разделитель — `---`). */
function normalize(rows: string[][]): string[][] {
    const columns = Math.max(1, ...rows.map((row) => row.length));
    return rows.map((row, index) => [
        ...row,
        ...Array.from({ length: columns - row.length }, () => (index === 1 ? '---' : '')),
    ]);
}

/** Собирает Markdown-таблицу из строк ячеек. */
export function rebuildTable(rows: string[][]): string {
    return normalize(rows)
        .map((row) => `| ${row.join(' | ')} |`)
        .join('\n');
}

/** Вставляет пустую строку после строки `index` (не выше данных). */
export function insertRow(rows: string[][], index: number): string[][] {
    const columns = Math.max(1, ...rows.map((row) => row.length));
    const out = rows.map((row) => [...row]);
    const at = Math.max(2, Math.min(out.length, index + 1));
    out.splice(at, 0, Array.from({ length: columns }, () => ''));
    return out;
}

/** Удаляет строку данных `index` (заголовок и разделитель не трогает). */
export function deleteRow(rows: string[][], index: number): string[][] {
    if (index < 2 || index >= rows.length) return rows;
    const out = rows.map((row) => [...row]);
    out.splice(index, 1);
    return out;
}

/** Добавляет пустой столбец справа. */
export function appendColumn(rows: string[][]): string[][] {
    return normalize(rows).map((row, index) => [...row, index === 1 ? '---' : '']);
}

/** Удаляет последний столбец (если он не единственный). */
export function deleteLastColumn(rows: string[][]): string[][] {
    const out = normalize(rows);
    if ((out[0]?.length ?? 0) <= 1) return rows;
    return out.map((row) => row.slice(0, -1));
}

/** Число из ячейки (для числовой сортировки) или `null`. */
function cellNumber(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Сортирует строки данных по столбцу `column` (заголовок и разделитель остаются
 * сверху). Числа сравниваются численно, остальное — по алфавиту.
 */
export function sortRows(rows: string[][], column: number, direction: 1 | -1 = 1): string[][] {
    if (rows.length <= 2) return rows;
    const head = rows.slice(0, 2);
    const body = rows.slice(2).map((row) => [...row]);
    body.sort((a, b) => {
        const av = a[column] ?? '';
        const bv = b[column] ?? '';
        const an = cellNumber(av);
        const bn = cellNumber(bv);
        const cmp = an !== null && bn !== null ? an - bn : av.localeCompare(bv, 'ru');
        return cmp * direction;
    });
    return [...head, ...body];
}
