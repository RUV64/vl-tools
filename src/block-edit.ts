/**
 * Блочные записи: правки документа по **блокам** (абзацы, разделённые пустыми
 * строками) с сохранением неизменённых байтов как есть.
 *
 * Зачем: авторы синхронизируют vault через git. Если правка пересобирает весь
 * документ, в дифф попадает всё (переформатирование, порядок, пробелы), и
 * история зашумляется. Здесь меняются **только изменённые блоки** — остальной
 * текст остаётся символ-в-символ, дифф минимален (идея «Word mode»).
 *
 * Функции чистые (`string → …`), тестируются без Obsidian.
 */

/** Правка диапазона: заменить `[start, end)` на `text`. */
export interface BlockEdit {
    /** Смещение начала (включительно). */
    start: number;
    /** Смещение конца (исключительно). */
    end: number;
    /** Новый текст блока. */
    text: string;
}

/** Блок исходника и его границы в тексте. */
export interface TextBlock {
    text: string;
    start: number;
    end: number;
}

/**
 * Разбивает исходник на блоки — последовательности непустых строк, разделённые
 * одной или несколькими пустыми строками. Границы блока — без разделительных
 * пустых строк (их правка не трогает).
 */
export function splitBlocks(source: string): TextBlock[] {
    const blocks: TextBlock[] = [];
    const lines = source.split('\n');

    let offset = 0;
    let start = -1;
    let blockLines: string[] = [];

    const flush = (): void => {
        if (start < 0) return;
        const text = blockLines.join('\n');
        blocks.push({ text, start, end: start + text.length });
        start = -1;
        blockLines = [];
    };

    for (const line of lines) {
        if (line.trim() === '') {
            flush();
        } else {
            if (start < 0) start = offset;
            blockLines.push(line);
        }
        offset += line.length + 1; // +1 — перевод строки
    }
    flush();
    return blocks;
}

/**
 * План правок: преобразует каждый блок и возвращает правки **только для
 * блоков, которые изменились** (в исходном порядке).
 */
export function planBlockEdits(source: string, transform: (block: string) => string): BlockEdit[] {
    const edits: BlockEdit[] = [];
    for (const block of splitBlocks(source)) {
        const text = transform(block.text);
        if (text !== block.text) edits.push({ start: block.start, end: block.end, text });
    }
    return edits;
}

/**
 * Применяет правки к исходнику. Правки применяются от конца к началу, поэтому
 * смещения остаются валидными; всё вне диапазонов сохраняется как есть.
 */
export function applyBlockEdits(source: string, edits: BlockEdit[]): string {
    let out = source;
    for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
        out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    }
    return out;
}
