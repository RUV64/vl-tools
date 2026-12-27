import { copyFormatLabel, toPlainText, type CopyFormat } from '../clipboard';
import { codeBlock, calloutBlock, dateStamp, emptyTable, footnote, horizontalRule, image, link, mathBlock, timeStamp } from '../format/blocks';
import { toLowerCase, toSentenceCase, toTitleCase, toUpperCase } from '../format/case';
import { INLINE_MARKS, isInlineActive } from '../format/inline';
import {
    applyHeading,
    applyList,
    indentLines,
    isHeadingActive,
    isListActive,
    isQuoteActive,
    toggleQuote,
    type HeadingLevel,
    type ListKind,
} from '../format/lines';
import { alignTable, type TableAlign } from '../format/table-align';
import { t } from '../i18n';
import type VlToolsPlugin from '../main';
import { typographer } from '../normalize';
import { snippetToInsertable } from '../snippets';
import { csvToTable, escapeMarkdown, unescapeMarkdown } from '../transform';
import type { VlHandler } from './handler';

/** Формы копирования (подкоманды обработчика `copy`). */
const COPY_FORMATS: CopyFormat[] = ['markdown', 'plain', 'html', 'inline-code'];

/** Преобразования регистра выделения. */
const CASE_ACTIONS = [
    { id: 'uppercase', titleKey: 'case.upper', icon: 'case-upper', fn: toUpperCase },
    { id: 'lowercase', titleKey: 'case.lower', icon: 'case-lower', fn: toLowerCase },
    { id: 'title-case', titleKey: 'case.title', icon: 'case-sensitive', fn: toTitleCase },
    { id: 'sentence-case', titleKey: 'case.sentence', icon: 'case-sensitive', fn: toSentenceCase },
];

/** Уровни заголовков (0 — обычный текст). */
const HEADINGS: { id: string; level: HeadingLevel; titleKey: string; icon: string }[] = [
    { id: 'h1', level: 1, titleKey: 'headings.h1', icon: 'heading-1' },
    { id: 'h2', level: 2, titleKey: 'headings.h2', icon: 'heading-2' },
    { id: 'h3', level: 3, titleKey: 'headings.h3', icon: 'heading-3' },
    { id: 'h4', level: 4, titleKey: 'headings.h4', icon: 'heading-4' },
    { id: 'h5', level: 5, titleKey: 'headings.h5', icon: 'heading-5' },
    { id: 'h6', level: 6, titleKey: 'headings.h6', icon: 'heading-6' },
    { id: 'paragraph', level: 0, titleKey: 'headings.plain', icon: 'text' },
];

/** Виды списков. */
const LISTS: { id: string; kind: ListKind; titleKey: string; icon: string }[] = [
    { id: 'bullet-list', kind: 'bullet', titleKey: 'lists.bullet', icon: 'list' },
    { id: 'numbered-list', kind: 'numbered', titleKey: 'lists.numbered', icon: 'list-ordered' },
    { id: 'checklist', kind: 'checklist', titleKey: 'lists.checklist', icon: 'list-checks' },
];

/** Выравнивания столбцов таблицы. */
const TABLE_ALIGNS: { id: TableAlign; titleKey: string; icon: string }[] = [
    { id: 'left', titleKey: 'tables.alignLeft', icon: 'align-left' },
    { id: 'center', titleKey: 'tables.alignCenter', icon: 'align-center' },
    { id: 'right', titleKey: 'tables.alignRight', icon: 'align-right' },
];

/**
 * Встроенные обработчики `vl-tools`: обёртки над методами плагина. Логика
 * остаётся в плагине, а описания (команда, группа, иконка, доступность) —
 * здесь, в едином виде, понятном реестру (§3–§4 плана).
 */
