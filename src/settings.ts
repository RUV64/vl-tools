import { App, Notice, PluginSettingTab, Setting, setIcon, type SettingDefinitionItem } from 'obsidian';

import { appCommandName, CommandPickerModal, listAppCommands, PluginPickerModal } from './command-picker-modal';
import { CustomSymbol } from './catalog';
import { EXTERNAL_CATEGORY, ExternalCommand } from './external';
import { detectLocale, nativeName, t, type LanguageSetting } from './i18n';
import { ICON_CHOICES } from './icons';
import type VlToolsPlugin from './main';
import { PRESETS, type CommandPreset } from './presets';
import { EXPORT_PATH } from './portable';
import { Snippet } from './snippets';
import type { ToolbarDisplay } from './toolbar-action';
import { ICON_SETS, setActiveIconSet } from './toolbar/icon-sets';
import { moveItem } from './toolbar/reorder';

/** Настройки VL Tools. */
export interface VlToolsSettings {
    /** Пользовательские сниппеты (локально для этой машины). */
    snippets: Snippet[];
    /** Внешние команды других плагинов (кнопки в панели). */
    externalCommands: ExternalCommand[];
    /** Открывать панель при запуске Obsidian. */
    toolbarOpenOnStartup: boolean;
    /** Показывать горизонтальную панель тулбаров вверху окна. */
    topToolbar: boolean;
    /** Показывать группу «Недавние» в панели. */
    showRecent: boolean;
    /** Недавние действия (id, новые в начале). */
    recent: string[];
    /** Порядок групп в панели. */
    categoryOrder: string[];
    /** Позиция плавающего тулбара (`null` — по умолчанию). */
    floatingPosition: { x: number; y: number } | null;
    /** Плавающий тулбар следует за курсором/выделением. */
    floatingFollowCursor: boolean;
    /** Избранные действия панели (id, напр. `insert:symbol:nbsp`). */
    favorites: string[];
    /** Показывать в панели только избранное. */
    toolbarOnlyFavorites: boolean;
    /** Вид кнопок панели: значок, подпись или и то и другое. */
    toolbarDisplay: ToolbarDisplay;
    /** Набор иконок панели (id из `toolbar/icon-sets.ts`). */
    iconSet: string;
    /** Скрытые группы панели. */
    hiddenToolbarGroups: string[];
    /** Скрытые отдельные команды панели (id действий). */
    hiddenActions: string[];
    /** Порядок отдельных команд панели (id действий). */
    actionOrder: string[];
    /** Формат вставки спецсимволов. */
    symbolFormat: 'unicode' | 'html';
    /** Свои символы (расширение каталога). */
    customSymbols: CustomSymbol[];
    /** Язык интерфейса (`auto` — по языку Obsidian/системы). */
    language: LanguageSetting;
}

export const DEFAULT_SETTINGS: VlToolsSettings = {
    snippets: [],
    externalCommands: [],
    toolbarOpenOnStartup: false,
    topToolbar: true,
    showRecent: true,
    recent: [],
    categoryOrder: [],
    floatingPosition: null,
    floatingFollowCursor: false,
    favorites: [],
    toolbarOnlyFavorites: false,
    toolbarDisplay: 'both',
    iconSet: 'default',
    hiddenToolbarGroups: [],
    hiddenActions: [],
    actionOrder: [],
    symbolFormat: 'unicode',
    customSymbols: [],
    language: 'auto',
};

/**
 * Настройки VL Tools описываются **декларативно** в `getSettingDefinitions()`
 * (Obsidian ≥ 1.13): Obsidian сам рендерит контролы, сохраняет значения и
 * индексирует их в поиске. Все строки — через `t()` из i18n.
 */
export class VlToolsSettingTab extends PluginSettingTab {
    constructor(app: App, private readonly plugin: VlToolsPlugin) {
        super(app, plugin);
    }

