import { Editor, MarkdownView, Menu, Notice, Plugin } from 'obsidian';

import { applyBlockEdits, planBlockEdits } from './block-edit';
import {
    activeWrapIds,
    allInsertables,
    applyInsertable,
    customSymbolInsertables,
    filterEnabledCategories,
    Insertable,
    parseCustomSymbols,
    slugify,
} from './catalog';
import { COPY_FORMAT_LABELS, CopyFormat, formatCopy } from './clipboard';
import { assignAuthorColor, colorForAuthor } from './colors';
import { appCommandName, executeAppCommand } from './command-picker-modal';
import { emptyConfig, readConfig, writeConfig, type VlToolsConfig } from './config';
import { EXTERNAL_CATEGORY, parseExternalCommands } from './external';
import { FloatingToolbar } from './floating-toolbar';
import { FrontmatterModal } from './frontmatter-modal';
import { GridModal } from './grid-modal';
import { iconFor, RECENT_CATEGORY } from './icons';
import { aliasCommandId, aliasCommandName, LEGACY_ALIASES } from './legacy';
import { INSERT_PALETTE_TITLE, InsertPaletteModal } from './modal';
import { typographer } from './normalize';
import { EXPORT_PATH, parsePortable, serializePortable } from './portable';
import { menuSuggestions, suggestions } from './recognize';
import { parseReviews, ReviewNote, unwrapReviews, wrapReview } from './review';
import { REVIEW_ADD_TITLE, REVIEW_EDIT_TITLE, ReviewModal } from './review-modal';
import { DEFAULT_SETTINGS, VlToolsSettings, VlToolsSettingTab, type CommandMode } from './settings';
import { parseSnippets, snippetToInsertable, type Snippet } from './snippets';
import { cleanupSpecialSymbols, wrapNoBreak } from './symbols';
import { ActionSuggestModal } from './suggest-modal';
import { type ToolbarAction } from './toolbar-action';
import { VL_TOOLS_TOOLBAR_VIEW, VlToolsToolbarView } from './toolbar-view';
import { parseStringList, applyFavorites } from './util';
import { describeFence, getVlMarkdownApi } from './vl-markdown';
import { csvToTable, escapeMarkdown, stripVlMarkup, unescapeMarkdown } from './transform';
import {
    buildTable,
    ConversionOptions,
    parseCells,
    surroundWithBlankLines,
    tableToLines,
} from './table';
import { TableOptionsModal } from './table-modal';

/**
 * VL Tools — вставка, преобразование и копирование символов и конструкций
 * VL Markdown. Текущий каркас: палитра вставки (спецсимволы + базовые
 * конструкции), очистка спецсимволов, запрет переноса, текст ↔ таблица,
 * редакционные примечания к фрагменту. Конструкции extras — этап T2
 * (см. `docs/vl-tools-plan.md`).
 */
export default class VlToolsPlugin extends Plugin {
    settings!: VlToolsSettings;
    private config: VlToolsConfig = emptyConfig();
    private registeredCommandIds = new Set<string>();
    private appliedCommandMode: CommandMode | null = null;
    private floatingToolbar: FloatingToolbar | null = null;

