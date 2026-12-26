/**
 * Наборы иконок панели: карты «имя иконки → имя иконки» (переопределения).
 * Базовый набор (`default`) ничего не переопределяет — используются иконки
 * действий. Данные — `constants/icon-sets.json`; кастомные SVG регистрируются в
 * `toolbar/icons.ts`.
 */
import iconSetsData from '../constants/icon-sets.json';
import type { ToolbarAction } from '../toolbar-action';

/** Набор иконок. */
export interface IconSet {
    id: string;
    /** i18n-ключ названия. */
    nameKey: string;
    /** Переопределения «имя → имя». */
    icons: Record<string, string>;
}

/** Доступные наборы иконок. */
export const ICON_SETS: IconSet[] = (iconSetsData as { sets: IconSet[] }).sets;

/** Иконки активного набора. */
let activeIcons: Record<string, string> = {};

/** Устанавливает активный набор иконок (по id). */
export function setActiveIconSet(id: string): void {
    activeIcons = ICON_SETS.find((set) => set.id === id)?.icons ?? {};
}

/** Имя иконки действия с учётом активного набора. */
export function resolveActionIcon(action: ToolbarAction): string {
    const icon = action.icon ?? 'dot';
    return activeIcons[icon] ?? icon;
}