    /** Декларативное описание настроек (Obsidian ≥ 1.13). */
    getSettingDefinitions(): SettingDefinitionItem[] {
        return [
            this.languageSetting(),
            ...this.panelSettings(),
            ...this.symbolSettings(),
            ...this.snippetSettings(),
            ...this.externalSettings(),
            ...this.advancedSettings(),
        ];
    }

    /** Служебный заголовок раздела. */
    private heading(name: string): SettingDefinitionItem {
        return { name, render: (setting) => { setting.setHeading(); } };
    }

    /* ─────────────────────────────── язык ──────────────────────────────────── */

    private languageSetting(): SettingDefinitionItem {
        return {
            name: t('settings.language.name'),
            desc: t('settings.language.desc'),
            render: (setting) => {
                const detected = nativeName(detectLocale());
                setting.addDropdown((dropdown) => dropdown
                    .addOption('auto', t('settings.language.auto', { detected }))
                    .addOption('ru', t('settings.language.ru'))
                    .addOption('en', t('settings.language.en'))
                    .setValue(this.plugin.settings.language)
                    .onChange((value) => {
                        this.plugin.settings.language = value as LanguageSetting;
                        void this.plugin.saveSettings()
                            .then(() => this.plugin.refreshLocale())
                            .then(() => this.update());
                    }));
            },
        };
    }

    /* ──────────────────────────── панель и команды ─────────────────────────── */

    private panelSettings(): SettingDefinitionItem[] {
        const items: SettingDefinitionItem[] = [
            {
                name: t('settings.panel.open.name'),
                desc: t('settings.panel.open.desc'),
                render: (setting) => {
                    setting.addButton((button) =>
                        button.setButtonText(t('settings.panel.open.button')).onClick(() => void this.plugin.activateToolbar()),
                    );
                },
            },
            {
                name: t('settings.panel.floating.name'),
                desc: t('settings.panel.floating.desc'),
                render: (setting) => {
                    setting.addButton((button) =>
                        button.setButtonText(t('settings.panel.floating.button')).onClick(() => this.plugin.toggleFloatingToolbar()),
                    );
                },
            },
            {
                name: t('settings.panel.followCursor.name'),
                desc: t('settings.panel.followCursor.desc'),
                render: (setting) => {
                    setting.addToggle((toggle) => toggle
                        .setValue(this.plugin.settings.floatingFollowCursor)
                        .onChange(async (value) => {
                            this.plugin.settings.floatingFollowCursor = value;
                            await this.plugin.saveSettings();
                        }));
                },
            },
            {
                name: t('settings.panel.openOnStartup.name'),
                render: (setting) => {
                    setting.addToggle((toggle) => toggle
                        .setValue(this.plugin.settings.toolbarOpenOnStartup)
                        .onChange(async (value) => {
                            this.plugin.settings.toolbarOpenOnStartup = value;
                            await this.plugin.saveSettings();
                        }));
                },
            },
            {
                name: t('settings.panel.top.name'),
                desc: t('settings.panel.top.desc'),
                render: (setting) => {
                    setting.addToggle((toggle) => toggle
                        .setValue(this.plugin.settings.topToolbar)
                        .onChange((value) => { this.plugin.setTopToolbar(value); }));
                },
            },
            {
                name: t('settings.panel.showRecent.name'),
                desc: t('settings.panel.showRecent.desc'),
                render: (setting) => {
                    setting.addToggle((toggle) => toggle
                        .setValue(this.plugin.settings.showRecent)
                        .onChange(async (value) => {
                            this.plugin.settings.showRecent = value;
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                        }));
                },
            },
            {
                name: t('settings.panel.onlyFavorites.name'),
                desc: t('settings.panel.onlyFavorites.desc'),
                render: (setting) => {
                    setting.addToggle((toggle) => toggle
                        .setValue(this.plugin.settings.toolbarOnlyFavorites)
                        .onChange(async (value) => {
                            this.plugin.settings.toolbarOnlyFavorites = value;
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                        }));
                },
            },
            {
                name: t('settings.panel.display.name'),
                desc: t('settings.panel.display.desc'),
                render: (setting) => {
                    setting.addDropdown((dropdown) => dropdown
                        .addOption('both', t('settings.panel.display.both'))
                        .addOption('icons', t('settings.panel.display.icons'))
                        .addOption('text', t('settings.panel.display.text'))
                        .setValue(this.plugin.settings.toolbarDisplay)
                        .onChange(async (value) => {
                            this.plugin.settings.toolbarDisplay = value as ToolbarDisplay;
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                        }));
                },
            },
            {
                name: t('settings.panel.iconSet.name'),
                desc: t('settings.panel.iconSet.desc'),
                render: (setting) => {
                    setting.addDropdown((dropdown) => {
                        for (const set of ICON_SETS) dropdown.addOption(set.id, t(set.nameKey));
                        dropdown.setValue(this.plugin.settings.iconSet).onChange(async (value) => {
                            this.plugin.settings.iconSet = value;
                            setActiveIconSet(value);
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                        });
                    });
                },
            },
        ];

        items.push(this.heading(t('settings.panel.categoryOrder.heading')));
        items.push({ name: t('settings.panel.groups.desc'), render: () => { /* описание */ } });
        const categories = this.plugin.getToolbarCategories();
        categories.forEach((category, index) => {
            items.push({
                id: `category-order-${category}`,
                name: category,
                render: (setting) => {
                    setting
                        .addExtraButton((button) =>
                            button
                                .setIcon('chevron-up')
                                .setTooltip(t('settings.panel.moveUp'))
                                .setDisabled(index === 0)
                                .onClick(() => void this.moveCategory(category, -1)),
                        )
                        .addExtraButton((button) =>
                            button
                                .setIcon('chevron-down')
                                .setTooltip(t('settings.panel.moveDown'))
                                .setDisabled(index === categories.length - 1)
                                .onClick(() => void this.moveCategory(category, 1)),
                        )
                        .addToggle((toggle) =>
                            toggle
                                .setValue(!this.plugin.settings.hiddenToolbarGroups.includes(category))
                                .setTooltip(t('settings.panel.group.visible'))
                                .onChange((value) => void this.toggleGroupVisibility(category, value)),
                        );
                },
            });
        });

        items.push({
            name: t('settings.panel.commands.heading'),
            desc: t('settings.panel.commands.desc'),
            render: (setting) => this.renderCommandsOrder(setting),
        });
        return items;
    }

