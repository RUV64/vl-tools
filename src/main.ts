import { Editor, MarkdownView, Menu, Notice, Plugin } from 'obsidian';

import { applyBlockEdits, planBlockEdits } from './block-edit';
import {
    allInsertables,
    applyInsertable,
    customSymbolInsertables,
    Insertable,
    parseCustomSymbols,
} from './catalog';
import { copyFormatLabel, CopyFormat, formatCopy } from './clipboard';
import { appCommandName, executeAppCommand } from './command-picker-modal';
import { EXTERNAL_CATEGORY, parseExternalCommands } from './external';
import { toggleInline, type InlineMark } from './format/inline';
import { deleteColumn, deleteRow, insertColumn, insertRow, insertRowAbove, rebuildTable, sortRows, toggleHeaderRow } from './format/table-edit';
import { buildToc } from './format/toc';
import { FloatingToolbar } from './floating-toolbar';
import { iconFor, RECENT_CATEGORY } from './icons';
import { resolveLocale, setLocale, t } from './i18n';
import { createBuiltinHandlers } from './integration/builtin';
import { registerHandlerCommands } from './integration/commands';
import { createContext } from './integration/context';
import { groupTitleKey } from './integration/groups';
import { HandlerRegistry } from './integration/registry';
import { InsertPaletteModal } from './modal';
import { typographer } from './normalize';
import { EXPORT_PATH, parsePortable, serializePortable } from './portable';
import { menuSuggestions, suggestions } from './recognize';
import { DEFAULT_SETTINGS, VlToolsSettings, VlToolsSettingTab } from './settings';
import { parseSnippets, snippetToInsertable } from './snippets';
import { cleanupSpecialSymbols, wrapNoBreak } from './symbols';
import { ActionSuggestModal } from './suggest-modal';
import { type ToolbarAction } from './toolbar-action';
import { VL_TOOLS_TOOLBAR_VIEW, VlToolsToolbarView } from './toolbar-view';
import { parseStringList } from './util';
import { organizeActions, type ToolbarModel } from './toolbar/model';
import { setActiveIconSet } from './toolbar/icon-sets';
import { registerCustomIcons } from './toolbar/icons';
import { tabForGroup } from './toolbar/tabs';
import { TopToolbar } from './toolbar/topbar';
import {
    createVlApi,
    ExternalHandlerRegistry,
    providerToolbarItems,
    type VlApi,
} from './vl-api';
import {
    buildTable,
    ConversionOptions,
    parseCells,
    parseTable,
    surroundWithBlankLines,
    tableToLines,
} from './table';
import { TableOptionsModal } from './table-modal';

/**
 * VL Tools — **общие утилиты редактора + универсальный тулбар**: спецсимволы
 * (перенос PasteTypo), текст↔таблица (перенос Text2Table), типографская чистка,
 * копирование в формах, сниппеты, блочные записи.
 *
 * Команды описываются **обработчиками** (`integration/builtin.ts`), а реестр
 * (`integration/registry.ts`) превращает их в команды Obsidian. Тулбар и
 * контекстное меню — надстройки над тем же реестром. VL-конструкции (директивы,
 * роли, метки, подстановки, мастера) вынесены в рендерер **`vl-markdown`**
 * (`src/author/`). См. `KNOWLEDGE.md`.
 */
export default class VlToolsPlugin extends Plugin {
    settings!: VlToolsSettings;
    /** Реестр обработчиков (команды, тулбар, контекстное меню). */
    registry: HandlerRegistry = new HandlerRegistry();
    /** Runtime-API VL-контракта для внешних плагинов (см. `vl-api.ts`). */
    api!: VlApi;
    /** Дескрипторы внешних VL-плагинов. */
    private readonly externalHandlers = new ExternalHandlerRegistry();
    private floatingToolbar: FloatingToolbar | null = null;
    private topToolbar: TopToolbar | null = null;

