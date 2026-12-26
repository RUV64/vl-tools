import { App, SuggestModal } from 'obsidian';

import { t } from './i18n';

/**
 * Доступ к реестру команд Obsidian.
 *
 * `App.commands` не входит в публичные типы Obsidian, поэтому обращаемся через
 * минимальный локальный интерфейс и защитные проверки.
 */

/** Команда Obsidian (id + имя). */
export interface AppCommand {
    id: string;
    name: string;
}

interface CommandRegistryLike {
    listCommands(): AppCommand[];
    findCommand(id: string): AppCommand | undefined;
    executeCommandById(id: string): boolean;
}

function registry(app: App): CommandRegistryLike | null {
    const commands = (app as unknown as { commands?: CommandRegistryLike }).commands;
    return commands && typeof commands.listCommands === 'function' ? commands : null;
}

/** Список команд Obsidian (по умолчанию без команд самого VL Tools). */
export function listAppCommands(app: App, excludePrefix = 'vl-tools:'): AppCommand[] {
    const reg = registry(app);
    if (!reg) return [];
    return reg.listCommands().filter((command) => !command.id.startsWith(excludePrefix));
}

/** Имя команды по id (или сам id, если команда недоступна/плагин выключен). */
export function appCommandName(app: App, id: string): string {
    return registry(app)?.findCommand(id)?.name ?? id;
}

/** Плагины, у которых есть команды: id плагина и число команд. */
export function listCommandPlugins(app: App): { id: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const command of listAppCommands(app)) {
        const prefix = command.id.includes(':') ? command.id.slice(0, command.id.indexOf(':')) : command.id;
        counts.set(prefix, (counts.get(prefix) ?? 0) + 1);
    }
    return [...counts.entries()]
        .map(([id, count]) => ({ id, count }))
        .sort((a, b) => a.id.localeCompare(b.id));
}

/** Выполняет команду Obsidian; `false`, если команда недоступна. */
export function executeAppCommand(app: App, id: string): boolean {
    return registry(app)?.executeCommandById(id) ?? false;
}

/** Модал выбора команды Obsidian из списка доступных. */
export class CommandPickerModal extends SuggestModal<AppCommand> {
    constructor(app: App, private readonly onPick: (command: AppCommand) => void) {
        super(app);
        this.setPlaceholder(t('commandPicker.placeholder'));
    }

    getSuggestions(query: string): AppCommand[] {
        const all = listAppCommands(this.app);
        const q = query.trim().toLowerCase();
        const matched = q ? all.filter((c) => `${c.name} ${c.id}`.toLowerCase().includes(q)) : all;
        return matched.slice(0, 100);
    }

    renderSuggestion(command: AppCommand, el: HTMLElement): void {
        el.createDiv({ text: command.name });
        el.createDiv({ cls: 'vl-tools-item-hint', text: command.id });
    }

    onChooseSuggestion(command: AppCommand): void {
        this.onPick(command);
    }
}

/** Модал выбора плагина, чьи команды добавить разом. */
export class PluginPickerModal extends SuggestModal<{ id: string; count: number }> {
    constructor(app: App, private readonly onPick: (plugin: { id: string; count: number }) => void) {
        super(app);
        this.setPlaceholder(t('pluginPicker.placeholder'));
    }

    getSuggestions(query: string): { id: string; count: number }[] {
        const all = listCommandPlugins(this.app);
        const q = query.trim().toLowerCase();
        return q ? all.filter((p) => p.id.toLowerCase().includes(q)) : all;
    }

    renderSuggestion(plugin: { id: string; count: number }, el: HTMLElement): void {
        el.createDiv({ text: plugin.id });
        el.createDiv({ cls: 'vl-tools-item-hint', text: t('pluginPicker.count', { count: plugin.count }) });
    }

    onChooseSuggestion(plugin: { id: string; count: number }): void {
        this.onPick(plugin);
    }
}
