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
    label: string;
    hint?: string;
    /** Имя иконки Lucide (см. `icons.ts`). */
    icon?: string;
    /** Активно ли соответствующее форматирование (подсветка кнопки). */
    active?: boolean;
    run: () => void;
}

/**
 * Кнопка действия с иконкой и/или подписью (общая для панели и плавающего
 * тулбара). Режим `display` определяет, что показывать; `action.active` —
 * подсветка активного форматирования.
 */
export function createActionButton(
    parent: HTMLElement,
    action: ToolbarAction,
    display: ToolbarDisplay = 'both',
): HTMLButtonElement {
    const button = parent.createEl('button', { cls: 'vl-tools-action' });
    button.addClass(`vl-tools-action--${display}`);
    if (action.active) button.addClass('is-active');
    if (action.hint) button.setAttribute('title', action.hint);

    if (display !== 'text') {
        const iconEl = button.createSpan({ cls: 'vl-tools-action-icon' });
        setIcon(iconEl, resolveActionIcon(action));
    }
    if (display !== 'icons') {
        button.createSpan({ cls: 'vl-tools-action-label', text: action.label });
    }

    button.addEventListener('click', () => action.run());
    return button;
}