    async onload(): Promise<void> {
        await this.loadSettings();
        await this.reloadConfig();
        this.addSettingTab(new VlToolsSettingTab(this.app, this));
        this.registerMarkdownPostProcessor((el) => this.colorizeReviews(el));
        this.registerEvent(
            this.app.vault.on('modify', (file) => {
                if (file.path === this.settings.configPath) void this.reloadConfig();
            }),
        );

        this.addCommand({
            id: 'insert',
            name: 'Вставить символ или конструкцию',
            editorCallback: (editor: Editor) => this.openPalette(editor),
        });

        this.addCommand({
            id: 'smart-action',
            name: 'Умное действие по выделению',
            editorCheckCallback: (checking: boolean, editor: Editor) =>
                this.withSelection(checking, editor, () => this.smartAction(editor)),
        });

        this.addCommand({
            id: 'no-break-selection',
            name: 'Запрет переноса для выделенного',
            editorCheckCallback: (checking: boolean, editor: Editor) =>
                this.withSelection(checking, editor, () => this.noBreak(editor)),
        });

        this.addCommand({
            id: 'cleanup-special-symbols',
            name: 'Очистка спецсимволов в выбранном',
            editorCheckCallback: (checking: boolean, editor: Editor) =>
                this.withSelection(checking, editor, () => this.cleanup(editor)),
        });

        this.addCommand({
            id: 'create-table-from-selection',
            name: 'Таблица из выделения',
            editorCallback: (editor: Editor) => this.createTable(editor),
        });

        this.addCommand({
            id: 'create-text-from-table',
            name: 'Таблица → текст',
            editorCallback: (editor: Editor) => this.tableToText(editor),
        });

        this.addCommand({
            id: 'add-review',
            name: 'Добавить редакционное примечание',
            editorCallback: (editor: Editor) => this.addReview(editor),
        });

        this.addCommand({
            id: 'remove-review',
            name: 'Убрать редакционное примечание',
            editorCheckCallback: (checking: boolean, editor: Editor) =>
                this.reviewCheck(checking, editor, () => this.removeReview(editor)),
        });

        this.addCommand({
            id: 'edit-review',
            name: 'Изменить редакционное примечание',
            editorCheckCallback: (checking: boolean, editor: Editor) =>
                this.reviewCheck(checking, editor, () => this.editReview(editor)),
        });

        this.addCommand({
            id: 'csv-to-table',
            name: 'CSV → таблица',
            editorCallback: (editor: Editor) =>
                this.transform(editor, (text) => csvToTable(text, ',', false), 'CSV → таблица'),
        });

        this.addCommand({
            id: 'escape-markdown',
            name: 'Экранировать Markdown',
            editorCallback: (editor: Editor) =>
                this.transform(editor, escapeMarkdown, 'экранировано'),
        });

        this.addCommand({
            id: 'unescape-markdown',
            name: 'Снять экранирование Markdown',
            editorCallback: (editor: Editor) =>
                this.transform(editor, unescapeMarkdown, 'экранирование снято'),
        });

        this.addCommand({
            id: 'strip-vl-markup',
            name: 'Снять VL-разметку',
            editorCallback: (editor: Editor) =>
                this.transform(editor, stripVlMarkup, 'VL-разметка снята'),
        });

        this.addCommand({
            id: 'typographer',
            name: 'Типографская чистка',
            editorCallback: (editor: Editor) =>
                this.transform(editor, typographer, 'типографская чистка'),
        });

        this.addCommand({
            id: 'grid-wizard',
            name: 'Сетка… (мастер)',
            editorCallback: (editor: Editor) =>
                new GridModal(this.app, (markup) => {
                    editor.replaceSelection(`\n${markup}`);
                    new Notice('VL Tools: сетка вставлена.');
                }).open(),
        });

        this.addCommand({
            id: 'frontmatter-wizard',
            name: 'Frontmatter… (мастер)',
            editorCallback: (editor: Editor) =>
                new FrontmatterModal(this.app, (markup) => {
                    if (!markup) {
                        new Notice('VL Tools: шапка пуста.');
                        return;
                    }
                    editor.replaceRange(markup, { line: 0, ch: 0 }, { line: 0, ch: 0 });
                    new Notice('VL Tools: frontmatter вставлен.');
                }).open(),
        });

        this.addCommand({
            id: 'export-config',
            name: 'Экспорт настроек (сниппеты, команды, избранное)',
            callback: () => void this.exportConfig(),
        });

        this.addCommand({
            id: 'import-config',
            name: 'Импорт настроек (сниппеты, команды, избранное)',
            callback: () => void this.importConfig(),
        });

        this.addCommand({
            id: 'detect-construct',
            name: 'Конструкция под курсором (vl-markdown)',
            editorCallback: (editor: Editor) => this.detectConstruct(editor),
        });

        for (const format of ['markdown', 'plain', 'html', 'inline-code'] as CopyFormat[]) {
            this.addCommand({
                id: `copy-${format}`,
                name: `Копировать как ${COPY_FORMAT_LABELS[format]}`,
                editorCheckCallback: (checking: boolean, editor: Editor) =>
                    this.withSelection(checking, editor, () => void this.copy(editor, format)),
            });
        }

        for (const snippet of this.settings.snippets) {
            this.addCommand({
                id: `insert-snippet-${snippet.id}`,
                name: `Вставить сниппет: ${snippet.name}`,
                editorCallback: (editor: Editor) => this.insert(editor, snippetToInsertable(snippet)),
            });
        }

        this.addCommand({
            id: 'typographer-note',
            name: 'Типографская чистка заметки (блочно)',
            editorCallback: (editor: Editor) =>
                this.applyBlockTransform(editor, typographer, 'типографская чистка'),
        });

        this.addCommand({
            id: 'typographer-file',
            name: 'Типографская чистка файла (vault, блочно)',
            callback: () => void this.applyBlockTransformToFile(),
        });

        this.registerView(VL_TOOLS_TOOLBAR_VIEW, (leaf) => new VlToolsToolbarView(leaf, this));
        this.addRibbonIcon('wand-2', 'VL Tools: панель', () => void this.activateToolbar());
        this.addCommand({
            id: 'open-toolbar',
            name: 'Открыть панель вставки',
            callback: () => void this.activateToolbar(),
        });

        this.floatingToolbar = new FloatingToolbar(this.app, this);
        this.addRibbonIcon('grip-horizontal', 'VL Tools: плавающий тулбар', () =>
            this.floatingToolbar?.toggle(),
        );
        this.addCommand({
            id: 'toggle-floating-toolbar',
            name: 'Плавающий тулбар: показать/скрыть',
            callback: () => this.floatingToolbar?.toggle(),
        });
        this.appliedCommandMode = this.settings.commandMode;
        this.registerCommandsForMode();
        if (this.settings.legacyAliasCommands) this.registerLegacyAliases();

        if (this.settings.toolbarOpenOnStartup) {
            this.app.workspace.onLayoutReady(() => void this.activateToolbar());
        }

        this.registerEvent(
            this.app.workspace.on('editor-change', () => {
                this.refreshActive();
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
        this.settings.enabledCategories = parseStringList(data?.enabledCategories);
        this.settings.customSymbols = parseCustomSymbols(data?.customSymbols);
        const position = data?.floatingPosition as { x?: unknown; y?: unknown } | undefined;
        this.settings.floatingPosition =
            position && Number.isFinite(Number(position.x)) && Number.isFinite(Number(position.y))
                ? { x: Number(position.x), y: Number(position.y) }
                : null;
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    /** (Пере)читает vault-глобальный конфиг. */
    async reloadConfig(): Promise<void> {
        this.config = await readConfig(this.app, this.settings.configPath);
    }

    /** Переопределения цветов из vault-конфига (общие для всех авторов). */
    getAuthorColors(): Record<string, string> {
        return this.config.authors;
    }

    /** Записывает vault-конфиг. */
    private async saveConfig(): Promise<void> {
        await writeConfig(this.app, this.settings.configPath, this.config);
    }

    /** Задаёт/убирает цвет автора в vault-конфиге (`color = null` — убрать). */
    async setAuthorColor(name: string, color: string | null): Promise<void> {
        if (!name) return;
        if (color) this.config.authors[name] = color;
        else delete this.config.authors[name];
        await this.saveConfig();
    }

    /** Автоназначение цвета новому автору: первый свободный из палитры → в конфиг. */
    private ensureAuthorColor(author: string): void {
        if (!author) return;
        const before = this.config.authors[author];
        assignAuthorColor(author, this.config.authors);
        if (this.config.authors[author] !== before) void this.saveConfig();
    }

    /**
     * Раскрашивает примечания по автору: явный `data-color`, иначе —
     * переопределение из vault-конфига, иначе — детерминированно из имени.
     * Цвет — в CSS-переменную `--vl-review-color`.
     */
    private colorizeReviews(el: HTMLElement): void {
        const spans = Array.from(el.querySelectorAll<HTMLElement>('.vl-review'));
        if (el.matches('.vl-review')) spans.unshift(el);

        for (const span of spans) {
            const color =
                span.getAttribute('data-color') ||
                colorForAuthor(span.getAttribute('data-author') ?? '', this.config.authors);
            if (color) span.style.setProperty('--vl-review-color', color);
        }
    }

    /**
     * Общий каркас команд, работающих с выделением: команда доступна только
     * при непустом выделении, а действие выполняется вне проверки.
     */
    private withSelection(checking: boolean, editor: Editor, action: () => void): boolean {
        if (!editor.getSelection()) return false;
        if (!checking) action();
        return true;
    }

    private openPalette(editor: Editor): void {
        const items = [...allInsertables(), ...this.settings.snippets.map(snippetToInsertable)];
        new InsertPaletteModal(
            this.app,
            items,
            (item: Insertable) => this.insert(editor, item),
            INSERT_PALETTE_TITLE,
            editor.getSelection(),
            new Set(this.settings.favorites),
            (id) => void this.toggleFavorite(id),
        ).open();
    }

    /** Предлагает действия, подходящие выделенному тексту. */
    private smartAction(editor: Editor): void {
        const selection = editor.getSelection();
        const items = suggestions(selection);
        if (items.length === 0) {
            new Notice('VL Tools: подходящих действий не найдено.');
            return;
        }
        new ActionSuggestModal(this.app, items, (suggestion) => {
            editor.replaceSelection(suggestion.apply(selection));
            new Notice(`VL Tools: ${suggestion.label}.`);
        }).open();
    }

    /** Вставляет элемент в курсор / вокруг выделения и ставит курсор. */
    private insert(editor: Editor, item: Insertable): void {
        const { text, cursorOffset } = applyInsertable(item, editor.getSelection());
        const from = editor.getCursor('from');
        editor.replaceSelection(text);
        editor.setCursor(editor.offsetToPos(editor.posToOffset(from) + cursorOffset));
        this.rememberRecent(`insert:${item.id}`);
        new Notice(`VL Tools: вставлено — ${item.label}.`);
    }

    /** Элементы для панели и палитры: каталог (символы + конструкции + свои) и сниппеты. */
    getToolbarItems(): Insertable[] {
        const catalog = filterEnabledCategories(
            [...allInsertables(this.settings.symbolFormat), ...customSymbolInsertables(this.settings.customSymbols)],
            this.settings.enabledCategories,
        );
        return [...catalog, ...this.settings.snippets.map(snippetToInsertable)];
    }

    /** Категории каталога (без сниппетов и внешних команд) — для настроек. */
    getCatalogCategories(): string[] {
        const categories = new Set<string>();
        const items = [
            ...allInsertables(this.settings.symbolFormat),
            ...customSymbolInsertables(this.settings.customSymbols),
        ];
        for (const item of items) categories.add(item.category);
        return [...categories];
    }

    /**
     * Действия панели: вставки каталога и сниппетов + внешние команды.
     * Группы упорядочены (`categoryOrder`), сверху — «Недавние» (если включено).
     */
    getToolbarActions(): ToolbarAction[] {
        const actions: ToolbarAction[] = this.getToolbarItems().map((item) => ({
            id: `insert:${item.id}`,
            category: item.category,
            label: item.label,
            hint: item.hint,
            icon: iconFor(item.id, item.category),
            run: () => this.insertIntoActiveEditor(item),
        }));
        for (const command of this.settings.externalCommands) {
            actions.push({
                id: `command:${command.id}`,
                category: command.category || EXTERNAL_CATEGORY,
                label: command.label || appCommandName(this.app, command.id),
                hint: command.id,
                icon: command.icon || 'puzzle',
                run: () => this.runExternalCommand(command.id),
            });
        }

        const visible = applyFavorites(actions, this.settings.favorites, this.settings.toolbarOnlyFavorites);
        const order = this.getToolbarCategories();
        const sorted = [...visible].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));

        const byId = new Map(visible.map((action) => [action.id, action]));
        const recent = this.settings.showRecent
            ? this.settings.recent
                  .map((id) => byId.get(id))
                  .filter((action): action is ToolbarAction => Boolean(action))
            : [];

        return [...recent.map((action) => ({ ...action, category: RECENT_CATEGORY })), ...sorted];
    }

    /** Избранные действия панели. */
    getFavorites(): string[] {
        return this.settings.favorites;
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
        const order = this.settings.categoryOrder.filter((category) => present.has(category));
        const rest = [...present].filter((category) => !order.includes(category));
        return [...order, ...rest];
    }

    /** Контекст активного редактора: текст и смещения выделения. */
    getActiveContext(): { text: string; from: number; to: number } | null {
        const editor = this.app.workspace.getActiveViewOfType(MarkdownView)?.editor;
        if (!editor) return null;
        return {
            text: editor.getValue(),
            from: editor.posToOffset(editor.getCursor('from')),
            to: editor.posToOffset(editor.getCursor('to')),
        };
    }

    /** id действий-обёрток, активных на текущем выделении (подсветка кнопок). */
    getActiveWrapIds(): string[] {
        const context = this.getActiveContext();
        if (!context || context.from >= context.to) return [];
        return activeWrapIds(this.getToolbarItems(), context.text, context.from, context.to).map(
            (id) => `insert:${id}`,
        );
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
            new Notice(`VL Tools: команда недоступна — ${id}`);
            return;
        }
        this.rememberRecent(`command:${id}`);
    }

    /** Вставляет элемент в активный редактор (используется панелью). */
    insertIntoActiveEditor(item: Insertable): void {
        const editor = this.app.workspace.getActiveViewOfType(MarkdownView)?.editor;
        if (!editor) {
            new Notice('VL Tools: откройте заметку в режиме правки.');
            return;
        }
        this.insert(editor, item);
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
    }

    /** Обновляет подсветку активного форматирования в открытых панелях. */
    private refreshActive(): void {
        for (const leaf of this.app.workspace.getLeavesOfType(VL_TOOLS_TOOLBAR_VIEW)) {
            (leaf.view as VlToolsToolbarView).refresh();
        }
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
        new Notice(`VL Tools: настройки выгружены в ${EXPORT_PATH}`);
    }

    /** Загружает переносимые настройки из файла vault. */
    async importConfig(): Promise<void> {
        let raw: string;
        try {
            raw = await this.app.vault.adapter.read(EXPORT_PATH);
        } catch {
            new Notice(`VL Tools: файл ${EXPORT_PATH} не найден.`);
            return;
        }
        const parsed = parsePortable(raw);
        if (!parsed) {
            new Notice('VL Tools: не удалось прочитать файл настроек.');
            return;
        }
        this.settings.snippets = parsed.snippets;
        this.settings.externalCommands = parsed.externalCommands;
        this.settings.favorites = parsed.favorites;
        this.settings.categoryOrder = parsed.categoryOrder;
        await this.saveSettings();
        this.refreshToolbars();
        new Notice('VL Tools: настройки загружены.');
    }

    /** Сообщает конструкцию vl-markdown под курсором (если плагин доступен). */
    private detectConstruct(editor: Editor): void {
        const api = getVlMarkdownApi(this.app);
        if (!api) {
            new Notice('VL Tools: vl-markdown не установлен.');
            return;
        }
        const offset = editor.posToOffset(editor.getCursor());
        const fence = api.fenceAt(editor.getValue(), offset);
        if (!fence) {
            new Notice('VL Tools: конструкция не найдена.');
            return;
        }
        new Notice(`VL Tools: ${describeFence(fence)}`);
    }

    /**
     * Регистрирует команды вставки по выбранному режиму: `off` — ничего,
     * `grouped` — по команде на категорию (с выбором внутри), `all` — каждый
     * элемент отдельной командой. Уже зарегистрированные не дублируются.
     */
    private registerCommandsForMode(): void {
        const mode = this.settings.commandMode;
        if (mode === 'off') return;

        if (mode === 'all') {
            for (const item of allInsertables()) {
                this.addInsertCommand(`insert-${slugify(item.id)}`, `Вставить: ${item.label}`, item);
            }
            return;
        }

        for (const category of this.catalogCategories()) {
            const id = `insert-cat-${slugify(category)}`;
            this.registerCommand(id, `Вставить: ${category}…`, (editor) =>
                this.openCategoryPalette(editor, category),
            );
        }
    }

    /** Регистрирует команду вставки элемента (если ещё не зарегистрирована). */
    private addInsertCommand(id: string, name: string, item: Insertable): void {
        this.registerCommand(id, name, (editor) => this.insert(editor, item));
    }

    /** Добавляет команду с защитой от повторной регистрации. */
    private registerCommand(id: string, name: string, action: (editor: Editor) => void): void {
        if (this.registeredCommandIds.has(id)) return;
        this.registeredCommandIds.add(id);
        this.addCommand({ id, name, editorCallback: action });
    }

    /**
     * Применяет смену режима команд. Добавление действует сразу; сокращение —
     * после перезагрузки плагина (Obsidian не убирает команды).
     */
    refreshCommandRegistration(): void {
        if (this.settings.legacyAliasCommands) this.registerLegacyAliases();

        const mode = this.settings.commandMode;
        if (this.appliedCommandMode === mode) return;

        const shrinking =
            mode === 'off' || (this.appliedCommandMode === 'all' && mode === 'grouped');
        this.appliedCommandMode = mode;
        this.registerCommandsForMode();
        if (shrinking) {
            new Notice('VL Tools: часть команд уберётся после перезагрузки плагина.');
        }
    }

    /** Команды-алиасы старых плагинов (PasteTypo/Text2Table) для перепривязки хоткеев. */
    private registerLegacyAliases(): void {
        for (const alias of LEGACY_ALIASES) {
            const id = aliasCommandId(alias);
            if (this.registeredCommandIds.has(id)) continue;
            this.registeredCommandIds.add(id);
            this.addCommand({
                id,
                name: aliasCommandName(alias),
                callback: () => void executeAppCommand(this.app, `vl-tools:${alias.targetId}`),
            });
        }
    }

    /** Категории каталога (включая «Сниппеты») в порядке появления. */
    private catalogCategories(): string[] {
        const categories = new Set<string>();
        for (const item of this.getToolbarItems()) categories.add(item.category);
        return [...categories];
    }

    /** Палитра, отфильтрованная по категории (для групповых команд). */
    private openCategoryPalette(editor: Editor, category: string): void {
        const items = this.getToolbarItems().filter((item) => item.category === category);
        new InsertPaletteModal(
            this.app,
            items,
            (item: Insertable) => this.insert(editor, item),
            `VL Tools: ${category}`,
            editor.getSelection(),
            new Set(this.settings.favorites),
            (id) => void this.toggleFavorite(id),
        ).open();
    }

    /**
     * Применяет трансформер ко всей заметке **блочно**: меняются только те
     * блоки, что изменились, — остальной текст остаётся как есть (минимум диффа).
     */
    private applyBlockTransform(editor: Editor, fn: (text: string) => string, label: string): void {
        const edits = planBlockEdits(editor.getValue(), fn);
        if (edits.length === 0) {
            new Notice(`VL Tools: ${label} — изменений нет.`);
            return;
        }
        for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
            editor.replaceRange(edit.text, editor.offsetToPos(edit.start), editor.offsetToPos(edit.end));
        }
        new Notice(`VL Tools: ${label} — блоков изменено: ${edits.length}.`);
    }

