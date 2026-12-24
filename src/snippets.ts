/**
 * Пользовательские сниппеты: именованные шаблоны с плейсхолдерами `${cursor}`
 * (куда встанет курсор) и `${sel}` (выделенный текст).
 *
 * Ядро чистое (`string → string`), настройки-хранилище — в `settings.ts`.
 */

import type { Insertable } from './catalog';

/** Сниппет пользователя. */
export interface Snippet {
    id: string;
    /** Название (показывается в палитре и командах). */
    name: string;
    /** Тело шаблона с `${cursor}` / `${sel}`. */
    body: string;
}

/** Категория сниппетов в палитре. */
export const SNIPPET_CATEGORY = 'Сниппеты';

/** Проверяет и очищает список сниппетов из сохранённых данных. */
export function parseSnippets(raw: unknown): Snippet[] {
    if (!Array.isArray(raw)) return [];
    const out: Snippet[] = [];
    for (const value of raw) {
        if (!value || typeof value !== 'object') continue;
        const item = value as Record<string, unknown>;
        const body = String(item.body ?? '');
        if (!body.trim()) continue;
        out.push({
            id: String(item.id ?? `snippet-${out.length}`),
            name: String(item.name ?? '').trim() || 'Сниппет',
            body,
        });
    }
    return out;
}

/**
 * Представляет сниппет как вставку для палитры (курсор — `${cursor}`,
 * выделение подставляется в `${sel}`; см. `applyInsertable`).
 */
export function snippetToInsertable(snippet: Snippet): Insertable {
    return {
        id: `snippet:${snippet.id}`,
        category: SNIPPET_CATEGORY,
        label: snippet.name,
        hint: snippet.body.split('\n')[0],
        kind: snippet.body.includes('${sel}') ? 'inline' : 'block',
        template: snippet.body,
    };
}
