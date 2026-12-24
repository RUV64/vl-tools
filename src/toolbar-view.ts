import { ItemView, WorkspaceLeaf } from 'obsidian';

import { filterByCategory } from './catalog';
import type VlToolsPlugin from './main';
import { createActionButton, type ToolbarAction } from './toolbar-action';

/** Тип представления панели VL Tools. */
export const VL_TOOLS_TOOLBAR_VIEW = 'vl-tools-toolbar';

/**
 * Панель VL Tools — компактная поверхность рядом с редактором.
 *
 * Кнопки: каталог (символы, конструкции, сниппеты) и внешние команды. Есть
 * **поиск**, **фильтр по категории**, группа «Недавние», порядок групп и
 * **подсветка активного форматирования** (обёртки вокруг выделения).
 */
export class VlToolsToolbarView extends ItemView {
    private query = '';
    private category = '';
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

        const search = root.createEl('input', {
            type: 'search',
            cls: 'vl-tools-toolbar-search',
            placeholder: 'Поиск…',
        });
        search.value = this.query;
        search.addEventListener('input', () => {
            this.query = search.value;
            this.renderList();
        });

        const select = root.createEl('select', { cls: 'vl-tools-toolbar-filter' });
        select.createEl('option', { value: '', text: 'Все категории' });
        for (const category of this.plugin.getToolbarCategories()) {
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

    private renderList(): void {
        if (!this.listEl) return;
        this.listEl.empty();

        const q = this.query.trim().toLowerCase();
        let actions = filterByCategory(this.plugin.getToolbarActions(), this.category);
        if (q) {
            actions = actions.filter((a) => `${a.label} ${a.category} ${a.hint ?? ''}`.toLowerCase().includes(q));
        }

        if (actions.length === 0) {
            this.listEl.createDiv({ cls: 'vl-tools-toolbar-empty', text: 'Ничего не найдено' });
            return;
        }

        const active = new Set(this.plugin.getActiveWrapIds());
        let category = '';
        let group: HTMLElement | null = null;
        for (const action of actions) {
            if (action.category !== category) {
                category = action.category;
                group = this.listEl.createDiv({ cls: 'vl-tools-toolbar-group' });
                group.createDiv({ cls: 'vl-tools-toolbar-group-title', text: category });
            }
            createActionButton(group as HTMLElement, action, active.has(action.id));
        }
    }
}
