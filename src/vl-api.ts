/**
 * VL-контракт: runtime-API `vl-tools` для других VL-плагинов (§9, уровень 1).
 *
 * Плагин получает инстанс `vl-tools` и публикует **провайдер** — группы и
 * обработчики:
 *
 * ```ts
 * const vt = (app.plugins as any).plugins['vl-tools'];
 * vt?.api?.registerHandlers({
 *   pluginId: 'vl-markdown',
 *   pluginName: 'VL Markdown',
 *   version: '1.0.0',
 *   groups: [{ id: 'vl', title: 'VL Markdown', icon: 'braces' }],
 *   handlers: [
 *     { id: 'vl-insert', title: 'Вставить конструкцию…', group: 'vl', icon: 'plus',
 *       run: (ctx) => { /* вставка через свой плагин *\/ } },
 *   ],
 * });
 * ```
 *
 * Названия передаются **уже локализованными** (`title`; `titleKey` — задел под
 * общий слой i18n). Если контракт недоступен — работает откат на реестр команд
 * Obsidian (уровень 0, `settings.externalCommands`).
 *
 * Разбор/валидация — чистые функции (тестируются без Obsidian).
 */
import type { Editor } from 'obsidian';

/** Версия VL-контракта (semver). Совместимость — по мажорной версии. */
export const VL_API_VERSION = '1.0.0';

/** Контекст, который интегратор передаёт внешнему обработчику. */
export interface VlEditorContext {
    /** Активный редактор (или `null` у «прикладных» действий). */
    editor: Editor | null;
    /** Текущее выделение. */
    selection: string;
}

/** Описание группы обработчиков внешнего плагина. */
export interface VlGroupDescriptor {
    /** Стабильный id (ссылается `VlHandlerDescriptor.group`). */
    id: string;
    /** Локализованное название (приоритет). */
    title?: string;
    /** i18n-ключ названия (задел под общий слой i18n). */
    titleKey?: string;
    icon?: string;
    order?: number;
}

/** Описание обработчика внешнего плагина. */
export interface VlHandlerDescriptor {
    /** Стабильный id (внутри плагина). */
    id: string;
    /** Локализованное название (приоритет). */
    title?: string;
    /** i18n-ключ названия. */
    titleKey?: string;
    /** Локализованное описание. */
    desc?: string;
    descKey?: string;
    /** id группы из `groups`. */
    group: string;
    icon?: string;
    /** Полный id команды Obsidian (для подсказки/отката). */
    command?: string;
    /** Доступность обработчика в контексте. */
    available?(ctx: VlEditorContext): boolean;
    /** Выполнить. */
    run(ctx: VlEditorContext): void | Promise<void>;
}

/** Провайдер обработчиков, публикуемый внешним плагином. */
export interface VlHandlersProvider {
    /** id плагина Obsidian. */
    pluginId: string;
    /** Название плагина (для группы по умолчанию). */
    pluginName: string;
    /** Версия контракта (semver). */
    version?: string;
    groups?: VlGroupDescriptor[];
    handlers: VlHandlerDescriptor[];
}

/** Runtime-API `vl-tools` (доступно как `plugin.api`). */
export interface VlApi {
    readonly version: string;
    /** Регистрирует обработчики внешнего плагина. */
    registerHandlers(provider: VlHandlersProvider): void;
    /** Снимает регистрацию по id плагина. */
    unregisterHandlers(pluginId: string): void;
}

/** Мажорная версия semver-строки (`1.2.3` → `1`). */
function major(version: string): number {
    const value = Number.parseInt(version.split('.')[0] ?? '', 10);
    return Number.isFinite(value) ? value : -1;
}

/** Совместима ли версия провайдера с текущим контрактом (по мажору). */
export function isCompatibleVersion(version: string): boolean {
    return major(version) === major(VL_API_VERSION);
}

/**
 * Проверяет и очищает провайдер. Возвращает `null`, если он непригоден
 * (нет `pluginId`, несовместимая версия, нет валидных обработчиков).
 */