    /** Список команд: перетаскивание (порядок) и чекбокс (видимость). */
    private renderCommandsOrder(setting: Setting): void {
        const toolbarHandlers = this.plugin.registry.list().filter((handler) => handler.toolbar);
        const byActionId = new Map(toolbarHandlers.map((handler) => [`handler:${handler.id}`, handler]));
        const defaultIds = [...byActionId.keys()];
        const explicitIds = this.plugin.settings.actionOrder.filter((id) => byActionId.has(id));
        const ids = [...explicitIds, ...defaultIds.filter((id) => !explicitIds.includes(id))];

        setting.settingEl.empty();
        setting.settingEl.addClass('vl-tools-reorder');
        const list = setting.settingEl.createDiv({ cls: 'vl-tools-reorder-list' });
        for (const actionId of ids) {
            const handler = byActionId.get(actionId);
            if (!handler) continue;
            const row = list.createDiv({ cls: 'vl-tools-reorder-item', attr: { draggable: 'true' } });

            const grip = row.createSpan({ cls: 'vl-tools-reorder-grip' });
            setIcon(grip, 'grip-vertical');
            row.createSpan({ cls: 'vl-tools-reorder-label', text: t(handler.titleKey, handler.titleParams) });
            const checkbox = row.createEl('input', { type: 'checkbox', cls: 'vl-tools-reorder-visible' });
            checkbox.checked = !this.plugin.settings.hiddenActions.includes(actionId);
            checkbox.addEventListener('change', () => void this.toggleActionVisibility(actionId, checkbox.checked));

            row.addEventListener('dragstart', (event) => {
                event.dataTransfer?.setData('text/plain', actionId);
                row.addClass('is-dragging');
            });
            row.addEventListener('dragend', () => row.removeClass('is-dragging'));
            row.addEventListener('dragover', (event) => {
                event.preventDefault();
                row.addClass('is-over');
            });
            row.addEventListener('dragleave', () => row.removeClass('is-over'));
            row.addEventListener('drop', (event) => {
                event.preventDefault();
                row.removeClass('is-over');
                const from = ids.indexOf(event.dataTransfer?.getData('text/plain') ?? '');
                const to = ids.indexOf(actionId);
                if (from < 0 || to < 0 || from === to) return;
                void this.setActionOrder(moveItem(ids, from, to));
            });
        }
    }