    async onload(): Promise<void> {
        await this.loadSettings();

        registerCustomIcons();
        setActiveIconSet(this.settings.iconSet);
        this.api = createVlApi(this.externalHandlers);

        // Обработчики → реестр → команды Obsidian (`vl-tools:<command>`).
        // Реестр создаётся ДО вкладки настроек: `getSettingDefinitions()`
        // обращается к `registry` (Obsidian вызывает его при `addSettingTab`).
        for (const handler of createBuiltinHandlers(this)) this.registry.register(handler);
        registerHandlerCommands(this, this.registry.list());

        this.addSettingTab(new VlToolsSettingTab(this.app, this));

        this.registerView(VL_TOOLS_TOOLBAR_VIEW, (leaf) => new VlToolsToolbarView(leaf, this));
        this.addRibbonIcon('wand-2', t('ribbon.toolbar'), () => void this.activateToolbar());

        this.floatingToolbar = new FloatingToolbar(this);
        this.addRibbonIcon('grip-horizontal', t('ribbon.floating'), () =>
            this.floatingToolbar?.toggle(),
        );

        this.topToolbar = new TopToolbar(this);
        if (this.settings.topToolbar) this.topToolbar.open();

        if (this.settings.toolbarOpenOnStartup) {
            this.app.workspace.onLayoutReady(() => void this.activateToolbar());
        }

        this.registerEvent(
            this.app.workspace.on('editor-change', () => {
                if (this.settings.floatingFollowCursor) this.floatingToolbar?.positionAtSelection();
            }),
        );

        this.registerEvent(
            this.app.workspace.on('editor-menu', (menu: Menu, editor: Editor) =>
                this.addContextMenu(menu, editor),
            ),
        );
    }

    onunload(): void {
        this.floatingToolbar?.close();
    }

    async loadSettings(): Promise<void> {
        const data = (await this.loadData()) as Partial<VlToolsSettings> | null;
        this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
        this.settings.snippets = parseSnippets(data?.snippets);
        this.settings.externalCommands = parseExternalCommands(data?.externalCommands);
        this.settings.recent = parseStringList(data?.recent);
        this.settings.categoryOrder = parseStringList(data?.categoryOrder);
        this.settings.favorites = parseStringList(data?.favorites);
        this.settings.customSymbols = parseCustomSymbols(data?.customSymbols);
        this.settings.hiddenToolbarGroups = parseStringList(data?.hiddenToolbarGroups);
        this.settings.hiddenActions = parseStringList(data?.hiddenActions);
        this.settings.actionOrder = parseStringList(data?.actionOrder);
        const position = data?.floatingPosition as { x?: unknown; y?: unknown } | undefined;
        this.settings.floatingPosition =
            position && Number.isFinite(Number(position.x)) && Number.isFinite(Number(position.y))
                ? { x: Number(position.x), y: Number(position.y) }
                : null;
        this.refreshLocale();
    }

