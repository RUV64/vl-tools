/**
 * Алиасы команд старых плагинов (PasteTypo / Text2Table) на переходный период.
 *
 * Техническое ограничение Obsidian: полный id команды — `<id плагина>:<id>`, и
 * чужой префикс подставить нельзя. Поэтому «алиас» — это **дополнительная
 * команда vl-tools** с тем же смыслом и понятным именем (`PasteTypo: …` /
 * `Text2Table: …`), которую пользователь может заново повесить на хоткей.
 *
 * Таблица соответствия — чистые данные (тестируются без Obsidian).
 */

/** Соответствие команды старого плагина команде vl-tools. */
export interface LegacyAlias {
    /** Название старого плагина (для имени команды-алиаса). */
    plugin: 'PasteTypo' | 'Text2Table';
    /** id команды в старом плагине (без префикса). */
    legacyId: string;
    /** id команды в vl-tools, которую выполняет алиас. */
    targetId: string;
    /** Имя команды-алиаса (как в старом плагине). */
    name: string;
}

/** Таблица алиасов. */
export const LEGACY_ALIASES: LegacyAlias[] = [
    {
        plugin: 'PasteTypo',
        legacyId: 'insert-special-symbol',
        targetId: 'insert',
        name: 'Вставить спецсимвол',
    },
    {
        plugin: 'PasteTypo',
        legacyId: 'no-break-selection',
        targetId: 'no-break-selection',
        name: 'Запрет переноса для выделенного',
    },
    {
        plugin: 'PasteTypo',
        legacyId: 'cleanup-special-symbols',
        targetId: 'cleanup-special-symbols',
        name: 'Очистка спецсимволов в выбранном',
    },
    {
        plugin: 'Text2Table',
        legacyId: 'create-table-from-selection',
        targetId: 'create-table-from-selection',
        name: 'Создать таблицу из выделения',
    },
    {
        plugin: 'Text2Table',
        legacyId: 'create-text-from-table',
        targetId: 'create-text-from-table',
        name: 'Преобразовать таблицу в текст',
    },
];

/** id команды-алиаса в vl-tools. */
export function aliasCommandId(alias: LegacyAlias): string {
    return `legacy-${alias.legacyId}`;
}

/** Имя команды-алиаса: «PasteTypo: …» / «Text2Table: …». */
export function aliasCommandName(alias: LegacyAlias): string {
    return `${alias.plugin}: ${alias.name}`;
}

/** Проверяет таблицу алиасов (уникальность, непустые ссылки). Возвращает ошибки. */
export function validateAliases(aliases: LegacyAlias[] = LEGACY_ALIASES): string[] {
    const errors: string[] = [];
    const legacyIds = new Set<string>();
    const targetIds = new Set<string>();
    for (const alias of aliases) {
        if (legacyIds.has(alias.legacyId)) errors.push(`дубликат legacyId: ${alias.legacyId}`);
        legacyIds.add(alias.legacyId);
        targetIds.add(alias.targetId);
        if (!alias.targetId) errors.push(`пустой targetId: ${alias.legacyId}`);
        if (!alias.name) errors.push(`пустое имя: ${alias.legacyId}`);
    }
    return errors;
}