    /** Сохраняет новый порядок команд панели. */
    private async setActionOrder(order: string[]): Promise<void> {
        this.plugin.settings.actionOrder = order;
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
        this.update();
    }

    /** Показывает/скрывает отдельную команду панели. */
    private async toggleActionVisibility(id: string, visible: boolean): Promise<void> {
        const hidden = new Set(this.plugin.settings.hiddenActions);
        if (visible) hidden.delete(id);
        else hidden.add(id);
        this.plugin.settings.hiddenActions = [...hidden];
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
    }

    /** Показывает/скрывает группу панели. */
    private async toggleGroupVisibility(category: string, visible: boolean): Promise<void> {
        const hidden = new Set(this.plugin.settings.hiddenToolbarGroups);
        if (visible) hidden.delete(category);
        else hidden.add(category);
        this.plugin.settings.hiddenToolbarGroups = [...hidden];
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
    }

    private async moveCategory(category: string, delta: number): Promise<void> {
        const order = this.plugin.getToolbarCategories();
        const from = order.indexOf(category);
        const to = from + delta;
        if (from < 0 || to < 0 || to >= order.length) return;
        [order[from], order[to]] = [order[to], order[from]];
        this.plugin.settings.categoryOrder = order;
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
        this.update();
    }

    /* ──────────────────────────────── символы ──────────────────────────────── */

    private symbolSettings(): SettingDefinitionItem[] {
        const items: SettingDefinitionItem[] = [
            {
                name: t('settings.symbols.format.name'),
                desc: t('settings.symbols.format.desc'),
                render: (setting) => {
                    setting.addDropdown((dropdown) =>
                        dropdown
                            .addOption('unicode', 'Unicode')
                            .addOption('html', 'HTML')
                            .setValue(this.plugin.settings.symbolFormat)
                            .onChange(async (value) => {
                                this.plugin.settings.symbolFormat = value as 'unicode' | 'html';
                                await this.plugin.saveSettings();
                                this.plugin.refreshToolbars();
                            }),
                    );
                },
            },
            this.heading(t('settings.symbols.custom.heading')),
        ];

        const symbols = this.plugin.settings.customSymbols;
        for (const symbol of symbols) {
            items.push({
                id: `custom-symbol-${symbol.id}`,
                name: symbol.label,
                desc: symbol.text,
                render: (setting) => {
                    setting.addExtraButton((button) =>
                        button
                            .setIcon('trash')
                            .setTooltip(t('settings.symbols.custom.delete'))
                            .onClick(async () => {
                                const index = symbols.indexOf(symbol);
                                if (index >= 0) symbols.splice(index, 1);
                                await this.plugin.saveSettings();
                                this.plugin.refreshToolbars();
                                this.update();
                            }),
                    );
                },
            });
        }
        items.push(this.addSymbolSetting());
        return items;
    }

