/**
 * Разбор строки горячей клавиши (например, `Mod+Shift+B`) в формат Obsidian.
 * Чистая функция (тестируется без Obsidian).
 */

/** Модификаторы горячей клавиши Obsidian. */
export type HotkeyModifier = 'Mod' | 'Ctrl' | 'Meta' | 'Shift' | 'Alt';

/** Горячая клавиша Obsidian (`modifiers` + `key`). */
export interface ParsedHotkey {
    modifiers: HotkeyModifier[];
    key: string;
}

/** Псевдонимы модификаторов (регистронезависимо). */
const MODIFIER_ALIASES: Record<string, HotkeyModifier> = {
    mod: 'Mod',
    ctrl: 'Ctrl',
    control: 'Ctrl',
    cmd: 'Meta',
    meta: 'Meta',
    super: 'Meta',
    shift: 'Shift',
    alt: 'Alt',
    option: 'Alt',
};

/** Разбирает строку вида `Mod+Shift+B` в горячую клавишу. */
export function parseShortcut(shortcut: string): ParsedHotkey {
    const parts = shortcut
        .split('+')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
    const key = (parts.pop() ?? '').toLowerCase();
    const modifiers = parts
        .map((part) => MODIFIER_ALIASES[part.toLowerCase()])
        .filter((modifier): modifier is HotkeyModifier => Boolean(modifier));
    return { modifiers, key };
}
