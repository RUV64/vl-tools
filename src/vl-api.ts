/**
 * VL-контракт: runtime-API `vl-tools` для других плагинов (уровень 1, §9).
 *
 * Плагин получает инстанс `vl-tools` и публикует дескриптор:
 *
 * ```ts
 * const vt = (app.plugins as any).plugins['vl-tools'];
 * vt?.vlApi?.registerHandlers('vl-markdown', {
 *   version: '1.0.0',
 *   groups: [{ id: 'vl', title: 'VL Markdown', icon: 'braces' }],
 *   handlers: [{ command: 'vl-markdown:vl-insert', title: 'Вставить…', group: 'vl', icon: 'plus' }],
 * });
 * ```
 *
 * Дескриптор даёт панели кнопки с иконками/группами, не требуя ручной
 * настройки внешних команд. Если контракт недоступен — работает откат на
 * реестр команд Obsidian (уровень 0, `settings.externalCommands`).
 *
 * Разбор/валидация — чистые функции (тестируются без Obsidian).
 */

/** Версия VL-контракта (semver). Совместимость — по мажорной версии. */
export const VL_API_VERSION = '1.0.0';

/** Группа, публикуемая внешним плагином. */
export interface VlApiGroup {
    /** Стабильный id группы (ссылается `VlApiHandler.group`). */
    id: string;
    /** Название для интерфейса (локализовано плагином-источником). */
    title: string;
    icon?: string;
}

/** Обработчик внешнего плагина — кнопка панели. */
export interface VlApiHandler {
    /** Полный id команды Obsidian (`<plugin>:<command>`). */
    command: string;
    /** Название кнопки (локализовано плагином-источником). */
    title: string;
    /** id группы из `groups` (иначе — группа по id плагина). */
    group?: string;
    icon?: string;
    hint?: string;
}

/** Дескриптор, публикуемый внешним VL-плагином. */
export interface VlApiDescriptor {
    /** Версия контракта (semver). */
    version: string;
    groups?: VlApiGroup[];
    handlers: VlApiHandler[];
}

/** Runtime-API `vl-tools` (доступно как `plugin.vlApi`). */
export interface VlApi {
    readonly version: string;
    /** Регистрирует обработчики внешнего плагина по его id. */
    registerHandlers(pluginId: string, descriptor: VlApiDescriptor): void;
    /** Снимает регистрацию (например, при выгрузке плагина). */
    unregisterHandlers(pluginId: string): void;
}

/** Мажорная версия semver-строки (`1.2.3` → `1`). */
function major(version: string): number {
    const value = Number.parseInt(version.split('.')[0] ?? '', 10);
    return Number.isFinite(value) ? value : -1;
}

/** Совместима ли версия дескриптора с текущим контрактом (по мажору). */
export function isCompatibleVersion(version: string): boolean {
    return major(version) === major(VL_API_VERSION);
}

/**
 * Проверяет и очищает дескриптор. Возвращает `null`, если он непригоден
 * (несовместимая версия, нет валидных обработчиков).
 */
export function parseDescriptor(raw: unknown): VlApiDescriptor | null {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const version = String(obj.version ?? '');
    if (!isCompatibleVersion(version)) return null;

    const groups: VlApiGroup[] = [];
    if (Array.isArray(obj.groups)) {
        for (const item of obj.groups) {
            if (!item || typeof item !== 'object') continue;
            const group = item as Record<string, unknown>;
            const id = String(group.id ?? '').trim();
            if (!id) continue;
            groups.push({
                id,
                title: String(group.title ?? id).trim() || id,
                icon: group.icon !== undefined ? String(group.icon) : undefined,
            });
        }
    }

    const handlers: VlApiHandler[] = [];
    if (Array.isArray(obj.handlers)) {
        for (const item of obj.handlers) {
            if (!item || typeof item !== 'object') continue;
            const handler = item as Record<string, unknown>;
            const command = String(handler.command ?? '').trim();
            if (!command) continue;
            handlers.push({
                command,
                title: String(handler.title ?? command).trim() || command,
                group: handler.group !== undefined ? String(handler.group) : undefined,
                icon: handler.icon !== undefined ? String(handler.icon) : undefined,
                hint: handler.hint !== undefined ? String(handler.hint) : undefined,
            });
        }
    }

    if (handlers.length === 0) return null;
    return { version, groups, handlers };
}

/** Пункт панели, полученный из дескриптора внешнего плагина. */
export interface ExternalToolbarItem {
    command: string;
    title: string;
    category: string;
    icon: string;
    hint: string;
}

/** Разворачивает дескриптор в пункты панели (категория — группа или id плагина). */
export function externalToolbarItems(pluginId: string, descriptor: VlApiDescriptor): ExternalToolbarItem[] {
    const groups = new Map((descriptor.groups ?? []).map((group) => [group.id, group]));
    return descriptor.handlers.map((handler) => {
        const group = handler.group ? groups.get(handler.group) : undefined;
        return {
            command: handler.command,
            title: handler.title,
            category: group?.title ?? pluginId,
            icon: handler.icon ?? group?.icon ?? 'puzzle',
            hint: handler.command,
        };
    });
}

/** Хранилище дескрипторов внешних плагинов (в рантайме, без персистентности). */
export class ExternalHandlerRegistry {
    private readonly byPlugin = new Map<string, VlApiDescriptor>();

    /** Регистрирует дескриптор плагина (невалидный — игнорируется). */
    register(pluginId: string, descriptor: VlApiDescriptor): void {
        const clean = parseDescriptor(descriptor);
        if (clean) this.byPlugin.set(pluginId, clean);
    }

    /** Снимает регистрацию плагина. */
    unregister(pluginId: string): void {
        this.byPlugin.delete(pluginId);
    }

    /** Все дескрипторы (в порядке регистрации). */
    list(): { pluginId: string; descriptor: VlApiDescriptor }[] {
        return [...this.byPlugin.entries()].map(([pluginId, descriptor]) => ({ pluginId, descriptor }));
    }
}

/** Создаёт публичный `vlApi` вокруг реестра дескрипторов. */
export function createVlApi(registry: ExternalHandlerRegistry): VlApi {
    return {
        version: VL_API_VERSION,
        registerHandlers: (pluginId, descriptor) => registry.register(pluginId, descriptor),
        unregisterHandlers: (pluginId) => registry.unregister(pluginId),
    };
}