export function createBuiltinHandlers(plugin: VlToolsPlugin): VlHandler[] {
    const handlers: VlHandler[] = [
        // ── Формат текста (инлайновые маркеры) ──────────────────────────────
        ...INLINE_MARKS.map((mark): VlHandler => ({
            id: mark.id,
            command: mark.id,
            titleKey: mark.titleKey,
            group: 'format',
            kind: 'command',
            icon: mark.icon,
            toolbar: true,
            isActive: (ctx) => isInlineActive(ctx.selection, mark),
            run: (ctx) => { if (ctx.editor) plugin.toggleInlineMark(ctx.editor, mark); },
        })),

        // ── Регистр ─────────────────────────────────────────────────────────
        ...CASE_ACTIONS.map((item): VlHandler => ({
            id: item.id,
            command: item.id,
            titleKey: item.titleKey,
            group: 'case',
            kind: 'command',
            icon: item.icon,
            toolbar: true,
            requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, item.fn, t(item.titleKey)); },
        })),

        // ── Заголовки ───────────────────────────────────────────────────────
        ...HEADINGS.map((item): VlHandler => ({
            id: item.id,
            command: item.id,
            titleKey: item.titleKey,
            group: 'headings',
            kind: 'command',
            icon: item.icon,
            toolbar: true,
            requiresSelection: true,
            isActive: (ctx) => isHeadingActive(ctx.selection, item.level),
            run: (ctx) => {
                if (ctx.editor) plugin.transform(ctx.editor, (text) => applyHeading(text, item.level), t(item.titleKey));
            },
        })),

        // ── Списки ──────────────────────────────────────────────────────────
        ...LISTS.map((item): VlHandler => ({
            id: item.id,
            command: item.id,
            titleKey: item.titleKey,
            group: 'lists',
            kind: 'command',
            icon: item.icon,
            toolbar: true,
            requiresSelection: true,
            isActive: (ctx) => isListActive(ctx.selection, item.kind),
            run: (ctx) => {
                if (ctx.editor) plugin.transform(ctx.editor, (text) => applyList(text, item.kind), t(item.titleKey));
            },
        })),

        // ── Абзац ───────────────────────────────────────────────────────────
        {
            id: 'indent', command: 'indent', titleKey: 'paragraph.indent',
            group: 'paragraph', kind: 'command', icon: 'indent-increase', toolbar: true, requiresSelection: true,
            run: (ctx) => {
                if (ctx.editor) plugin.transform(ctx.editor, (text) => indentLines(text, 1), t('paragraph.indent'));
            },
        },
        {
            id: 'outdent', command: 'outdent', titleKey: 'paragraph.outdent',
            group: 'paragraph', kind: 'command', icon: 'indent-decrease', toolbar: true, requiresSelection: true,
            run: (ctx) => {
                if (ctx.editor) plugin.transform(ctx.editor, (text) => indentLines(text, -1), t('paragraph.outdent'));
            },
        },
        {
            id: 'quote', command: 'quote', titleKey: 'paragraph.quote',
            group: 'paragraph', kind: 'command', icon: 'quote', toolbar: true, requiresSelection: true,
            isActive: (ctx) => isQuoteActive(ctx.selection),
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, toggleQuote, t('paragraph.quote')); },
        },

        // ── Стиль ───────────────────────────────────────────────────────────
        {
            id: 'clear-formatting', command: 'clear-formatting', titleKey: 'style.clear',
            group: 'style', kind: 'command', icon: 'remove-formatting', toolbar: true, requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, toPlainText, t('style.clear')); },
        },

        // ── Блоки ───────────────────────────────────────────────────────────
        {
            id: 'hr', command: 'hr', titleKey: 'blocks.hr',
            group: 'blocks', kind: 'command', icon: 'minus', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, horizontalRule()); },
        },
        {
            id: 'code-block', command: 'code-block', titleKey: 'blocks.code',
            group: 'blocks', kind: 'command', icon: 'code', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, codeBlock(ctx.editor.getSelection())); },
        },
        {
            id: 'footnote', command: 'footnote', titleKey: 'blocks.footnote',
            group: 'blocks', kind: 'command', icon: 'asterisk', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, footnote()); },
        },
        {
            id: 'date', command: 'date', titleKey: 'blocks.date',
            group: 'blocks', kind: 'command', icon: 'calendar', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, dateStamp()); },
        },
        {
            id: 'time', command: 'time', titleKey: 'blocks.time',
            group: 'blocks', kind: 'command', icon: 'clock', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, timeStamp()); },
        },
        {
            id: 'table', command: 'table', titleKey: 'blocks.table',
            group: 'blocks', kind: 'command', icon: 'table', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, emptyTable()); },
        },
        {
            id: 'link', command: 'link', titleKey: 'blocks.link',
            group: 'blocks', kind: 'command', icon: 'link', toolbar: true, requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, link(ctx.editor.getSelection())); },
        },
        {
            id: 'image', command: 'image', titleKey: 'blocks.image',
            group: 'blocks', kind: 'command', icon: 'image', toolbar: true, requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, image(ctx.editor.getSelection())); },
        },
        {
            id: 'math', command: 'math', titleKey: 'blocks.math',
            group: 'blocks', kind: 'command', icon: 'sigma', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, mathBlock(ctx.editor.getSelection())); },
        },
        {
            id: 'callout', command: 'callout', titleKey: 'blocks.callout',
            group: 'blocks', kind: 'command', icon: 'message-square', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertText(ctx.editor, calloutBlock(ctx.editor.getSelection())); },
        },
        {
            id: 'table-of-contents', command: 'table-of-contents', titleKey: 'blocks.toc',
            group: 'blocks', kind: 'command', icon: 'list-tree', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.insertTableOfContents(ctx.editor); },
        },

        // ── Таблицы: выравнивание ───────────────────────────────────────────
        ...TABLE_ALIGNS.map((item): VlHandler => ({
            id: `table-align-${item.id}`,
            command: `table-align-${item.id}`,
            titleKey: item.titleKey,
            group: 'tables',
            kind: 'command',
            icon: item.icon,
            toolbar: true,
            requiresSelection: true,
            run: (ctx) => {
                if (ctx.editor) plugin.transform(ctx.editor, (text) => alignTable(text, item.id), t(item.titleKey));
            },
        })),

        // ── Таблицы: строки и столбцы ───────────────────────────────────────
        {
            id: 'table-insert-row', command: 'table-insert-row', titleKey: 'tables.insertRow',
            group: 'tables', kind: 'command', icon: 'plus', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableInsertRow(ctx.editor); },
        },
        {
            id: 'table-insert-row-above', command: 'table-insert-row-above', titleKey: 'tables.insertRowAbove',
            group: 'tables', kind: 'command', icon: 'plus', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableInsertRowAbove(ctx.editor); },
        },
        {
            id: 'table-delete-row', command: 'table-delete-row', titleKey: 'tables.deleteRow',
            group: 'tables', kind: 'command', icon: 'minus', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableDeleteRow(ctx.editor); },
        },
        {
            id: 'table-insert-column', command: 'table-insert-column', titleKey: 'tables.insertColumn',
            group: 'tables', kind: 'command', icon: 'plus-circle', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableInsertColumn(ctx.editor); },
        },
        {
            id: 'table-insert-column-left', command: 'table-insert-column-left', titleKey: 'tables.insertColumnLeft',
            group: 'tables', kind: 'command', icon: 'plus-circle', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableInsertColumnLeft(ctx.editor); },
        },
        {
            id: 'table-delete-column', command: 'table-delete-column', titleKey: 'tables.deleteColumn',
            group: 'tables', kind: 'command', icon: 'circle-minus', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableDeleteColumn(ctx.editor); },
        },
        {
            id: 'table-sort', command: 'table-sort', titleKey: 'tables.sort',
            group: 'tables', kind: 'command', icon: 'arrow-up-down', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableSort(ctx.editor); },
        },
        {
            id: 'table-toggle-header', command: 'table-toggle-header', titleKey: 'tables.toggleHeader',
            group: 'tables', kind: 'command', icon: 'heading', toolbar: true,
            run: (ctx) => { if (ctx.editor) plugin.tableToggleHeader(ctx.editor); },
        },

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
            group: 'paragraph', kind: 'command', icon: 'code', requiresSelection: true, shortcut: 'Mod+Shift+E',
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, escapeMarkdown, t('action.escaped')); },
        },
        {
            id: 'unescape-markdown', command: 'unescape-markdown', titleKey: 'commands.unescapeMarkdown',
            group: 'paragraph', kind: 'command', icon: 'code-2', requiresSelection: true,
            run: (ctx) => { if (ctx.editor) plugin.transform(ctx.editor, unescapeMarkdown, t('action.unescaped')); },
        },
        {
            id: 'typographer', command: 'typographer', titleKey: 'commands.typographer',
            group: 'review', kind: 'command', icon: 'sparkles', requiresSelection: true, shortcut: 'Mod+Shift+T',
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
