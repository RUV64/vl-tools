import type { Editor } from 'obsidian';

import { t } from '../i18n';
import type VlToolsPlugin from '../main';
import { createContext, type EditorContext } from './context';
import type { VlHandler, VlSubcommand } from './handler';
import { parseShortcut } from './hotkeys';

/**
 * Регистрирует обработчики как команды Obsidian.
 *
 * Обычный обработчик → `vl-tools:<command>`; обработчик-меню (`kind: 'menu'`)
 * регистрирует каждую подкоманду отдельной командой `vl-tools:<command>-<sub>`.
 * Редакторные команды доступны через `editorCheckCallback` (проверка
 * `requiresSelection`/`available`), «прикладные» (`needsEditor: false`) — через
 * обычный `callback`.
 */
export function registerHandlerCommands(plugin: VlToolsPlugin, handlers: VlHandler[]): void {
    for (const handler of handlers) {
        if (handler.kind === 'menu' && handler.subcommands && handler.subcommands.length > 0) {
            for (const sub of handler.subcommands) registerOne(plugin, handler, sub);
        } else {
            registerOne(plugin, handler);
        }
    }
}

function registerOne(plugin: VlToolsPlugin, handler: VlHandler, sub?: VlSubcommand): void {
    const id = sub ? `${handler.command}-${sub.id}` : handler.command;
    const name = sub ? t(sub.titleKey, sub.titleParams) : t(handler.titleKey, handler.titleParams);

    const run = (editor: Editor | null): void => {
        const ctx = createContext(plugin.app, editor);
        void (sub ? sub.run(ctx) : handler.run?.(ctx));
    };

    const hotkeys = handler.shortcut ? [parseShortcut(handler.shortcut)] : undefined;

    if (handler.needsEditor === false) {
        plugin.addCommand({ id, name, hotkeys, callback: () => run(null) });
        return;
    }

    plugin.addCommand({
        id,
        name,
        hotkeys,
        editorCheckCallback: (checking: boolean, editor: Editor) => {
            const ctx = createContext(plugin.app, editor);
            if (!isAvailable(handler, sub, ctx)) return false;
            if (!checking) run(editor);
            return true;
        },
    });
}

/** Доступность обработчика (или подкоманды) в контексте. */
function isAvailable(handler: VlHandler, sub: VlSubcommand | undefined, ctx: EditorContext): boolean {
    if (handler.requiresSelection && !ctx.selection) return false;
    if (sub?.available && !sub.available(ctx)) return false;
    if (handler.available && !handler.available(ctx)) return false;
    return true;
}
