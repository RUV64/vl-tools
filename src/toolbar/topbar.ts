import { t } from '../i18n';
import type VlToolsPlugin from '../main';
import { createActionButton, createMenuButton, type ToolbarAction } from '../toolbar-action';
import { filterByTab, groupToolbarItems } from './model';
import { DEFAULT_TAB, TABS } from './tabs';

/**
 * Горизонтальная панель тулбаров вверху окна.
 *
 * Сверху — **меню вкладок** (Главная/Вставка/…), под ним — **тулбары**
 * (`vl-tools` и по одному на внешний VL-плагин). Ширина не превышает ширину
 * окна: кнопки и тулбары переносятся на следующую строку. Похожие кнопки
 * (регистр, заголовки, списки, спецсимволы) свёрнуты в **подменю**; при
 * наведении — подсказка с пояснением и примером.
 */
export class TopToolbar {
    private el: HTMLElement | null = null;
    private tab = DEFAULT_TAB;

    constructor(private readonly plugin: VlToolsPlugin) {}

    isOpen(): boolean {
        return this.el !== null;
    }

    /** Открывает/закрывает панель. */
    toggle(): void {
        if (this.el) this.close();
        else this.open();
    }

    open(): void {
        if (this.el) return;
        if (typeof activeDocument === 'undefined') return;
        const doc = activeDocument;
        const container = doc.querySelector<HTMLElement>('.app-container') ?? doc.body;
        const bar = container.createDiv({ cls: 'vl-tools-topbar' });
        const titlebar = container.querySelector('.titlebar');
        if (titlebar) container.insertBefore(bar, titlebar.nextSibling);
        else container.insertBefore(bar, container.firstChild);
        this.el = bar;
        this.render();
    }

    close(): void {
        this.el?.remove();
        this.el = null;
    }

    /** Перерисовка (наборы действий/настройки). */
    refresh(): void {
        if (this.el) this.render();
    }

    private render(): void {
        const el = this.el;
        if (!el) return;
        el.empty();

        const display = this.plugin.settings.toolbarDisplay;
        const toolbars = this.plugin.getToolbars();
        const tools = toolbars.find((toolbar) => toolbar.id === 'vl-tools');

        // 1. Меню вкладок — над тулбарами.
        const tabs = el.createDiv({ cls: 'vl-tools-bar-tabs' });
        if (tools) this.renderTabs(tabs, tools.actions);

        // 2. Тулбары (vl-tools + по одному на внешний плагин) с переносом.
        const rows = el.createDiv({ cls: 'vl-tools-bar-toolbars' });
        for (const toolbar of toolbars) {
            const group = rows.createDiv({ cls: 'vl-tools-bar-toolbar' });
            group.createSpan({ cls: 'vl-tools-bar-title', text: toolbar.title });

            const actions = toolbar.id === 'vl-tools' ? filterByTab(toolbar.actions, this.tab) : toolbar.actions;
            const zone = group.createDiv({ cls: 'vl-tools-bar-actions' });

            // 3. Похожие кнопки — в подменю.
            for (const item of groupToolbarItems(actions)) {
                if (item.kind === 'menu') {
                    createMenuButton(zone, { label: item.title, icon: item.icon, items: item.items }, display);
                } else {
                    for (const action of item.actions) createActionButton(zone, action, display);
                }
            }
        }
    }

    private renderTabs(root: HTMLElement, actions: ToolbarAction[]): void {
        const present = new Set(actions.map((action) => action.tab ?? 'insert'));
        for (const tab of TABS) {
            if (!present.has(tab.id)) continue;
            const button = root.createEl('button', { cls: 'vl-tools-bar-tab', text: t(tab.titleKey) });
            if (tab.id === this.tab) button.addClass('is-active');
            button.addEventListener('click', () => {
                this.tab = tab.id;
                this.render();
            });
        }
    }
}
