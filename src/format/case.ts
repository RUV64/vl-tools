/**
 * Преобразования регистра выделения. Чистые функции (`string → string`),
 * тестируются без Obsidian.
 */

/** ВЕРХНИЙ РЕГИСТР. */
export function toUpperCase(text: string): string {
    return text.toUpperCase();
}

/** нижний регистр. */
export function toLowerCase(text: string): string {
    return text.toLowerCase();
}

/** Каждое Слово С Большой Буквы. */
export function toTitleCase(text: string): string {
    return text.replace(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu, (word) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    );
}

/** Первая буква предложения — заглавная, остальное — строчными. */
export function toSentenceCase(text: string): string {
    return text
        .toLowerCase()
        .replace(/(^|[.!?…]\s+)(\p{L})/gu, (_match, separator: string, letter: string) =>
            separator + letter.toUpperCase(),
        );
}
