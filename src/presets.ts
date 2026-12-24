/**
 * Пресеты внешних команд для известных плагинов: наборы команд, которые можно
 * добавить в панель одной кнопкой. Добавляются только те команды, что реально
 * доступны (плагин установлен и включён).
 */

/** Набор команд известного плагина. */
export interface CommandPreset {
    id: string;
    /** Название для интерфейса. */
    label: string;
    /** id плагина Obsidian (префикс команд). */
    plugin: string;
    /** id команд без префикса плагина. */
    commands: string[];
}

/** Готовые пресеты. */
export const PRESETS: CommandPreset[] = [
    {
        id: 'rutypograph',
        label: 'Типографика — ruTypographOB',
        plugin: 'rutypograph-ob',
        commands: [
            'apply-typography',
            'apply-hyphens',
            'apply-hyphens-and-typography',
            'remove-all-typography',
            'toggle-live-mode',
            'typograph-check',
        ],
    },
    {
        id: 'vaultline',
        label: 'Экспорт — VaultLine',
        plugin: 'vaultline-obsidian',
        commands: [
            'export-note-default',
            'export-tree-default',
            'export-note-select',
            'export-tree-select',
            'preset-espd',
            'preset-site',
            'server-build-target',
        ],
    },
];
