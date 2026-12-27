import type { ToolbarAction } from '../toolbar-action';
import { applyFavorites } from '../util';

/** Секция панели: группа действий с заголовком. */
export interface ToolbarSection {
    title: string;
    actions: ToolbarAction[];
}

/** Тулбар (полоса кнопок): источник действий — `vl-tools` или внешний плагин. */
export interface ToolbarModel {
    id: string;
    title: string;
    actions: ToolbarAction[];
}

/** Группы, сворачиваемые в подменю (по `groupId`). */
export const DEFAULT_MENU_GROUPS: ReadonlySet<string> = new Set(['case', 'headings', 'lists', 'symbols']);

/** Элемент вывода тулбара: подменю или ряд кнопок. */
export type ToolbarItem =
    | { kind: 'menu'; groupId: string; title: string; icon?: string; items: ToolbarAction[] }
    | { kind: 'buttons'; actions: ToolbarAction[] };

/**
 * Группирует действия тулбара: подряд идущие действия одной категории, чья
 * группа в `menuGroups`, сворачиваются в подменю; остальные — ряд кнопок.
 */
export function groupToolbarItems(
    actions: ToolbarAction[],
    menuGroups: ReadonlySet<string> = DEFAULT_MENU_GROUPS,
): ToolbarItem[] {
    const items: ToolbarItem[] = [];
    let i = 0;
    while (i < actions.length) {
        const category = actions[i].category;
        let j = i;
        while (j < actions.length && actions[j].category === category) j += 1;
        const run = actions.slice(i, j);
        const groupId = run[0].groupId;
        if (groupId && menuGroups.has(groupId)) {
            items.push({ kind: 'menu', groupId, title: category, icon: run[0].icon, items: run });
        } else {
            items.push({ kind: 'buttons', actions: run });
        }
        i = j;
    }
    return items;
}

/** Настройки организации панели. */
export interface ToolbarOrganizeOptions {
    /** Порядок групп (по `getToolbarCategories()`). */
    groupOrder: string[];
    /** Скрытые группы. */
    hiddenGroups: string[];
    /** Скрытые отдельные действия (по id). */
    hiddenActions: string[];
    /** Порядок отдельных действий (по id) внутри группы. */
    actionOrder: string[];
    /** Избранные действия (для режима «только избранное»). */
    favorites: string[];
    /** Показывать только избранное. */
    onlyFavorites: boolean;
    /** Недавние действия (id, новые в начале). */
    recent: string[];
    /** Показывать группу «Недавние». */
    showRecent: boolean;
    /** Заголовок группы «Недавние». */
    recentTitle: string;
}

/**
 * Приводит список действий к показу: фильтр избранного → скрытие групп и
 * отдельных действий → сортировка по `groupOrder` → «Недавние» сверху.
 */
export function organizeActions(actions: ToolbarAction[], options: ToolbarOrganizeOptions): ToolbarAction[] {
    let visible = applyFavorites(actions, options.favorites, options.onlyFavorites);

    if (options.hiddenGroups.length > 0) {
        const hidden = new Set(options.hiddenGroups);
        visible = visible.filter((action) => !hidden.has(action.category));
    }
    if (options.hiddenActions.length > 0) {
        const hidden = new Set(options.hiddenActions);
        visible = visible.filter((action) => !hidden.has(action.id));
    }

    const order = options.groupOrder;
    const actionIndex = new Map(options.actionOrder.map((id, index) => [id, index]));
    const sorted = [...visible].sort((a, b) => {
        const byGroup = order.indexOf(a.category) - order.indexOf(b.category);
        if (byGroup !== 0) return byGroup;
        const ai = actionIndex.get(a.id);
        const bi = actionIndex.get(b.id);
        if (ai === undefined && bi === undefined) return 0;
        if (ai === undefined) return 1;
        if (bi === undefined) return -1;
        return ai - bi;
    });

    if (!options.showRecent) return sorted;

    const byId = new Map(visible.map((action) => [action.id, action]));
    const recent = options.recent
        .map((id) => byId.get(id))
        .filter((action): action is ToolbarAction => Boolean(action));

    return [...recent.map((action) => ({ ...action, category: options.recentTitle })), ...sorted];
}

/** Оставляет действия выбранной вкладки. */
export function filterByTab(actions: ToolbarAction[], tab: string): ToolbarAction[] {
    return actions.filter((action) => (action.tab ?? 'insert') === tab);
}

/** Группирует действия по категории, сохраняя порядок появления. */
export function groupActions(actions: ToolbarAction[]): ToolbarSection[] {
    const sections: ToolbarSection[] = [];
    let current: ToolbarSection | null = null;
    for (const action of actions) {
        if (!current || current.title !== action.category) {
            current = { title: action.category, actions: [] };
            sections.push(current);
        }
        current.actions.push(action);
    }
    return sections;
}

/** Подходит ли действие под поисковый запрос (метка/категория/подсказка). */
export function matchesQuery(action: ToolbarAction, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${action.label} ${action.category} ${action.hint ?? ''}`.toLowerCase().includes(q);
}
