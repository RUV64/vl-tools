/**
 * Переносимые настройки VL Tools: сниппеты, внешние команды, избранное, порядок
 * групп. Экспорт/импорт — JSON-файл в vault.
 *
 * `serializePortable`/`parsePortable` — чистые, тестируются без Obsidian.
 */

import { ExternalCommand, parseExternalCommands } from './external';
import { Snippet, parseSnippets } from './snippets';
import { parseStringList } from './util';

/** Версия формата. */
export const PORTABLE_VERSION = 1;

/** Файл экспорта/импорта по умолчанию (в vault). */
export const EXPORT_PATH = '_vl-tools-export.json';

/** Переносимая часть настроек. */
export interface PortableConfig {
    version: number;
    snippets: Snippet[];
    externalCommands: ExternalCommand[];
    favorites: string[];
    categoryOrder: string[];
}

/** Сериализует настройки (с версией). */
export function serializePortable(config: Omit<PortableConfig, 'version'>): string {
    const payload: PortableConfig = { version: PORTABLE_VERSION, ...config };
    return `${JSON.stringify(payload, null, 2)}\n`;
}

/** Разбирает и очищает настройки; битый JSON → `null`. */
export function parsePortable(raw: string): Omit<PortableConfig, 'version'> | null {
    try {
        const parsed = JSON.parse(raw) as Partial<PortableConfig>;
        return {
            snippets: parseSnippets(parsed.snippets),
            externalCommands: parseExternalCommands(parsed.externalCommands),
            favorites: parseStringList(parsed.favorites),
            categoryOrder: parseStringList(parsed.categoryOrder),
        };
    } catch {
        return null;
    }
}
