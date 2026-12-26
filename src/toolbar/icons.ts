/**
 * Кастомные SVG-иконки VL Tools (набор «geometric»). Регистрируются через
 * `addIcon` при загрузке плагина (`registerCustomIcons`).
 *
 * Формат — полный SVG с `viewBox="0 0 24 24"` и `fill="currentColor"`.
 */
import { addIcon } from 'obsidian';

/** Кастомные иконки: имя → разметка SVG. */
export const CUSTOM_ICONS: Record<string, string> = {
    'vlt-bold': '<svg viewBox="0 0 24 24"><path d="M7 4h6a4 4 0 0 1 0 8H7z" fill="currentColor"/><path d="M7 12h7a4 4 0 0 1 0 8H7z" fill="currentColor"/></svg>',
    'vlt-italic': '<svg viewBox="0 0 24 24"><path d="M10 4h7l-.6 2h-2.2l-2.4 12h2.2l-.6 2H6l.6-2h2.2l2.4-12H9z" fill="currentColor"/></svg>',
    'vlt-strike': '<svg viewBox="0 0 24 24"><path d="M8 5h8v2H8z" fill="currentColor"/><path d="M4 11h16v2H4z" fill="currentColor"/><path d="M8 17h8v2H8z" fill="currentColor"/></svg>',
    'vlt-highlight': '<svg viewBox="0 0 24 24"><path d="M6 5h9l-1 7H7z" fill="currentColor"/><path d="M4 18h16v2H4z" fill="currentColor"/></svg>',
    'vlt-code': '<svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m15 7 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'vlt-sup': '<svg viewBox="0 0 24 24"><path d="M4 18h8v2H4z" fill="currentColor"/><path d="M14 6h6v2h-6z" fill="currentColor"/><path d="M16 8h2v8h-2z" fill="currentColor"/></svg>',
    'vlt-sub': '<svg viewBox="0 0 24 24"><path d="M4 4h8v2H4z" fill="currentColor"/><path d="M14 16h6v2h-6z" fill="currentColor"/><path d="M16 8h2v8h-2z" fill="currentColor"/></svg>',
    'vltc-bold': '<svg viewBox="0 0 24 24"><path d="M7 4h6a4 4 0 0 1 0 8H7z" fill="#e93147"/><path d="M7 12h7a4 4 0 0 1 0 8H7z" fill="#e93147"/></svg>',
    'vltc-italic': '<svg viewBox="0 0 24 24"><path d="M10 4h7l-.6 2h-2.2l-2.4 12h2.2l-.6 2H6l.6-2h2.2l2.4-12H9z" fill="#086ddd"/></svg>',
    'vltc-strike': '<svg viewBox="0 0 24 24"><path d="M8 5h8v2H8z" fill="#7d7d7d"/><path d="M4 11h16v2H4z" fill="#7d7d7d"/><path d="M8 17h8v2H8z" fill="#7d7d7d"/></svg>',
    'vltc-highlight': '<svg viewBox="0 0 24 24"><path d="M6 5h9l-1 7H7z" fill="#e0ac00"/><path d="M4 18h16v2H4z" fill="#e0ac00"/></svg>',
    'vltc-code': '<svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5" fill="none" stroke="#08b94e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m15 7 5 5-5 5" fill="none" stroke="#08b94e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'vltc-sup': '<svg viewBox="0 0 24 24"><path d="M4 18h8v2H4z" fill="#7852ee"/><path d="M14 6h6v2h-6z" fill="#7852ee"/><path d="M16 8h2v8h-2z" fill="#7852ee"/></svg>',
    'vltc-sub': '<svg viewBox="0 0 24 24"><path d="M4 4h8v2H4z" fill="#7852ee"/><path d="M14 16h6v2h-6z" fill="#7852ee"/><path d="M16 8h2v8h-2z" fill="#7852ee"/></svg>',
};

/** Регистрирует кастомные иконки в Obsidian. */
export function registerCustomIcons(): void {
    for (const [id, svg] of Object.entries(CUSTOM_ICONS)) addIcon(id, svg);
}
