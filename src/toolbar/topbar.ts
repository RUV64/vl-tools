import { t } from '../i18n';
import type VlToolsPlugin from '../main';
import { createActionButton } from '../toolbar-action';
import { filterByTab } from './model';
import { DEFAULT_TAB, TABS } from './tabs';

/**
 * Горизонтальная панель тулбаров вверху окна.
 *
 * Несколько тулбаров (`vl-tools` и по одному на внешний VL-плагин) выводятся
 * подряд. Ширина панели не превышает ширину окна: кнопки и целые тулбары
 * переносятся на следующую строку (CSS `flex-wrap`). Первый тулбар (`vl-tools`)
 * имеет вкладки; остальные — полосы кнопок плагина.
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
        for (const toolbar of this.plugin.getToolbars()) {
            const group = el.createDiv({ cls: 'vl-tools-bar-toolbar' });
            group.createSpan({ cls: 'vl-tools-bar-title', text: toolbar.title });

            let actions = toolbar.actions;
            if (toolbar.id === 'vl-tools') {
                const present = new Set(actions.map((action) => action.tab ?? 'insert'));
                const tabs = group.createDiv({ cls: 'vl-tools-bar-tabs' });
                for (const tab of TABS) {
                    if (!present.has(tab.id)) continue;
                    const button = tabs.createEl('button', { cls: 'vl-tools-bar-tab', text: t(tab.titleKey) });
                    if (tab.id === this.tab) button.addClass('is-active');
                    button.addEventListener('click', () => {
                        this.tab = tab.id;
                        this.render();
                    });
                }
                actions = filterByTab(actions, this.tab);
            }

            const buttons = group.createDiv({ cls: 'vl-tools-bar-actions' });
            for (const action of actions) createActionButton(buttons, action, display);
        }
    }
}
