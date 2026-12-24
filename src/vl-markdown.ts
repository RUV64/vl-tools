import type { App } from 'obsidian';

/**
 * Мост к публичному API `vl-markdown` (см. `vl-markdown/src/api.ts`).
 *
 * Плагин-рендерер может быть не установлен — тогда потребитель работает без
 * него (деградация). Доступ через реестр плагинов Obsidian.
 */

/** Минимальный контракт API vl-markdown (то, что использует vl-tools). */
export interface VlMarkdownApi {
    version: string;
    parseFences(text: string): unknown[];
    fenceAt(text: string, offset: number): VlMarkdownFence | null;
}

/** Блок-фенс `:::`/сетки. */
export interface VlMarkdownFence {
    startLine: number;
    endLine: number;
    node: { info: { classes: string[]; arg: string } };
}

interface PluginRegistry {
    plugins?: Record<string, { api?: VlMarkdownApi }>;
}

/** Достаёт API vl-markdown из реестра плагинов (чистая часть). */
export function vlMarkdownApiFrom(registry: PluginRegistry | undefined): VlMarkdownApi | null {
    return registry?.plugins?.['vl-markdown']?.api ?? null;
}

/** API vl-markdown текущего приложения (или `null`, если плагин недоступен). */
export function getVlMarkdownApi(app: App): VlMarkdownApi | null {
    const registry = (app as unknown as { plugins?: PluginRegistry }).plugins;
    return vlMarkdownApiFrom(registry);
}

/** Человекочитаемое описание фенса (для уведомления). */
export function describeFence(fence: VlMarkdownFence): string {
    const classes = fence.node.info.classes.join('.');
    const arg = fence.node.info.arg ? ` ${fence.node.info.arg}` : '';
    const label = classes ? `{${classes}}` : 'фенс';
    return `${label}${arg} — строки ${fence.startLine + 1}–${fence.endLine + 1}`;
}
