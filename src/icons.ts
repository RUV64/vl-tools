/**
 * Иконки панели — из **Lucide** (ISC, открытый набор; поставляется вместе с
 * Obsidian, `setIcon`). При желании набор можно расширить своими иконками через
 * `addIcon`. Здесь — соответствие «категория/элемент → имя иконки Lucide».
 */

/** Группа «Недавние» в панели. */
export const RECENT_CATEGORY = 'Недавние';

/** Иконка по умолчанию, если ничего не подошло. */
export const DEFAULT_ICON = 'dot';

/** Иконки категорий каталога и служебных групп. */
export const CATEGORY_ICONS: Record<string, string> = {
    'Спецсимволы': 'keyboard',
    'Инлайн': 'type',
    'Блоки': 'box',
    'Контейнеры': 'columns',
    'Директивы': 'file-text',
    'Роли': 'braces',
    'Метки': 'tag',
    'Подстановки': 'variable',
    'Frontmatter': 'file-json',
    'Сниппеты': 'scissors',
    'Внешние': 'puzzle',
    [RECENT_CATEGORY]: 'history',
};

/** Иконки отдельных элементов (иначе — иконка категории). */
export const ITEM_ICONS: Record<string, string> = {
    bold: 'bold',
    italic: 'italic',
    code: 'code',
    strike: 'strikethrough',
    highlight: 'highlighter',
    'page-break': 'scissors',
    hr: 'minus',
    'code-fence': 'code',
    callout: 'message-square',
    table: 'table',
    'fenced-div': 'box',
    'grid-2': 'columns',
    'grid-3': 'columns',
    frontmatter: 'file-json',
    'symbol:line-break': 'corner-down-left',
    'symbol:page-break': 'scissors',
};

/** Иконка элемента: своя → иконка категории → по умолчанию. */
export function iconFor(id: string, category: string): string {
    return ITEM_ICONS[id] ?? CATEGORY_ICONS[category] ?? DEFAULT_ICON;
}

/** Набор иконок Lucide для выбора внешним командам (в настройках). */
export const ICON_CHOICES = [
    'dot',
    'puzzle',
    'wand-2',
    'file-text',
    'braces',
    'tag',
    'variable',
    'type',
    'box',
    'columns',
    'table',
    'scissors',
    'code',
    'bold',
    'italic',
    'highlighter',
    'message-square',
    'star',
    'link',
    'book-open',
    'calculator',
    'keyboard',
    'settings',
    'play',
    'list',
    'quote',
    'image',
    'sigma',
];
