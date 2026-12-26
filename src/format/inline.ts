/**
 * Инлайновое форматирование: обрамление выделения. Чистые функции
 * (`string → string`), тестируются без Obsidian. Применение к редактору — в
 * `main.ts` (`toggleInlineMark`).
 */

/** Инлайновый маркер форматирования (обрамление выделения). */
export interface InlineMark {
    id: string;
    /** i18n-ключ названия (в реестре команд). */
    titleKey: string;
    /** Открывающее обрамление. */
    open: string;
    /** Закрывающее обрамление. */
    close: string;
    /** Имя иконки Lucide. */
    icon: string;
}

/** Поддерживаемые инлайновые маркеры. */
export const INLINE_MARKS: InlineMark[] = [
    { id: 'bold', titleKey: 'format.bold', open: '**', close: '**', icon: 'bold' },
    { id: 'italic', titleKey: 'format.italic', open: '*', close: '*', icon: 'italic' },
    { id: 'strike', titleKey: 'format.strike', open: '~~', close: '~~', icon: 'strikethrough' },
    { id: 'highlight', titleKey: 'format.highlight', open: '==', close: '==', icon: 'highlighter' },
    { id: 'code', titleKey: 'format.code', open: '`', close: '`', icon: 'code' },
    { id: 'superscript', titleKey: 'format.superscript', open: '<sup>', close: '</sup>', icon: 'superscript' },
    { id: 'subscript', titleKey: 'format.subscript', open: '<sub>', close: '</sub>', icon: 'subscript' },
];

/** Обёрнуто ли содержимое этим маркером (для подсветки кнопки). */
export function isInlineActive(text: string, mark: InlineMark): boolean {
    return (
        text.length >= mark.open.length + mark.close.length &&
        text.startsWith(mark.open) &&
        text.endsWith(mark.close)
    );
}

/** Переключает обрамление: снимает, если уже обёрнуто, иначе — оборачивает. */
export function toggleInline(text: string, mark: InlineMark): string {
    if (isInlineActive(text, mark)) {
        return text.slice(mark.open.length, text.length - mark.close.length);
    }
    return `${mark.open}${text}${mark.close}`;
}
