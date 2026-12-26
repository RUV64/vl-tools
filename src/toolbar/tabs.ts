/**
 * Вкладки панели: верхнеуровневая навигация. Каждое действие относится к
 * вкладке — либо напрямую (символы/команды), либо через группу обработчика.
 */
import type { GroupId } from '../integration/handler';

/** Определение вкладки. */
export interface TabDefinition {
    id: string;
    titleKey: string;
    icon: string;
}

/** Вкладки в порядке отображения. */
export const TABS: TabDefinition[] = [
    { id: 'main', titleKey: 'tabs.main', icon: 'home' },
    { id: 'insert', titleKey: 'tabs.insert', icon: 'plus' },
    { id: 'tables', titleKey: 'tabs.tables', icon: 'table' },
    { id: 'review', titleKey: 'tabs.review', icon: 'check-check' },
    { id: 'view', titleKey: 'tabs.view', icon: 'layout' },
];

/** Вкладка по умолчанию (символы/вставки — основной сценарий). */
export const DEFAULT_TAB = 'insert';

/** Соответствие «группа обработчика → вкладка». */
const GROUP_TAB: Record<GroupId, string> = {
    format: 'main',
    case: 'main',
    headings: 'main',
    lists: 'main',
    paragraph: 'main',
    style: 'main',
    clipboard: 'main',
    symbols: 'insert',
    templates: 'insert',
    blocks: 'insert',
    tables: 'tables',
    review: 'review',
    view: 'view',
    config: 'view',
};

/** Вкладка для группы обработчика (по умолчанию — «Вставка»). */
export function tabForGroup(group: GroupId): string {
    return GROUP_TAB[group] ?? 'insert';
}
