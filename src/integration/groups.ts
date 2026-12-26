import type { GroupId } from './handler';

/** Определение группы обработчиков: i18n-ключ названия и иконка. */
export interface GroupDefinition {
    id: GroupId;
    titleKey: string;
    icon?: string;
}

/**
 * Группы обработчиков (порядок по умолчанию). Пользователь может
 * переупорядочивать их в настройках (Фаза 3).
 */
export const GROUPS: GroupDefinition[] = [
    { id: 'format', titleKey: 'groups.format', icon: 'type' },
    { id: 'symbols', titleKey: 'groups.symbols', icon: 'keyboard' },
    { id: 'clipboard', titleKey: 'groups.clipboard', icon: 'clipboard' },
    { id: 'case', titleKey: 'groups.case', icon: 'case-sensitive' },
    { id: 'headings', titleKey: 'groups.headings', icon: 'heading' },
    { id: 'lists', titleKey: 'groups.lists', icon: 'list' },
    { id: 'paragraph', titleKey: 'groups.paragraph', icon: 'align-left' },
    { id: 'style', titleKey: 'groups.style', icon: 'eraser' },
    { id: 'blocks', titleKey: 'groups.blocks', icon: 'box' },
    { id: 'templates', titleKey: 'groups.templates', icon: 'scissors' },
    { id: 'tables', titleKey: 'groups.tables', icon: 'table' },
    { id: 'review', titleKey: 'groups.review', icon: 'check-check' },
    { id: 'view', titleKey: 'groups.view', icon: 'layout' },
    { id: 'config', titleKey: 'groups.config', icon: 'settings' },
];

/** i18n-ключ названия группы (или `undefined`). */
export function groupTitleKey(id: GroupId): string | undefined {
    return GROUPS.find((group) => group.id === id)?.titleKey;
}
