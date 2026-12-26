import type { EditorContext } from './context';

/** Идентификатор группы обработчиков (см. `groups.ts`). */
export type GroupId = string;

/** Подкоманда обработчика-меню (`kind: 'menu'`). */
export interface VlSubcommand {
    id: string;
    /** i18n-ключ названия (в реестре команд и подсказках). */
    titleKey: string;
    /** Параметры интерполяции для `titleKey`. */
    titleParams?: Record<string, string | number>;
    icon?: string;
    available?(ctx: EditorContext): boolean;
    run(ctx: EditorContext): void | Promise<void>;
}

/**
 * Обработчик — единица действия. Регистрируется в модуле интеграции, который
 * превращает его в команду Obsidian (`vl-tools:<command>`), действие тулбара и
 * элемент контекстного меню.
 */
export interface VlHandler {
    /** Стабильный идентификатор. */
    id: string;
    /** Короткое имя команды → `vl-tools:<command>`. */
    command: string;
    /** i18n-ключ названия (в реестре команд и подсказках). */
    titleKey: string;
    /** Параметры интерполяции для `titleKey`. */
    titleParams?: Record<string, string | number>;
    /** i18n-ключ описания (необязательно). */
    descKey?: string;
    /** Группа интегратора (см. `groups.ts`). */
    group: GroupId;
    /** Вид: обычная команда, меню с подкомандами или переключатель. */
    kind: 'command' | 'menu' | 'toggle';
    /** Иконка по умолчанию (имя Lucide). */
    icon?: string;
    /** Предопределённый hotkey (в формате Obsidian). */
    shortcut?: string;
    /** Нужен активный редактор (по умолчанию — да). */
    needsEditor?: boolean;
    /** Доступен только при непустом выделении. */
    requiresSelection?: boolean;
    /** Подкоманды (только для `kind: 'menu'`). */
    subcommands?: VlSubcommand[];
    /** Доступность: `false` → команда недоступна. */
    available?(ctx: EditorContext): boolean;
    /** Активно ли форматирование (для подсветки кнопки в тулбаре). */
    isActive?(ctx: EditorContext): boolean;
    /** Показывать кнопку в панели/плавающем тулбаре. */
    toolbar?: boolean;
    /** Выполнить. Для `kind: 'menu'` не используется — работают подкоманды. */
    run?(ctx: EditorContext): void | Promise<void>;
}