    /** Применяет сохранённый язык интерфейса (после смены в настройках). */
    refreshLocale(): void {
        setLocale(resolveLocale(this.settings.language));
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    /** Открывает палитру вставки для редактора. */
    openPalette(editor: Editor): void {
        const items = this.getToolbarItems();
        new InsertPaletteModal(
            this.app,
            items,
            (item: Insertable) => this.insert(editor, item),
            t('modal.insertTitle'),
            editor.getSelection(),
            new Set(this.settings.favorites),
            (id) => void this.toggleFavorite(id),
        ).open();
    }

    /** Предлагает действия, подходящие выделенному тексту. */
    smartAction(editor: Editor): void {
        const selection = editor.getSelection();
        const items = suggestions(selection);
        if (items.length === 0) {
            new Notice(t('notice.smartNone'));
            return;
        }
        new ActionSuggestModal(this.app, items, (suggestion) => {
            editor.replaceSelection(suggestion.apply(selection));
            new Notice(t('notice.smartDone', { label: suggestion.label }));
        }).open();
    }

    /** Вставляет элемент в курсор / вокруг выделения и ставит курсор. */
    insert(editor: Editor, item: Insertable): void {
        const { text, cursorOffset } = applyInsertable(item, editor.getSelection());
        const from = editor.getCursor('from');
        editor.replaceSelection(text);
        editor.setCursor(editor.offsetToPos(editor.posToOffset(from) + cursorOffset));
        this.rememberRecent(`insert:${item.id}`);
        new Notice(t('notice.inserted', { label: item.label }));
    }

    /** Вставляет готовый текст в выделение; `cursorBack` отводит курсор назад. */
    insertText(editor: Editor, text: string, cursorBack = 0): void {
        editor.replaceSelection(text);
        if (cursorBack > 0) {
            const cursor = editor.getCursor('to');
            editor.setCursor(editor.offsetToPos(editor.posToOffset(cursor) - cursorBack));
        }
    }

    /** Элементы `vl-tools`: спецсимволы (+ свои) и сниппеты. */
    getToolbarItems(): Insertable[] {
        return [
            ...allInsertables(this.settings.symbolFormat),
            ...customSymbolInsertables(this.settings.customSymbols),
            ...this.settings.snippets.map(snippetToInsertable),
        ];
    }

    /**
     * Действия панели: вставки `vl-tools` и сниппетов + внешние команды.
     * Группы упорядочены (`categoryOrder`), сверху — «Недавние» (если включено).
     */
    getToolbarActions(): ToolbarAction[] {
        const actions: ToolbarAction[] = this.getToolbarItems().map((item) => ({
            id: `insert:${item.id}`,
            category: item.category,
            tab: 'insert',
            toolbarId: 'vl-tools',
            groupId: 'symbols',
            label: item.label,
            hint: item.hint,
            icon: iconFor(item.id, item.category),
            run: () => this.insertIntoActiveEditor(item),
        }));
        for (const command of this.settings.externalCommands) {
            actions.push({
                id: `command:${command.id}`,
                category: command.category || EXTERNAL_CATEGORY,
                tab: 'insert',
                toolbarId: 'vl-tools',
                groupId: 'external',
                label: command.label || appCommandName(this.app, command.id),
                hint: command.id,
                icon: command.icon || 'puzzle',
                run: () => this.runExternalCommand(command.id),
            });
        }

        // Провайдеры внешних VL-плагинов (уровень 1): кнопки с группами/иконками.
        const knownExternal = new Set(this.settings.externalCommands.map((command) => command.id));
        for (const provider of this.externalHandlers.list()) {
            for (const item of providerToolbarItems(provider)) {
                if (item.command && knownExternal.has(item.command)) continue;
                actions.push({
                    id: `handler-ext:${item.id}`,
                    category: item.category,
                    tab: 'insert',
                    toolbarId: provider.pluginId,
                    groupId: 'external',
                    label: item.title,
                    hint: item.command,
                    icon: item.icon,
                    run: () => {
                        const editor = this.activeEditor();
                        void item.run({ editor, selection: editor?.getSelection() ?? '' });
                    },
                });
            }
        }

        // Обработчики с флагом `toolbar` — кнопки панели (формат, регистр…).
        const context = createContext(this.app, this.activeEditor());
        for (const handler of this.registry.list()) {
            if (!handler.toolbar) continue;
            const titleKey = groupTitleKey(handler.group);
            actions.push({
                id: `handler:${handler.id}`,
                category: titleKey ? t(titleKey) : handler.group,
                tab: tabForGroup(handler.group),
                toolbarId: 'vl-tools',
                groupId: handler.group,
                label: t(handler.titleKey, handler.titleParams),
                hint: handler.descKey ? t(handler.descKey) : undefined,
                icon: handler.icon ?? 'dot',
                active: handler.isActive?.(context) ?? false,
                run: () => void handler.run?.(createContext(this.app, this.activeEditor())),
            });
        }

        return organizeActions(actions, {
            groupOrder: this.getToolbarCategories(),
            hiddenGroups: this.settings.hiddenToolbarGroups,
            hiddenActions: this.settings.hiddenActions,
            actionOrder: this.settings.actionOrder,
            favorites: this.settings.favorites,
            onlyFavorites: this.settings.toolbarOnlyFavorites,
            recent: this.settings.recent,
            showRecent: this.settings.showRecent,
            recentTitle: RECENT_CATEGORY,
        });
    }

    /** Тулбары горизонтальной панели: `vl-tools` + по одному на внешний плагин. */
    getToolbars(): ToolbarModel[] {
        const actions = this.getToolbarActions();
        const toolbars: ToolbarModel[] = [
            {
                id: 'vl-tools',
                title: 'VL Tools',
                actions: actions.filter((action) => (action.toolbarId ?? 'vl-tools') === 'vl-tools'),
            },
        ];
        for (const provider of this.externalHandlers.list()) {
            const items = actions.filter((action) => action.toolbarId === provider.pluginId);
            if (items.length > 0) toolbars.push({ id: provider.pluginId, title: provider.pluginName, actions: items });
        }
        return toolbars;
    }

    /** Показать/скрыть горизонтальную панель. */
    toggleTopToolbar(): void {
        this.setTopToolbar(!this.settings.topToolbar);
    }

    /** Включает/выключает горизонтальную панель. */
    setTopToolbar(on: boolean): void {
        this.settings.topToolbar = on;
        void this.saveSettings();
        if (on) this.topToolbar?.open();
        else this.topToolbar?.close();
    }

    /** Переключает действие в избранном. */
    async toggleFavorite(id: string): Promise<void> {
        const favorites = this.settings.favorites.filter((value) => value !== id);
        if (favorites.length === this.settings.favorites.length) favorites.push(id);
        this.settings.favorites = favorites;
        await this.saveSettings();
        this.refreshToolbars();
    }

    /** Категории панели в текущем порядке (`categoryOrder`, затем новые). */
    getToolbarCategories(): string[] {
        const present = new Set<string>();
        for (const item of this.getToolbarItems()) present.add(item.category);
        for (const command of this.settings.externalCommands) {
            present.add(command.category || EXTERNAL_CATEGORY);
        }
        for (const provider of this.externalHandlers.list()) {
            for (const item of providerToolbarItems(provider)) present.add(item.category);
        }
        for (const handler of this.registry.list()) {
            if (!handler.toolbar) continue;
            const titleKey = groupTitleKey(handler.group);
            present.add(titleKey ? t(titleKey) : handler.group);
        }
        const order = this.settings.categoryOrder.filter((category) => present.has(category));
        const rest = [...present].filter((category) => !order.includes(category));
        return [...order, ...rest];
    }

    /** Запоминает действие как недавнее (в начало, не более 10). */
    private rememberRecent(id: string): void {
        this.settings.recent = [id, ...this.settings.recent.filter((x) => x !== id)].slice(0, 10);
        void this.saveSettings();
        this.refreshToolbars();
    }

    /** Выполняет внешнюю команду Obsidian (например, `rutypograph-ob:apply-typography`). */
    runExternalCommand(id: string): void {
        if (!executeAppCommand(this.app, id)) {
            new Notice(t('notice.commandUnavailable', { id }));
            return;
        }
        this.rememberRecent(`command:${id}`);
    }

    /** Активный редактор заметки (или `null`). */
    activeEditor(): Editor | null {
        return this.app.workspace.getActiveViewOfType(MarkdownView)?.editor ?? null;
    }

    /** Вставляет элемент в активный редактор (используется панелью). */
    insertIntoActiveEditor(item: Insertable): void {
        const editor = this.activeEditor();
        if (!editor) {
            new Notice(t('notice.editorRequired'));
            return;
        }
        this.insert(editor, item);
    }

    /**
     * Добавляет в панель команды вставки VL из `vl-markdown` (групповые) —
     * как внешние. Так тулбар остаётся универсальным, а знание диалекта живёт
     * в рендерере.
     */
    async addVlMarkdownCommands(): Promise<void> {
        const registry = (this.app as unknown as {
            commands?: { listCommands(): { id: string; name: string }[] };
        }).commands;
        const commands = registry?.listCommands().filter((command) => command.id.startsWith('vl-markdown:vl-insert'));
        if (!commands || commands.length === 0) {
            new Notice(t('notice.vlNone'));
            return;
        }
        for (const command of commands) {
            if (!this.settings.externalCommands.some((c) => c.id === command.id)) {
                this.settings.externalCommands.push({ id: command.id, label: command.name, category: 'VL Markdown' });
            }
        }
        await this.saveSettings();
        this.refreshToolbars();
        new Notice(t('notice.vlAdded', { count: commands.length }));
    }

    /** Открывает (или показывает уже открытую) панель VL Tools. */
    async activateToolbar(): Promise<void> {
        const existing = this.app.workspace.getLeavesOfType(VL_TOOLS_TOOLBAR_VIEW);
        if (existing.length > 0) {
            await this.app.workspace.revealLeaf(existing[0]);
            return;
        }
        const leaf = this.app.workspace.getRightLeaf(false);
        if (!leaf) return;
        await leaf.setViewState({ type: VL_TOOLS_TOOLBAR_VIEW, active: true });
        await this.app.workspace.revealLeaf(leaf);
    }

    /** Перерисовывает открытые панели (например, после правки сниппетов). */
    refreshToolbars(): void {
        for (const leaf of this.app.workspace.getLeavesOfType(VL_TOOLS_TOOLBAR_VIEW)) {
            (leaf.view as VlToolsToolbarView).refresh();
        }
        this.floatingToolbar?.refresh();
        this.topToolbar?.refresh();
    }

    /** Запоминает позицию плавающего тулбара. */
    async setFloatingPosition(position: { x: number; y: number }): Promise<void> {
        this.settings.floatingPosition = position;
        await this.saveSettings();
    }

    /** Показать/скрыть плавающий тулбар. */
    toggleFloatingToolbar(): void {
        this.floatingToolbar?.toggle();
    }

    /** Выгружает переносимые настройки (сниппеты, команды, избранное) в файл vault. */
    async exportConfig(): Promise<void> {
        const text = serializePortable({
            snippets: this.settings.snippets,
            externalCommands: this.settings.externalCommands,
            favorites: this.settings.favorites,
            categoryOrder: this.settings.categoryOrder,
        });
        await this.app.vault.adapter.write(EXPORT_PATH, text);
        new Notice(t('notice.exported', { path: EXPORT_PATH }));
    }

    /** Загружает переносимые настройки из файла vault. */
    async importConfig(): Promise<void> {
        let raw: string;
        try {
            raw = await this.app.vault.adapter.read(EXPORT_PATH);
        } catch {
            new Notice(t('notice.exportMissing', { path: EXPORT_PATH }));
            return;
        }
        const parsed = parsePortable(raw);
        if (!parsed) {
            new Notice(t('notice.importFailed'));
            return;
        }
        this.settings.snippets = parsed.snippets;
        this.settings.externalCommands = parsed.externalCommands;
        this.settings.favorites = parsed.favorites;
        this.settings.categoryOrder = parsed.categoryOrder;
        await this.saveSettings();
        this.refreshToolbars();
        new Notice(t('notice.imported'));
    }

    /**
     * Применяет трансформер ко всей заметке **блочно**: меняются только те
     * блоки, что изменились, — остальной текст остаётся как есть (минимум диффа).
     */
    applyBlockTransform(editor: Editor, fn: (text: string) => string, label: string): void {
        const edits = planBlockEdits(editor.getValue(), fn);
        if (edits.length === 0) {
            new Notice(t('notice.noChanges', { label }));
            return;
        }
        for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
            editor.replaceRange(edit.text, editor.offsetToPos(edit.start), editor.offsetToPos(edit.end));
        }
        new Notice(t('notice.blocksChanged', { label, count: edits.length }));
    }

