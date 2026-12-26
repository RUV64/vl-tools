import { copyFormatLabel, type CopyFormat } from '../clipboard';
import { t } from '../i18n';
import type VlToolsPlugin from '../main';
import { typographer } from '../normalize';
import { snippetToInsertable } from '../snippets';
import { csvToTable, escapeMarkdown, unescapeMarkdown } from '../transform';
import type { VlHandler } from './handler';

/** Формы копирования (подкоманды обработчика `copy`). */
const COPY_FORMATS: CopyFormat[] = ['markdown', 'plain', 'html', 'inline-code'];

/**
 * Встроенные обработчики `vl-tools`: обёртки над методами плагина. Логика
 * остаётся в плагине, а описания (команда, группа, иконка, доступность) —
 * здесь, в едином виде, понятном реестру (§3–§4 плана).
 */
export function createBuiltinHandlers(plugin: VlToolsPlugin): VlHandler[] {
    const handlers: VlHandler[] = [
        {
            id: 'insert', command: 'insert', titleKey: 'commands.insert',
            group: 'symbols', kind: 'command', icon: 'plus',
            run: (ctx) => { if (ctx.editor) plugin.openPalette(ctx.editor); },
        },
        {
            id: 'copy', command: 'copy', titleKey: 'commands.copyGroup',
            group: 'clipboard', kind: 'menu', icon: 'copy', requiresSelection: true,
            subcommands: COPY_FORMATS.map((format) => ({
                id: format,
                titleKey: 'commands.copy',
                titleParams: { format: copyFormatLabel(format) },
                run: (ctx) => { if (ctx.editor) void plugin.copy(ctx.editor, format); },
            })),
        },
        {
            id: 'smart-action', command: 'smart-action', titleKey: 'commands.smartAction',
            group: 'review', kind: 'command', icon: 'wand-2', requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.smartAction(ctx.editor); },
        },
        {
            id: 'no-break-selection', command: 'no-break-selection', titleKey: 'commands.noBreak',
            group: 'symbols', kind: 'command', icon: 'wrap-text', requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.noBreak(ctx.editor); },
        },
        {
            id: 'cleanup-special-symbols', command: 'cleanup-special-symbols', titleKey: 'commands.cleanup',
            group: 'symbols', kind: 'command', icon: 'eraser', requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.cleanup(ctx.editor); },
        },
        {
            id: 'create-table-from-selection', command: 'create-table-from-selection', titleKey: 'commands.tableFromSelection',
            group: 'tables', kind: 'command', icon: 'table',
            run: (ctx) => { if (ctx.editor) plugin.createTable(ctx.editor); },
        },
        {
            id: 'create-text-from-table', command: 'create-text-from-table', titleKey: 'commands.textFromTable',
            group: 'tables', kind: 'command', icon: 'rows-3',
            run: (ctx) => { if (ctx.editor) plugin.tableToText(ctx.editor); },
        },
        {
            id: 'csv-to-table', command: 'csv-to-table', titleKey: 'commands.csvToTable',
            group: 'tables', kind: 'command', icon: 'file-spreadsheet', requiresSelection: true,
            run: (ctx) => {
                if (ctx.editor) {
                    plugin.transform(ctx.editor, (text) => csvToTable(text, ',', false), t('action.csvTable'));
                }
            },
        },
        {
            id: 'escape-markdown', command: 'escape-markdown', titleKey: 'commands.escapeMarkdown',
            group: 'paragraph', kind: 'command', icon: 'code', requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, escapeMarkdown, t('action.escaped')); },
        },
        {
            id: 'unescape-markdown', command: 'unescape-markdown', titleKey: 'commands.unescapeMarkdown',
            group: 'paragraph', kind: 'command', icon: 'code-2', requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, unescapeMarkdown, t('action.unescaped')); },
        },
        {
            id: 'typographer', command: 'typographer', titleKey: 'commands.typographer',
            group: 'review', kind: 'command', icon: 'sparkles', requiresSelection: true,
            run: (ctx) => {
                if (ctx.editor) plugin.transform(ctx.editor, typographer, t('action.typographer'));
            },
        },
        {
            id: 'typographer-note', command: 'typographer-note', titleKey: 'commands.typographerNote',
            group: 'review', kind: 'command', icon: 'sparkles',
            run: (ctx) => {
                if (ctx.editor) plugin.applyBlockTransform(ctx.editor, typographer, t('action.typographer'));
            },
        },
        {
            id: 'typographer-file', command: 'typographer-file', titleKey: 'commands.typographerFile',
            group: 'review', kind: 'command', icon: 'file-text', needsEditor: false,
            run: () => plugin.applyBlockTransformToFile(),
        },
        {
            id: 'open-toolbar', command: 'open-toolbar', titleKey: 'commands.openToolbar',
            group: 'view', kind: 'command', icon: 'wand-2', needsEditor: false,
            run: () => plugin.activateToolbar(),
        },
        {
            id: 'toggle-floating-toolbar', command: 'toggle-floating-toolbar', titleKey: 'commands.toggleFloating',
            group: 'view', kind: 'command', icon: 'grip-horizontal', needsEditor: false,
            run: () => plugin.toggleFloatingToolbar(),
        },
        {
            id: 'add-latest-vl-commands', command: 'add-latest-vl-commands', titleKey: 'commands.addVlCommands',
            group: 'config', kind: 'command', icon: 'plus-circle', needsEditor: false,
            run: () => plugin.addVlMarkdownCommands(),
        },
        {
            id: 'export-config', command: 'export-config', titleKey: 'commands.exportConfig',
            group: 'config', kind: 'command', icon: 'download', needsEditor: false,
            run: () => plugin.exportConfig(),
        },
        {
            id: 'import-config', command: 'import-config', titleKey: 'commands.importConfig',
            group: 'config', kind: 'command', icon: 'upload', needsEditor: false,
            run: () => plugin.importConfig(),
        },
    ];

    // Сниппеты регистрируются динамически (зависят от настроек пользователя).
    for (const snippet of plugin.settings.snippets) {
        handlers.push({
            id: `insert-snippet-${snippet.id}`,
            command: `insert-snippet-${snippet.id}`,
            titleKey: 'commands.insertSnippet',
            titleParams: { name: snippet.name },
            group: 'templates',
            kind: 'command',
            icon: 'scissors',
            run: (ctx) => { if (ctx.editor) plugin.insert(ctx.editor, snippetToInsertable(snippet)); },
        });
    }

    return handlers;
}