    private addSymbolSetting(): SettingDefinitionItem {
        let label = '';
        let text = '';
        return {
            name: t('settings.symbols.add.name'),
            desc: t('settings.symbols.add.desc'),
            render: (setting) => {
                setting
                    .addText((input) =>
                        input.setPlaceholder(t('settings.symbols.add.labelPlaceholder')).onChange((value) => { label = value.trim(); }),
                    )
                    .addText((input) =>
                        input.setPlaceholder(t('settings.symbols.add.textPlaceholder')).onChange((value) => { text = value; }),
                    )
                    .addButton((button) =>
                        button.setButtonText(t('settings.symbols.add.button')).onClick(async () => {
                            if (!text) return;
                            this.plugin.settings.customSymbols.push({
                                id: `custom-${Date.now().toString(36)}`,
                                label: label || text,
                                text,
                            });
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                            this.update();
                        }),
                    );
            },
        };
    }

    /* ──────────────────────────────── сниппеты ─────────────────────────────── */

    private snippetSettings(): SettingDefinitionItem[] {
        const items: SettingDefinitionItem[] = [
            { name: t('settings.snippets.hint'), render: () => { /* только подсказка */ } },
        ];

        const snippets = this.plugin.settings.snippets;
        for (const snippet of snippets) {
            items.push({
                id: `snippet-name-${snippet.id}`,
                name: t('settings.snippets.name'),
                render: (setting) => {
                    setting
                        .addText((text) =>
                            text.setValue(snippet.name).onChange(async (value) => {
                                snippet.name = value.trim() || t('settings.snippets.defaultName');
                                await this.plugin.saveSettings();
                                this.plugin.refreshToolbars();
                            }),
                        )
                        .addExtraButton((button) =>
                            button
                                .setIcon('trash')
                                .setTooltip(t('settings.snippets.delete'))
                                .onClick(async () => {
                                    const index = snippets.indexOf(snippet);
                                    if (index >= 0) snippets.splice(index, 1);
                                    await this.plugin.saveSettings();
                                    this.plugin.refreshToolbars();
                                    this.update();
                                }),
                        );
                },
            });
            items.push({
                id: `snippet-body-${snippet.id}`,
                name: t('settings.snippets.body'),
                desc: t('settings.snippets.bodyDesc'),
                render: (setting) => {
                    setting.addTextArea((area) => {
                        area.setValue(snippet.body).onChange(async (value) => {
                            snippet.body = value;
                            await this.plugin.saveSettings();
                        });
                        area.inputEl.rows = 4;
                    });
                },
            });
        }

        items.push({
            name: t('settings.snippets.add'),
            render: (setting) => {
                setting.addButton((button) =>
                    button.setButtonText(t('settings.snippets.add')).onClick(async () => {
                        snippets.push({
                            id: `snippet-${Date.now().toString(36)}`,
                            name: t('settings.snippets.newName'),
                            body: '${cursor}',
                        });
                        await this.plugin.saveSettings();
                        this.plugin.refreshToolbars();
                        this.update();
                    }),
                );
            },
        });
        return items;
    }

    /* ──────────────────────────── внешние команды ───────────────────────────── */