    /**
     * Блочная типографская чистка активного файла через vault (без фокуса
     * редактора): читает, планирует правки и записывает `applyBlockEdits`.
     */
    private async applyBlockTransformToFile(): Promise<void> {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
            new Notice('VL Tools: нет активного файла.');
            return;
        }
        const source = await this.app.vault.read(file);
        const edits = planBlockEdits(source, typographer);
        if (edits.length === 0) {
            new Notice('VL Tools: изменений нет.');
            return;
        }
        await this.app.vault.modify(file, applyBlockEdits(source, edits));
        new Notice(`VL Tools: блоков изменено — ${edits.length}.`);
    }

    private noBreak(editor: Editor): void {
        editor.replaceSelection(wrapNoBreak(editor.getSelection()));
        new Notice('VL Tools: запрет переноса применён.');
    }

    private cleanup(editor: Editor): void {
        const selection = editor.getSelection();
        const cleaned = cleanupSpecialSymbols(selection);
        if (cleaned === selection) {
            new Notice('VL Tools: спецсимволов не найдено.');
            return;
        }
        editor.replaceSelection(cleaned);
        new Notice('VL Tools: спецсимволы очищены.');
    }

    private createTable(editor: Editor): void {
        const selection = editor.getSelection();
        if (parseCells(selection).length === 0) {
            new Notice('VL Tools: выделите строки — каждая станет ячейкой.');
            return;
        }

        new TableOptionsModal(
            this.app,
            (separator) => parseCells(selection, separator).length,
            (options: ConversionOptions) => {
                const cells = parseCells(selection, options.separator);
                editor.replaceSelection(surroundWithBlankLines(buildTable(cells, options)));
                const rows = Math.ceil(cells.length / options.columns);
                new Notice(`VL Tools: таблица ${options.columns}×${rows} создана.`);
            },
        ).open();
    }

    private tableToText(editor: Editor): void {
        const cells = tableToLines(editor.getSelection());
        if (cells.length === 0) {
            new Notice('VL Tools: выделите Markdown-таблицу.');
            return;
        }
        editor.replaceSelection(cells.join('\n'));
        new Notice(`VL Tools: получено строк — ${cells.length}.`);
    }

    /** Применяет трансформер к выделению. */
    private transform(editor: Editor, fn: (text: string) => string, label: string): void {
        const selection = editor.getSelection();
        if (!selection) {
            new Notice('VL Tools: выделите текст.');
            return;
        }
        const out = fn(selection);
        if (out === selection) {
            new Notice(`VL Tools: ${label} — без изменений.`);
            return;
        }
        editor.replaceSelection(out);
        new Notice(`VL Tools: ${label}.`);
    }

    /** Кладёт выделение в буфер обмена в выбранной форме. */
    private async copy(editor: Editor, format: CopyFormat): Promise<void> {
        const selection = editor.getSelection();
        if (!selection) {
            new Notice('VL Tools: выделите текст.');
            return;
        }
        await navigator.clipboard.writeText(formatCopy(selection, format));
        new Notice(`VL Tools: скопировано как ${COPY_FORMAT_LABELS[format]}.`);
    }

    /* ───────────────────────── редакционные примечания ───────────────────────── */

    private reviewCheck(checking: boolean, editor: Editor, action: () => void): boolean {
        if (!editor.getSelection() && !this.reviewAtCursor(editor)) return false;
        if (!checking) action();
        return true;
    }

    /** Примечание, охватывающее курсор (по исходнику заметки). */
    private reviewAtCursor(editor: Editor): ReviewNote | null {
        const cursor = editor.posToOffset(editor.getCursor());
        return parseReviews(editor.getValue()).find((note) => cursor >= note.start && cursor <= note.end) ?? null;
    }

    private addReview(editor: Editor): void {
        const selection = editor.getSelection();
        new ReviewModal(
            this.app,
            REVIEW_ADD_TITLE,
            { author: this.settings.author, note: '', mode: 'inline' },
            (draft) => {
                void this.rememberAuthor(draft.author);
                this.ensureAuthorColor(draft.author);
                editor.replaceSelection(wrapReview(selection, draft));
                new Notice('VL Tools: примечание добавлено.');
            },
        ).open();
    }

    private removeReview(editor: Editor): void {
        const selection = editor.getSelection();
        if (selection) {
            const cleaned = unwrapReviews(selection);
            if (cleaned !== selection) {
                editor.replaceSelection(cleaned);
                new Notice('VL Tools: примечание убрано.');
                return;
            }
        }

        const note = this.reviewAtCursor(editor);
        if (!note) {
            new Notice('VL Tools: примечание не найдено.');
            return;
        }
        editor.replaceRange(note.inner, editor.offsetToPos(note.start), editor.offsetToPos(note.end));
        new Notice('VL Tools: примечание убрано.');
    }

    private editReview(editor: Editor): void {
        const note = this.reviewAtCursor(editor);
        if (!note) {
            new Notice('VL Tools: примечание не найдено.');
            return;
        }
        new ReviewModal(
            this.app,
            REVIEW_EDIT_TITLE,
            { author: note.author, note: note.note, mode: note.mode },
            (draft) => {
                void this.rememberAuthor(draft.author);
                this.ensureAuthorColor(draft.author);
                editor.replaceRange(
                    wrapReview(note.inner, draft),
                    editor.offsetToPos(note.start),
                    editor.offsetToPos(note.end),
                );
                new Notice('VL Tools: примечание изменено.');
            },
        ).open();
    }

    /** Запоминает имя автора для последующих примечаний. */
    private async rememberAuthor(author: string): Promise<void> {
        if (author && author !== this.settings.author) {
            this.settings.author = author;
            await this.saveSettings();
        }
    }

    private addContextMenu(menu: Menu, editor: Editor): void {
        const selection = editor.getSelection();

        for (const suggestion of menuSuggestions(selection)) {
            menu.addItem((item) =>
                item
                    .setTitle(`Умное: ${suggestion.label}`)
                    .setIcon('wand-2')
                    .onClick(() => {
                        editor.replaceSelection(suggestion.apply(selection));
                        new Notice(`VL Tools: ${suggestion.label}.`);
                    }),
            );
        }

        menu.addItem((item) =>
            item
                .setTitle('Вставить… (палитра)')
                .setIcon('plus')
                .onClick(() => this.openPalette(editor)),
        );
        menu.addItem((item) =>
            item
                .setTitle('Типографская чистка')
                .setIcon('sparkles')
                .setDisabled(!selection)
                .onClick(() => this.transform(editor, typographer, 'типографская чистка')),
        );

        const atReview = this.reviewAtCursor(editor);
        const canRemove = Boolean(atReview) || Boolean(selection);

        menu.addItem((item) =>
            item
                .setTitle('Добавить примечание')
                .setIcon('message-square-plus')
                .onClick(() => this.addReview(editor)),
        );
        menu.addItem((item) =>
            item
                .setTitle('Убрать примечание')
                .setIcon('message-square-x')
                .setDisabled(!canRemove)
                .onClick(() => this.removeReview(editor)),
        );
        menu.addItem((item) =>
            item
                .setTitle('Изменить примечание')
                .setIcon('message-square')
                .setDisabled(!atReview)
                .onClick(() => this.editReview(editor)),
        );
    }
}