    /**
     * Блочная типографская чистка активного файла через vault (без фокуса
     * редактора): читает, планирует правки и записывает `applyBlockEdits`.
     */
    async applyBlockTransformToFile(): Promise<void> {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
            new Notice(t('notice.noActiveFile'));
            return;
        }
        const source = await this.app.vault.read(file);
        const edits = planBlockEdits(source, typographer);
        if (edits.length === 0) {
            new Notice(t('notice.noChangesShort'));
            return;
        }
        await this.app.vault.modify(file, applyBlockEdits(source, edits));
        new Notice(t('notice.blocksChangedShort', { count: edits.length }));
    }

    /** Оборачивает выделение запретом переноса (`<nobr>`). */
    noBreak(editor: Editor): void {
        editor.replaceSelection(wrapNoBreak(editor.getSelection()));
        new Notice(t('notice.noBreak'));
    }

    /** Очищает спецсимволы в выделении. */
    cleanup(editor: Editor): void {
        const selection = editor.getSelection();
        const cleaned = cleanupSpecialSymbols(selection);
        if (cleaned === selection) {
            new Notice(t('notice.noSpecial'));
            return;
        }
        editor.replaceSelection(cleaned);
        new Notice(t('notice.cleaned'));
    }

    /** Создаёт таблицу из выделения (через диалог параметров). */
    createTable(editor: Editor): void {
        const selection = editor.getSelection();
        if (parseCells(selection).length === 0) {
            new Notice(t('notice.selectLines'));
            return;
        }

        new TableOptionsModal(
            this.app,
            (separator) => parseCells(selection, separator).length,
            (options: ConversionOptions) => {
                const cells = parseCells(selection, options.separator);
                editor.replaceSelection(surroundWithBlankLines(buildTable(cells, options)));
                const rows = Math.ceil(cells.length / options.columns);
                new Notice(t('notice.tableCreated', { columns: options.columns, rows }));
            },
        ).open();
    }

    /** Преобразует Markdown-таблицу в построчный текст. */
    tableToText(editor: Editor): void {
        const cells = tableToLines(editor.getSelection());
        if (cells.length === 0) {
            new Notice(t('notice.selectTable'));
            return;
        }
        editor.replaceSelection(cells.join('\n'));
        new Notice(t('notice.rows', { count: cells.length }));
    }

    /** Блок таблицы вокруг курсора: начало, строки, индексы строки и столбца. */
    private tableBlock(editor: Editor): { startLine: number; lines: string[]; rowIndex: number; columnIndex: number } | null {
        const cursor = editor.getCursor();
        const lines = editor.getValue().split('\n');
        const line = lines[cursor.line];
        if (!line?.includes('|')) return null;
        let start = cursor.line;
        while (start > 0 && lines[start - 1].includes('|') && lines[start - 1].trim().length > 0) start -= 1;
        let end = cursor.line;
        while (end < lines.length - 1 && lines[end + 1].includes('|') && lines[end + 1].trim().length > 0) end += 1;
        const block = lines.slice(start, end + 1);
        if (block.length < 2) return null;
        const bars = (line.slice(0, cursor.ch).match(/\|/g) ?? []).length;
        return { startLine: start, lines: block, rowIndex: cursor.line - start, columnIndex: Math.max(0, bars - 1) };
    }

    /** Применяет операцию к таблице у курсора. */
    private editTable(
        editor: Editor,
        op: (rows: string[][], rowIndex: number, columnIndex: number) => string[][],
    ): void {
        const info = this.tableBlock(editor);
        if (!info) {
            new Notice(t('notice.selectTable'));
            return;
        }
        const rows = parseTable(info.lines.join('\n'));
        const text = rebuildTable(op(rows, info.rowIndex, info.columnIndex));
        const last = info.startLine + info.lines.length - 1;
        editor.replaceRange(text, { line: info.startLine, ch: 0 }, { line: last, ch: editor.getLine(last).length });
    }

    /** Вставляет пустую строку ниже текущей. */
    tableInsertRow(editor: Editor): void {
        this.editTable(editor, (rows, rowIndex) => insertRow(rows, rowIndex));
    }

    /** Вставляет пустую строку выше текущей. */
    tableInsertRowAbove(editor: Editor): void {
        this.editTable(editor, (rows, rowIndex) => insertRowAbove(rows, rowIndex));
    }

    /** Удаляет строку данных таблицы у курсора. */
    tableDeleteRow(editor: Editor): void {
        this.editTable(editor, (rows, rowIndex) => deleteRow(rows, rowIndex));
    }

    /** Добавляет столбец справа от текущего. */
    tableInsertColumn(editor: Editor): void {
        this.editTable(editor, (rows, _rowIndex, columnIndex) => insertColumn(rows, columnIndex + 1));
    }

    /** Добавляет столбец слева от текущего. */
    tableInsertColumnLeft(editor: Editor): void {
        this.editTable(editor, (rows, _rowIndex, columnIndex) => insertColumn(rows, columnIndex));
    }

    /** Удаляет текущий столбец таблицы. */
    tableDeleteColumn(editor: Editor): void {
        this.editTable(editor, (rows, _rowIndex, columnIndex) => deleteColumn(rows, columnIndex));
    }

    /** Сортирует строки таблицы у курсора по первому столбцу (возрастание). */
    tableSort(editor: Editor): void {
        this.editTable(editor, (rows) => sortRows(rows, 0, 1));
    }

    /** Переключает наличие шапки таблицы у курсора. */
    tableToggleHeader(editor: Editor): void {
        this.editTable(editor, (rows) => toggleHeaderRow(rows));
    }

    /** Вставляет оглавление заметки в позицию курсора. */
    insertTableOfContents(editor: Editor): void {
        const toc = buildToc(editor.getValue());
        if (!toc) {
            new Notice(t('notice.noHeadings'));
            return;
        }
        this.insertText(editor, toc);
    }

    /** Применяет трансформер к выделению. */
    transform(editor: Editor, fn: (text: string) => string, label: string): void {
        const selection = editor.getSelection();
        if (!selection) {
            new Notice(t('notice.selectText'));
            return;
        }
        const out = fn(selection);
        if (out === selection) {
            new Notice(t('notice.unchanged', { label }));
            return;
        }
        editor.replaceSelection(out);
        new Notice(t('notice.applied', { label }));
    }

    /**
     * Переключает инлайновое форматирование: оборачивает выделение маркером
     * (или снимает его) либо вставляет пустую пару и ставит курсор внутрь.
     */
    toggleInlineMark(editor: Editor, mark: InlineMark): void {
        const selection = editor.getSelection();
        if (!selection) {
            editor.replaceSelection(`${mark.open}${mark.close}`);
            const cursor = editor.getCursor('to');
            editor.setCursor(editor.offsetToPos(editor.posToOffset(cursor) - mark.close.length));
            return;
        }
        editor.replaceSelection(toggleInline(selection, mark));
    }

    /** Кладёт выделение в буфер обмена в выбранной форме. */
    async copy(editor: Editor, format: CopyFormat): Promise<void> {
        const selection = editor.getSelection();
        if (!selection) {
            new Notice(t('notice.selectText'));
            return;
        }
        await navigator.clipboard.writeText(formatCopy(selection, format));
        new Notice(t('notice.copied', { format: copyFormatLabel(format) }));
    }

    private addContextMenu(menu: Menu, editor: Editor): void {
        const selection = editor.getSelection();

        for (const suggestion of menuSuggestions(selection)) {
            menu.addItem((item) =>
                item
                    .setTitle(t('menu.smart', { label: suggestion.label }))
                    .setIcon('wand-2')
                    .onClick(() => {
                        editor.replaceSelection(suggestion.apply(selection));
                        new Notice(t('notice.smartDone', { label: suggestion.label }));
                    }),
            );
        }

        menu.addItem((item) =>
            item
                .setTitle(t('menu.insert'))
                .setIcon('plus')
                .onClick(() => this.openPalette(editor)),
        );
        menu.addItem((item) =>
            item
                .setTitle(t('menu.typographer'))
                .setIcon('sparkles')
                .setDisabled(!selection)
                .onClick(() => this.transform(editor, typographer, t('action.typographer'))),
        );
    }
}
