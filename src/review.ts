/**
 * Редакционные примечания к фрагменту текста.
 *
 * Представление в источнике — инлайн-HTML `span.vl-review` с атрибутами
 * (рендерится Obsidian нативно, без рендерера):
 *
 *     слово <span class="vl-review" data-author="Юрий" data-note="уточнить">термин</span>
 *
 * Функции чистые (`string → string`), тестируются без Obsidian.
 */

/** Режим показа примечания. */
export type ReviewMode = 'inline' | 'margin';

/** Данные примечания (без позиции). */
export interface ReviewDraft {
    author: string;
    note: string;
    mode: ReviewMode;
    /** Кому адресовано (необязательно) — для коллективной работы. */
    to?: string;
    /** Явный цвет (иначе — из имени автора). */
    color?: string;
}

/** Найденное примечание: данные + границы тега во входной строке. */
export interface ReviewNote extends ReviewDraft {
    /** Начало открывающего тега. */
    start: number;
    /** Конец закрывающего тега. */
    end: number;
    /** Текст внутри (выделенный фрагмент). */
    inner: string;
}

/** Открывающий тег `span` (без вложенности). */
const SPAN_OPEN_RE = /<span\b[^>]*>/gi;
/** Закрывающий тег. */
const SPAN_CLOSE = '</span>';

/** Экранирует значение HTML-атрибута (в т.ч. перевод строки → `&#10;`). */
export function escapeAttr(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\r?\n/g, '&#10;');
}

/** Обратное к {@link escapeAttr}. */
function unescapeAttr(value: string): string {
    return value
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&#10;/g, '\n')
        .replace(/&amp;/g, '&');
}

/** Значение атрибута из строки тега (`null`, если нет). */
function attr(tag: string, name: string): string | null {
    const m = new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i').exec(tag);
    return m ? unescapeAttr(m[1]) : null;
}

/** Оборачивает фрагмент в `span.vl-review`. */
export function wrapReview(fragment: string, draft: ReviewDraft): string {
    const author = escapeAttr(draft.author);
    const note = escapeAttr(draft.note);
    const to = draft.to ? ` data-to="${escapeAttr(draft.to)}"` : '';
    const color = draft.color ? ` data-color="${escapeAttr(draft.color)}"` : '';
    const mode = draft.mode === 'margin' ? ' data-mode="margin"' : '';
    return `<span class="vl-review" data-author="${author}" data-note="${note}"${to}${color}${mode}>${fragment}</span>`;
}

/** Находит все примечания в тексте (без вложенных `span`). */
export function parseReviews(text: string): ReviewNote[] {
    const out: ReviewNote[] = [];
    SPAN_OPEN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = SPAN_OPEN_RE.exec(text))) {
        const tag = m[0];
        if (!/\bvl-review\b/.test(attr(tag, 'class') ?? '')) continue;

        const close = text.indexOf(SPAN_CLOSE, m.index + tag.length);
        if (close === -1) break;

        out.push({
            author: attr(tag, 'data-author') ?? '',
            note: attr(tag, 'data-note') ?? '',
            mode: attr(tag, 'data-mode') === 'margin' ? 'margin' : 'inline',
            to: attr(tag, 'data-to') ?? undefined,
            color: attr(tag, 'data-color') ?? undefined,
            start: m.index,
            end: close + SPAN_CLOSE.length,
            inner: text.slice(m.index + tag.length, close),
        });
        SPAN_OPEN_RE.lastIndex = close + SPAN_CLOSE.length;
    }
    return out;
}

/** Снимает обёртки примечаний, сохраняя текст фрагментов. */
export function unwrapReviews(text: string): string {
    const notes = parseReviews(text);
    if (notes.length === 0) return text;

    let out = '';
    let last = 0;
    for (const note of notes) {
        out += text.slice(last, note.start) + note.inner;
        last = note.end;
    }
    return out + text.slice(last);
}

/** Есть ли в тексте хотя бы одно примечание. */
export function hasReview(text: string): boolean {
    return parseReviews(text).length > 0;
}
