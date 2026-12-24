/**
 * Внешние команды: команды других плагинов Obsidian (например,
 * `rutypograph-ob:apply-typography`), которые пользователь добавляет кнопками
 * в панель VL Tools.
 *
 * Разбор/очистка — чистые (`unknown → ExternalCommand[]`), без Obsidian.
 * Выполнение — в `main.ts` через `app.commands.executeCommandById`.
 */

/** Категория внешних команд в панели по умолчанию. */
export const EXTERNAL_CATEGORY = 'Внешние';

/** Ссылка на внешнюю команду Obsidian. */
export interface ExternalCommand {
    /** Полный id команды (`<плагин>:<команда>`). */
    id: string;
    /** Переопределение имени (иначе — имя из Obsidian). */
    label?: string;
    /** Группа в панели (по умолчанию — «Внешние»). */
    category?: string;
    /** Имя иконки Lucide (по умолчанию — `puzzle`). */
    icon?: string;
}

/** Проверяет и очищает список внешних команд из сохранённых данных. */
export function parseExternalCommands(raw: unknown): ExternalCommand[] {
    if (!Array.isArray(raw)) return [];
    const out: ExternalCommand[] = [];
    for (const value of raw) {
        if (!value || typeof value !== 'object') continue;
        const item = value as Record<string, unknown>;
        const id = String(item.id ?? '').trim();
        if (!id) continue;
        out.push({
            id,
            label: String(item.label ?? '').trim() || undefined,
            category: String(item.category ?? '').trim() || undefined,
            icon: String(item.icon ?? '').trim() || undefined,
        });
    }
    return out;
}
