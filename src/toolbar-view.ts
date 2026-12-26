import { ItemView, WorkspaceLeaf } from 'obsidian';

import { t } from './i18n';
import type VlToolsPlugin from './main';
import { createActionButton, type ToolbarAction } from './toolbar-action';
import { filterByTab, groupActions, matchesQuery } from './toolbar/model';
import { DEFAULT_TAB, TABS } from './toolbar/tabs';

/** Тип представления панели VL Tools. */
export const VL_TOOLS_TOOLBAR_VIEW = 'vl-tools-toolbar';

/**
 * Панель VL Tools — компактная поверхность рядом с редактором.
 *
 * **Вкладки** (Главная/Вставка/Таблицы/Рецензирование/Вид), **поиск**, фильтр по
 * категории, группа «Недавние», порядок/видимость групп и **подсветка активного
 * форматирования**.
 */
export class VlToolsToolbarView extends ItemView {
    private query = '';
    private category = '';
    private tab = DEFAULT_TAB;
    private listEl: HTMLElement | null = null;

    constructor(leaf: WorkspaceLeaf, private readonly plugin: VlToolsPlugin) {
        super(leaf);
    }

    getViewType(): string {
        return VL_TOOLS_TOOLBAR_VIEW;
    }

    getDisplayText(): string {
        return 'VL Tools';
    }

    getIcon(): string {
        return 'wand-2';
    }

    async onOpen(): Promise<void> {
        this.render();
    }

    async onClose(): Promise<void> {
        this.contentEl.empty();
        this.listEl = null;
    }

    /** Перерисовывает содержимое (сниппеты/команды/порядок/активное форматирование). */
    refresh(): void {
        if (this.listEl) this.render();
    }

    private render(): void {
        const root = this.contentEl;
        root.empty();
        root.addClass('vl-tools-toolbar');

        const all = this.plugin.getToolbarActions();
        this.renderTabs(root, all);

        const search = root.createEl('input', {
            type: 'search',
            cls: 'vl-tools-toolbar-search',
            placeholder: t('toolbar.search'),
        });
        search.value = this.query;
        search.addEventListener('input', () => {
            this.query = search.value;
            this.renderList();
        });

        const select = root.createEl('select', { cls: 'vl-tools-toolbar-filter' });
        select.createEl('option', { value: '', text: t('toolbar.allCategories') });
        for (const category of this.categoriesOf(all)) {
            select.createEl('option', { value: category, text: category });
        }
        select.value = this.category;
        select.addEventListener('change', () => {
            this.category = select.value;
            this.renderList();
        });

        this.listEl = root.createDiv({ cls: 'vl-tools-toolbar-list' });
        this.renderList();
    }

    /** Вкладки с действиями (пустые не показываем). */
    private renderTabs(root: HTMLElement, all: ToolbarAction[]): void {
        const present = new Set(all.map((action) => action.tab ?? 'insert'));
        const bar = root.createDiv({ cls: 'vl-tools-tabs' });
        for (const tab of TABS) {
            if (!present.has(tab.id)) continue;
            const button = bar.createEl('button', { cls: 'vl-tools-tab', text: t(tab.titleKey) });
            if (tab.id === this.tab) button.addClass('is-active');
            button.addEventListener('click', () => {
                this.tab = tab.id;
                this.category = '';
                this.render();
            });
        }
    }

    /** Категории активной вкладки. */
    private categoriesOf(all: ToolbarAction[]): string[] {
        return Array.from(new Set(filterByTab(all, this.tab).map((action) => action.category)));
    }

    private renderList(): void {
        if (!this.listEl) return;
        this.listEl.empty();

        const actions = filterByTab(this.plugin.getToolbarActions(), this.tab)
            .filter((action) => !this.category || action.category === this.category)
            .filter((action) => matchesQuery(action, this.query));

        if (actions.length === 0) {
            this.listEl.createDiv({ cls: 'vl-tools-toolbar-empty', text: t('toolbar.noResults') });
            return;
        }

        const display = this.plugin.settings.toolbarDisplay;
        for (const section of groupActions(actions)) {
            const group = this.listEl.createDiv({ cls: 'vl-tools-toolbar-group' });
            group.createDiv({ cls: 'vl-tools-toolbar-group-title', text: section.title });
            for (const action of section.actions) createActionButton(group, action, display);
        }
    }
}
