/** Мелкие чистые помощники. */

/** Приводит сохранённое значение к списку непустых строк. */
export function parseStringList(raw: unknown): string[] {
    return Array.isArray(raw) ? raw.map((value) => String(value)).filter((value) => value.length > 0) : [];
}

/**
 * Оставляет только избранные элементы, если включён режим «только избранное».
 * Работает для любых элементов с `id`.
 */
export function applyFavorites<T extends { id: string }>(items: T[], favorites: string[], only: boolean): T[] {
    if (!only) return items;
    const set = new Set(favorites);
    return items.filter((item) => set.has(item.id));
}
