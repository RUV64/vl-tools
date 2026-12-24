import { setIcon } from 'obsidian';

/** Действие панели: вставка элемента каталога или внешняя команда. */
export interface ToolbarAction {
    id: string;
    category: string;
    label: string;
    hint?: string;
    /** Имя иконки Lucide (см. `icons.ts`). */
    icon?: string;
    run: () => void;
}

/** Кнопка действия с иконкой и подписью (общая для панели и плавающего тулбара). */
export function createActionButton(parent: HTMLElement, action: ToolbarAction, active = false): HTMLButtonElement {
    const button = parent.createEl('button', { cls: 'vl-tools-action' });
    if (active) button.addClass('is-active');
    const iconEl = button.createSpan({ cls: 'vl-tools-action-icon' });
    setIcon(iconEl, action.icon ?? 'dot');
    button.createSpan({ cls: 'vl-tools-action-label', text: action.label });
    if (action.hint) button.setAttribute('title', action.hint);
    button.addEventListener('click', () => action.run());
    return button;
}
