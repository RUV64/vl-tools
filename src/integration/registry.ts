import type { VlHandler } from './handler';

/** Реестр обработчиков: регистрация, поиск, выборка по группе. */
export class HandlerRegistry {
    private readonly handlers = new Map<string, VlHandler>();

    /** Регистрирует обработчик (повторный id перезаписывает). */
    register(handler: VlHandler): void {
        this.handlers.set(handler.id, handler);
    }

    /** Обработчик по id. */
    get(id: string): VlHandler | undefined {
        return this.handlers.get(id);
    }

    /** Все обработчики в порядке регистрации. */
    list(): VlHandler[] {
        return [...this.handlers.values()];
    }

    /** Обработчики выбранной группы. */
    byGroup(group: string): VlHandler[] {
        return this.list().filter((handler) => handler.group === group);
    }
}
