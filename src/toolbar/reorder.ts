/**
 * Перестановка элементов списка (для drag-and-drop в настройках). Чистая
 * функция; порядок сохраняется в `settings.actionOrder`.
 */

/** Перемещает элемент с позиции `from` на позицию `to` (копия списка). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
    const out = [...list];
    if (from < 0 || from >= out.length || to < 0 || to >= out.length || from === to) return out;
    const [item] = out.splice(from, 1);
    out.splice(to, 0, item);
    return out;
}
