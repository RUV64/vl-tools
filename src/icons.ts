/**
 * Иконки панели — из **Lucide** (ISC, открытый набор; поставляется вместе с
 * Obsidian, `setIcon`). При желании набор можно расширить своими иконками через
 * `addIcon`. Соответствие «категория/элемент → имя иконки» — данные в
 * `constants/icons.json`.
 */
import iconsData from './constants/icons.json';

/** Группа «Недавние» в панели. */
export const RECENT_CATEGORY = iconsData.recentCategory;

/** Иконка по умолчанию, если ничего не подошло. */
export const DEFAULT_ICON = iconsData.defaultIcon;

/** Иконки категорий каталога и служебных групп. */
export const CATEGORY_ICONS: Record<string, string> = iconsData.categoryIcons;

/** Иконки отдельных элементов (иначе — иконка категории). */
export const ITEM_ICONS: Record<string, string> = iconsData.itemIcons;

/** Иконка элемента: своя → иконка категории → по умолчанию. */
export function iconFor(id: string, category: string): string {
    return ITEM_ICONS[id] ?? CATEGORY_ICONS[category] ?? DEFAULT_ICON;
}

/** Набор иконок Lucide для выбора внешним командам (в настройках). */
export const ICON_CHOICES: string[] = iconsData.iconChoices;