export function parseProvider(raw: unknown): VlHandlersProvider | null {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const pluginId = String(obj.pluginId ?? '').trim();
    if (!pluginId) return null;

    const version = obj.version !== undefined ? String(obj.version) : VL_API_VERSION;
    if (!isCompatibleVersion(version)) return null;

    const groups: VlGroupDescriptor[] = [];
    if (Array.isArray(obj.groups)) {
        for (const item of obj.groups) {
            if (!item || typeof item !== 'object') continue;
            const group = item as Record<string, unknown>;
            const id = String(group.id ?? '').trim();
            if (!id) continue;
            groups.push({
                id,
                title: group.title !== undefined ? String(group.title) : undefined,
                titleKey: group.titleKey !== undefined ? String(group.titleKey) : undefined,
                icon: group.icon !== undefined ? String(group.icon) : undefined,
                order: typeof group.order === 'number' ? group.order : undefined,
            });
        }
    }

    const handlers: VlHandlerDescriptor[] = [];
    if (Array.isArray(obj.handlers)) {
        for (const item of obj.handlers) {
            if (!item || typeof item !== 'object') continue;
            const handler = item as Record<string, unknown>;
            const id = String(handler.id ?? '').trim();
            if (!id || typeof handler.run !== 'function') continue;
            handlers.push({
                id,
                title: handler.title !== undefined ? String(handler.title) : undefined,
                titleKey: handler.titleKey !== undefined ? String(handler.titleKey) : undefined,
                desc: handler.desc !== undefined ? String(handler.desc) : undefined,
                descKey: handler.descKey !== undefined ? String(handler.descKey) : undefined,
                group: String(handler.group ?? 'external'),
                icon: handler.icon !== undefined ? String(handler.icon) : undefined,
                command: handler.command !== undefined ? String(handler.command) : undefined,
                available: typeof handler.available === 'function'
                    ? (handler.available as (ctx: VlEditorContext) => boolean)
                    : undefined,
                run: handler.run as (ctx: VlEditorContext) => void | Promise<void>,
            });
        }
    }

    if (handlers.length === 0) return null;
    return {
        pluginId,
        pluginName: String(obj.pluginName ?? pluginId),
        version,
        groups,
        handlers,
    };
}

/** Пункт панели, полученный из провайдера внешнего плагина. */
export interface ExternalToolbarItem {
    /** Уникальный id действия. */
    id: string;
    title: string;
    category: string;
    icon: string;
    /** id команды Obsidian (если задан). */
    command?: string;
    available?(ctx: VlEditorContext): boolean;
    run(ctx: VlEditorContext): void | Promise<void>;
}

/** Разворачивает провайдер в пункты панели (категория — группа или имя плагина). */
export function providerToolbarItems(provider: VlHandlersProvider): ExternalToolbarItem[] {
    const groups = new Map((provider.groups ?? []).map((group) => [group.id, group]));
    return provider.handlers.map((handler) => {
        const group = groups.get(handler.group);
        return {
            id: `${provider.pluginId}:${handler.id}`,
            title: handler.title || handler.titleKey || handler.id,
            category: group?.title || group?.titleKey || provider.pluginName || provider.pluginId,
            icon: handler.icon ?? group?.icon ?? 'puzzle',
            command: handler.command,
            available: handler.available ? (ctx) => handler.available!(ctx) : undefined,
            run: (ctx) => handler.run(ctx),
        };
    });
}

/** Хранилище провайдеров внешних плагинов (в рантайме, без персистентности). */
export class ExternalHandlerRegistry {
    private readonly byPlugin = new Map<string, VlHandlersProvider>();

    /** Регистрирует провайдер (невалидный — игнорируется). */
    register(provider: VlHandlersProvider): void {
        const clean = parseProvider(provider);
        if (clean) this.byPlugin.set(clean.pluginId, clean);
    }

    /** Снимает регистрацию. */
    unregister(pluginId: string): void {
        this.byPlugin.delete(pluginId);
    }

    /** Все провайдеры (в порядке регистрации). */
    list(): VlHandlersProvider[] {
        return [...this.byPlugin.values()];
    }
}

/** Создаёт публичный `api` вокруг реестра провайдеров. */
export function createVlApi(registry: ExternalHandlerRegistry): VlApi {
    return {
        version: VL_API_VERSION,
        registerHandlers: (provider) => registry.register(provider),
        unregisterHandlers: (pluginId) => registry.unregister(pluginId),
    };
}
