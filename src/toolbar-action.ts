import { setIcon } from 'obsidian';

import { resolveActionIcon } from './toolbar/icon-sets';

/** Режим отображения кнопок панели. */
export type ToolbarDisplay = 'both' | 'icons' | 'text';

/** Действие панели: вставка элемента каталога или внешняя команда. */
export interface ToolbarAction {
    id: string;
    category: string;
    /** Вкладка панели (см. `toolbar/tabs.ts`). */
    tab?: string;
    /** Тулбар-источник (см. `ToolbarModel`); по умолчанию — `vl-tools`. */
    toolbarId?: string;
    /** Группа обработчика (`GroupId`) — для сворачивания в подменю. */
    groupId?: string;
    label: string;
    /** Пояснение/пример (всплывающая подсказка, вторая строка). */
    hint?: string;
    /** Имя иконки Lucide (см. `icons.ts`). */
    icon?: string;
    /** Активно ли соответствующее форматирование (подсветка кнопки). */
    active?: boolean;
    run: () => void;
}

/** Подменю тулбара: кнопка-группа и её элементы. */
export interface ToolbarMenu {
    label: string;
    icon?: string;
    hint?: string;
    items: ToolbarAction[];
}

/** Всплывающая подсказка: пояснение (label) и пример (hint) под ним. */
export function attachTooltip(anchor: HTMLElement, label: string, hint?: string): void {
    let tip: HTMLElement | null = null;
    const hide = (): void => {
        tip?.remove();
        tip = null;
    };
    anchor.addEventListener('mouseenter', () => {
        if (tip) return;
        tip = activeDocument.body.createDiv({ cls: 'vl-tools-tooltip' });
        tip.createDiv({ cls: 'vl-tools-tooltip-label', text: label });
        if (hint) tip.createDiv({ cls: 'vl-tools-tooltip-hint', text: hint });
        const rect = anchor.getBoundingClientRect();
        tip.style.left = `${rect.left}px`;
        tip.style.top = `${rect.bottom + 4}px`;
    });
    anchor.addEventListener('mouseleave', hide);
    anchor.addEventListener('blur', hide);
}

/**
 * Кнопка действия с иконкой и/или подписью (общая для панели и тулбаров).
 * `display` — что показывать; `action.active` — подсветка активного
 * форматирования; при наведении — подсказка (пояснение + пример).
 */
export function createActionButton(
    parent: HTMLElement,
    action: ToolbarAction,
    display: ToolbarDisplay = 'both',
): HTMLButtonElement {
    const button = parent.createEl('button', { cls: 'vl-tools-action' });
    button.addClass(`vl-tools-action--${display}`);
    if (action.active) button.addClass('is-active');

    if (display !== 'text') {
        const iconEl = button.createSpan({ cls: 'vl-tools-action-icon' });
        setIcon(iconEl, resolveActionIcon(action));
    }
    if (display !== 'icons') {
        button.createSpan({ cls: 'vl-tools-action-label', text: action.label });
    }

    button.addEventListener('click', () => action.run());
    attachTooltip(button, action.label, action.hint);
    return button;
}

/** Кнопка-подменю: раскрывает список действий. */
export function createMenuButton(
    parent: HTMLElement,
    menu: ToolbarMenu,
    display: ToolbarDisplay = 'both',
): HTMLButtonElement {
    const button = parent.createEl('button', { cls: 'vl-tools-action vl-tools-action--menu' });
    button.addClass(`vl-tools-action--${display}`);

    if (display !== 'text') {
        const iconEl = button.createSpan({ cls: 'vl-tools-action-icon' });
        setIcon(iconEl, menu.icon ?? 'dot');
    }
    if (display !== 'icons') {
        button.createSpan({ cls: 'vl-tools-action-label', text: menu.label });
    }
    const chevron = button.createSpan({ cls: 'vl-tools-action-chevron' });
    setIcon(chevron, 'chevron-down');
    attachTooltip(button, menu.label, menu.hint);

    let panel: HTMLElement | null = null;
    const onDocClick = (event: MouseEvent): void => {
        if (panel && (panel.contains(event.target as Node) || button.contains(event.target as Node))) return;
        close();
    };
    const close = (): void => {
        panel?.remove();
        panel = null;
        activeDocument.removeEventListener('click', onDocClick, true);
    };
    const open = (): void => {
        panel = activeDocument.body.createDiv({ cls: 'vl-tools-menu' });
        for (const item of menu.items) {
            const entry = panel.createDiv({ cls: 'vl-tools-menu-item' });
            const iconEl = entry.createSpan({ cls: 'vl-tools-menu-icon' });
            setIcon(iconEl, resolveActionIcon(item));
            entry.createSpan({ cls: 'vl-tools-menu-label', text: item.label });
            entry.addEventListener('click', () => {
                close();
                item.run();
            });
            attachTooltip(entry, item.label, item.hint);
        }
        const rect = button.getBoundingClientRect();
        panel.style.left = `${rect.left}px`;
        panel.style.top = `${rect.bottom + 4}px`;
        activeDocument.addEventListener('click', onDocClick, true);
    };

    button.addEventListener('click', (event) => {
        event.stopPropagation();
        if (panel) close();
        else open();
    });
    return button;
}
