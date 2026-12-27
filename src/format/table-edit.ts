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
    return insertRowAt(rows, index + 1);
}

/** Вставляет пустую строку перед строкой `index` (не выше данных). */
export function insertRowAbove(rows: string[][], index: number): string[][] {
    return insertRowAt(rows, index);
}

/** Вставляет пустую строку на позицию `at` (не выше данных). */
function insertRowAt(rows: string[][], at: number): string[][] {
    const columns = Math.max(1, ...rows.map((row) => row.length));
    const out = rows.map((row) => [...row]);
    const position = Math.max(2, Math.min(out.length, at));
    out.splice(position, 0, Array.from({ length: columns }, () => ''));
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
    const columns = normalize(rows)[0]?.length ?? 0;
    return insertColumn(rows, columns);
}

/** Удаляет последний столбец (если он не единственный). */
export function deleteLastColumn(rows: string[][]): string[][] {
    const columns = normalize(rows)[0]?.length ?? 0;
    return deleteColumn(rows, columns - 1);
}

/** Вставляет пустой столбец на позицию `index`. */
export function insertColumn(rows: string[][], index: number): string[][] {
    const norm = normalize(rows);
    const columns = norm[0]?.length ?? 0;
    const at = Math.max(0, Math.min(columns, index));
    return norm.map((row, rowIndex) => {
        const copy = [...row];
        copy.splice(at, 0, rowIndex === 1 ? '---' : '');
        return copy;
    });
}

/** Удаляет столбец `index` (если он не единственный). */
export function deleteColumn(rows: string[][], index: number): string[][] {
    const norm = normalize(rows);
    const columns = norm[0]?.length ?? 0;
    if (columns <= 1) return rows;
    const at = Math.max(0, Math.min(columns - 1, index));
    return norm.map((row) => {
        const copy = [...row];
        copy.splice(at, 1);
        return copy;
    });
}

/** Число из ячейки (для числовой сортировки) или `null`. */
function cellNumber(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
}

/** Есть ли у таблицы непустая строка-заголовок. */
export function hasHeaderRow(rows: string[][]): boolean {
    return (rows[0] ?? []).some((cell) => cell.trim().length > 0);
}

/**
 * Переключает наличие шапки: непустая шапка уходит в первую строку данных
 * (шапка очищается), пустая шапка забирает первую строку данных.
 */
export function toggleHeaderRow(rows: string[][]): string[][] {
    const norm = normalize(rows);
    if (norm.length < 2) return rows;
    if (hasHeaderRow(norm)) {
        const out = norm.map((row) => [...row]);
        out.splice(2, 0, [...out[0]]);
        out[0] = out[0].map(() => '');
        return out;
    }
    if (norm.length < 3) return rows;
    const out = norm.map((row) => [...row]);
    out[0] = [...out[2]];
    out.splice(2, 1);
    return out;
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
