/**
 * Vault-глобальные настройки VL Tools.
 *
 * Хранятся **файлом в vault** (по умолчанию `_vl-tools.json`), а не в
 * `.obsidian/` — так они попадают в git и синхронизируются между авторами
 * (у каждого свой компьютер). Сейчас здесь цвета примечаний по авторам.
 *
 * `parseConfig`/`serializeConfig` — чистые, тестируются без Obsidian;
 * `readConfig`/`writeConfig` работают с vault через adapter.
 */

import type { App } from 'obsidian';

export interface VlToolsConfig {
    /** Цвета примечаний по автору (переопределяют цвет из имени). */
    authors: Record<string, string>;
}

export const DEFAULT_CONFIG_PATH = '_vl-tools.json';

export function emptyConfig(): VlToolsConfig {
    return { authors: {} };
}

/** Разбирает JSON конфига; битый/пустой → пустой конфиг. */
export function parseConfig(raw: string): VlToolsConfig {
    try {
        const parsed = JSON.parse(raw) as Partial<VlToolsConfig>;
        const authors =
            parsed.authors && typeof parsed.authors === 'object'
                ? (parsed.authors as Record<string, string>)
                : {};
        return { authors };
    } catch {
        return emptyConfig();
    }
}

/** Сериализует конфиг (стабильный порядок ключей, с завершающим переводом). */
export function serializeConfig(config: VlToolsConfig): string {
    const authors: Record<string, string> = {};
    for (const name of Object.keys(config.authors).sort()) {
        authors[name] = config.authors[name];
    }
    return `${JSON.stringify({ authors }, null, 2)}\n`;
}

/** Читает конфиг из vault (нет файла/ошибка → пустой). */
export async function readConfig(app: App, path: string): Promise<VlToolsConfig> {
    if (!path) return emptyConfig();
    try {
        return parseConfig(await app.vault.adapter.read(path));
    } catch {
        return emptyConfig();
    }
}

/** Записывает конфиг в vault. */
export async function writeConfig(app: App, path: string, config: VlToolsConfig): Promise<void> {
    if (!path) return;
    await app.vault.adapter.write(path, serializeConfig(config));
}