    private externalSettings(): SettingDefinitionItem[] {
        const items: SettingDefinitionItem[] = [
            { name: t('settings.external.hint'), render: () => { /* только подсказка */ } },
        ];

        const commands = this.plugin.settings.externalCommands;
        for (const command of commands) {
            items.push({
                id: `external-${command.id}`,
                name: command.label || command.id,
                desc: command.id,
                render: (setting) => {
                    setting
                        .addDropdown((dropdown) => {
                            for (const category of this.plugin.getToolbarCategories()) dropdown.addOption(category, category);
                            dropdown.setValue(command.category || EXTERNAL_CATEGORY).onChange(async (value) => {
                                command.category = value;
                                await this.plugin.saveSettings();
                                this.plugin.refreshToolbars();
                            });
                        })
                        .addDropdown((dropdown) => {
                            for (const icon of ICON_CHOICES) dropdown.addOption(icon, icon);
                            dropdown.setValue(command.icon || 'puzzle').onChange(async (value) => {
                                command.icon = value;
                                await this.plugin.saveSettings();
                                this.plugin.refreshToolbars();
                            });
                        })
                        .addExtraButton((button) =>
                            button
                                .setIcon('trash')
                                .setTooltip(t('settings.external.remove'))
                                .onClick(async () => {
                                    const index = commands.indexOf(command);
                                    if (index >= 0) commands.splice(index, 1);
                                    await this.plugin.saveSettings();
                                    this.plugin.refreshToolbars();
                                    this.update();
                                }),
                        );
                },
            });
        }

        items.push({
            name: t('settings.external.add'),
            render: (setting) => {
                setting
                    .addButton((button) =>
                        button.setButtonText(t('settings.external.add')).onClick(() =>
                            new CommandPickerModal(this.app, (command) => void this.addExternal(command.id, command.name)).open(),
                        ),
                    )
                    .addButton((button) =>
                        button.setButtonText(t('settings.external.addPlugin')).onClick(() =>
                            new PluginPickerModal(this.app, (plugin) => void this.addPluginCommands(plugin)).open(),
                        ),
                    );
            },
        });

        items.push({
            name: t('settings.external.vl.name'),
            desc: t('settings.external.vl.desc'),
            render: (setting) => {
                setting.addButton((button) =>
                    button.setButtonText(t('settings.external.vl.button')).onClick(() => void this.plugin.addVlMarkdownCommands()),
                );
            },
        });

        items.push(this.heading(t('settings.external.presets.heading')));
        for (const preset of PRESETS) {
            items.push({
                id: `preset-${preset.id}`,
                name: preset.label,
                desc: t('settings.external.presetDesc', { plugin: preset.plugin }),
                render: (setting) => {
                    setting.addButton((button) =>
                        button.setButtonText(t('settings.external.presetAdd')).onClick(() => void this.addPreset(preset)),
                    );
                },
            });
        }
        return items;
    }

    private async addExternal(id: string, label: string): Promise<void> {
        const commands = this.plugin.settings.externalCommands;
        if (commands.some((command) => command.id === id)) return;
        commands.push({ id, label });
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
        this.update();
    }

    /** Добавляет в панель все команды выбранного плагина (по префиксу id). */
    private async addPluginCommands(plugin: { id: string }): Promise<void> {
        const commands = this.plugin.settings.externalCommands;
        const prefix = `${plugin.id}:`;
        const available = listAppCommands(this.app).filter((command) => command.id.startsWith(prefix));
        for (const command of available) {
            if (!commands.some((c) => c.id === command.id)) commands.push({ id: command.id, label: command.name });
        }
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
        this.update();
    }

    private async addPreset(preset: CommandPreset): Promise<void> {
        const available = new Set(listAppCommands(this.app).map((command) => command.id));
        const ids = preset.commands
            .map((command) => `${preset.plugin}:${command}`)
            .filter((id) => available.has(id));
        if (ids.length === 0) {
            new Notice(t('settings.external.presetNotFound', { plugin: preset.plugin }));
            return;
        }
        const commands = this.plugin.settings.externalCommands;
        for (const id of ids) {
            if (!commands.some((command) => command.id === id)) commands.push({ id, label: appCommandName(this.app, id) });
        }
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
        this.update();
    }

    /* ─────────────────────────────── дополнительно ──────────────────────────── */

    private advancedSettings(): SettingDefinitionItem[] {
        return [
            {
                name: t('settings.advanced.export.name'),
                desc: t('settings.advanced.export.desc', { path: EXPORT_PATH }),
                render: (setting) => {
                    setting
                        .addButton((button) => button.setButtonText(t('settings.advanced.export.button')).onClick(() => void this.plugin.exportConfig()))
                        .addButton((button) => button.setButtonText(t('settings.advanced.import.button')).onClick(() => void this.plugin.importConfig()));
                },
            },
        ];
    }
}
