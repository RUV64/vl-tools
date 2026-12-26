import { App, Notice, PluginSettingTab, Setting } from 'obsidian';

import { appCommandName, CommandPickerModal, listAppCommands, PluginPickerModal } from './command-picker-modal';
import { CustomSymbol } from './catalog';
import { EXTERNAL_CATEGORY, ExternalCommand } from './external';
import { ICON_CHOICES } from './icons';
import type VlToolsPlugin from './main';
import { PRESETS, type CommandPreset } from './presets';
import { EXPORT_PATH } from './portable';
import { Snippet } from './snippets';

/** Настройки VL Tools. */
export interface VlToolsSettings {
    /** Пользовательские сниппеты (локально для этой машины). */
    snippets: Snippet[];
    /** Внешние команды других плагинов (кнопки в панели). */
    externalCommands: ExternalCommand[];
    /** Открывать панель при запуске Obsidian. */
    toolbarOpenOnStartup: boolean;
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
    /** Регистрировать команды-алиасы старых плагинов (PasteTypo/Text2Table). */
    legacyAliasCommands: boolean;
    /** Избранные действия панели (id, напр. `insert:symbol:nbsp`). */
    favorites: string[];
    /** Показывать в панели только избранное. */
    toolbarOnlyFavorites: boolean;
    /** Формат вставки спецсимволов. */
    symbolFormat: 'unicode' | 'html';
    /** Свои символы (расширение каталога). */
    customSymbols: CustomSymbol[];
}

export const DEFAULT_SETTINGS: VlToolsSettings = {
    snippets: [],
    externalCommands: [],
    toolbarOpenOnStartup: false,
    showRecent: true,
    recent: [],
    categoryOrder: [],
    floatingPosition: null,
    floatingFollowCursor: false,
    legacyAliasCommands: false,
    favorites: [],
    toolbarOnlyFavorites: false,
    symbolFormat: 'unicode',
    customSymbols: [],
};

/**
 * Настройки VL Tools: разделы по функционалу, разворачиваются по нажатию.
 * Значения по возможности выбираются из списков/переключателей; ручной ввод —
 * только как крайний случай (своё имя автора, тело сниппета, путь к файлу).
 */
export class VlToolsSettingTab extends PluginSettingTab {
    private readonly openSections = new Set<string>(['Панель и команды']);

    constructor(app: App, private readonly plugin: VlToolsPlugin) {
        super(app, plugin);
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        this.renderPanel(this.section(containerEl, 'Панель и команды', true));
        this.renderCatalog(this.section(containerEl, 'Символы'));
        this.renderSnippets(this.section(containerEl, 'Сниппеты'));
        this.renderExternalCommands(this.section(containerEl, 'Внешние команды'));
        this.renderAdvanced(this.section(containerEl, 'Дополнительно'));
    }

    /** Разворачивающийся раздел; состояние (открыт/закрыт) сохраняется. */
    private section(containerEl: HTMLElement, title: string, open = false): HTMLElement {
        if (open) this.openSections.add(title);
        const details = containerEl.createEl('details', { cls: 'vl-tools-section' });
        if (this.openSections.has(title)) details.setAttribute('open', '');
        details.createEl('summary', { cls: 'vl-tools-section-title', text: title });
        details.addEventListener('toggle', () => {
            if (details.open) this.openSections.add(title);
            else this.openSections.delete(title);
        });
        return details.createDiv({ cls: 'vl-tools-section-body' });
    }

    /* ──────────────────────────── панель и команды ──────────────────────────── */

    private renderPanel(containerEl: HTMLElement): void {
        new Setting(containerEl)
            .setName('Панель VL Tools')
            .setDesc('Вкладка с кнопками каталога, сниппетов и внешних команд.')
            .addButton((button) =>
                button.setButtonText('Открыть панель').onClick(() => void this.plugin.activateToolbar()),
            );

        new Setting(containerEl)
            .setName('Плавающий тулбар')
            .setDesc('Полоса поверх редактора; перетаскивается за заголовок, положение запоминается.')
            .addButton((button) =>
                button.setButtonText('Показать/скрыть').onClick(() => this.plugin.toggleFloatingToolbar()),
            );

        new Setting(containerEl)
            .setName('Следовать за курсором')
            .setDesc('Плавающий тулбар встаёт рядом с выделением/курсором.')
            .addToggle((toggle) =>
                toggle.setValue(this.plugin.settings.floatingFollowCursor).onChange(async (value) => {
                    this.plugin.settings.floatingFollowCursor = value;
                    await this.plugin.saveSettings();
                }),
            );

        new Setting(containerEl)
            .setName('Открывать панель при запуске')
            .addToggle((toggle) =>
                toggle.setValue(this.plugin.settings.toolbarOpenOnStartup).onChange(async (value) => {
                    this.plugin.settings.toolbarOpenOnStartup = value;
                    await this.plugin.saveSettings();
                }),
            );

        new Setting(containerEl)
            .setName('Показывать «Недавние»')
            .setDesc('Группа недавно использованных действий сверху панели.')
            .addToggle((toggle) =>
                toggle.setValue(this.plugin.settings.showRecent).onChange(async (value) => {
                    this.plugin.settings.showRecent = value;
                    await this.plugin.saveSettings();
                    this.plugin.refreshToolbars();
                }),
            );

        new Setting(containerEl)
            .setName('Только избранное')
            .setDesc('В панели — лишь отмеченные звёздочкой действия (звёздочка — в палитре вставки).')
            .addToggle((toggle) =>
                toggle.setValue(this.plugin.settings.toolbarOnlyFavorites).onChange(async (value) => {
                    this.plugin.settings.toolbarOnlyFavorites = value;
                    await this.plugin.saveSettings();
                    this.plugin.refreshToolbars();
                }),
            );

        this.renderCategoryOrder(containerEl);
    }

    /** Порядок групп в панели (стрелками). */
    private renderCategoryOrder(containerEl: HTMLElement): void {
        new Setting(containerEl).setName('Порядок групп').setHeading();
        const categories = this.plugin.getToolbarCategories();
        categories.forEach((category, index) => {
            new Setting(containerEl)
                .setName(category)
                .addExtraButton((button) =>
                    button
                        .setIcon('chevron-up')
                        .setTooltip('Выше')
                        .setDisabled(index === 0)
                        .onClick(() => void this.moveCategory(category, -1)),
                )
                .addExtraButton((button) =>
                    button
                        .setIcon('chevron-down')
                        .setTooltip('Ниже')
                        .setDisabled(index === categories.length - 1)
                        .onClick(() => void this.moveCategory(category, 1)),
                );
        });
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
        this.display();
    }

    /* ──────────────────────────────── каталог ──────────────────────────────── */

    private renderCatalog(containerEl: HTMLElement): void {
        new Setting(containerEl)
            .setName('Формат спецсимволов')
            .setDesc('Unicode (символ) или HTML-запись.')
            .addDropdown((dropdown) =>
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

        new Setting(containerEl).setName('Свои символы').setHeading();
        const symbols = this.plugin.settings.customSymbols;
        for (const symbol of symbols) {
            new Setting(containerEl)
                .setName(symbol.label)
                .setDesc(symbol.text)
                .addExtraButton((button) =>
                    button
                        .setIcon('trash')
                        .setTooltip('Удалить символ')
                        .onClick(async () => {
                            const index = symbols.indexOf(symbol);
                            if (index >= 0) symbols.splice(index, 1);
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                            this.display();
                        }),
                );
        }

        let label = '';
        let text = '';
        new Setting(containerEl)
            .setName('Добавить символ')
            .setDesc('Ввод вручную — это содержимое пользователя.')
            .addText((input) => input.setPlaceholder('Название').onChange((value) => (label = value.trim())))
            .addText((input) => input.setPlaceholder('Текст').onChange((value) => (text = value)))
            .addButton((button) =>
                button.setButtonText('Добавить').onClick(async () => {
                    if (!text) return;
                    symbols.push({ id: `custom-${Date.now().toString(36)}`, label: label || text, text });
                    await this.plugin.saveSettings();
                    this.plugin.refreshToolbars();
                    this.display();
                }),
            );
    }

    /* ──────────────────────────────── сниппеты ──────────────────────────────── */

    private renderSnippets(containerEl: HTMLElement): void {
        containerEl.createEl('p', {
            cls: 'setting-item-description',
            text: 'Шаблоны с ${cursor} (позиция курсора) и ${sel} (выделение). Доступны в палитре и панели.',
        });

        const snippets = this.plugin.settings.snippets;
        for (const snippet of snippets) {
            const box = containerEl.createDiv({ cls: 'vl-tools-snippet' });
            new Setting(box)
                .setName('Название')
                .addText((text) =>
                    text.setValue(snippet.name).onChange(async (value) => {
                        snippet.name = value.trim() || 'Сниппет';
                        await this.plugin.saveSettings();
                        this.plugin.refreshToolbars();
                    }),
                )
                .addExtraButton((button) =>
                    button
                        .setIcon('trash')
                        .setTooltip('Удалить сниппет')
                        .onClick(async () => {
                            const index = snippets.indexOf(snippet);
                            if (index >= 0) snippets.splice(index, 1);
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                            this.display();
                        }),
                );
            new Setting(box)
                .setName('Тело')
                .setDesc('Ввод вручную — это шаблон пользователя.')
                .addTextArea((area) => {
                    area.setValue(snippet.body).onChange(async (value) => {
                        snippet.body = value;
                        await this.plugin.saveSettings();
                    });
                    area.inputEl.rows = 4;
                });
        }

        new Setting(containerEl).addButton((button) =>
            button.setButtonText('Добавить сниппет').onClick(async () => {
                snippets.push({
                    id: `snippet-${Date.now().toString(36)}`,
                    name: 'Новый сниппет',
                    body: '${cursor}',
                });
                await this.plugin.saveSettings();
                this.plugin.refreshToolbars();
                this.display();
            }),
        );
    }

    /* ──────────────────────────── внешние команды ───────────────────────────── */

    private renderExternalCommands(containerEl: HTMLElement): void {
        containerEl.createEl('p', {
            cls: 'setting-item-description',
            text: 'Команды других плагинов (напр. rutypograph-ob:apply-typography, vaultline-obsidian:preset-espd) — кнопками в панели.',
        });

        const commands = this.plugin.settings.externalCommands;
        for (const command of commands) {
            new Setting(containerEl)
                .setName(command.label || command.id)
                .setDesc(command.id)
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
                        .setTooltip('Убрать команду')
                        .onClick(async () => {
                            const index = commands.indexOf(command);
                            if (index >= 0) commands.splice(index, 1);
                            await this.plugin.saveSettings();
                            this.plugin.refreshToolbars();
                            this.display();
                        }),
                );
        }

        const add = async (id: string, label: string): Promise<void> => {
            if (commands.some((c) => c.id === id)) return;
            commands.push({ id, label });
            await this.plugin.saveSettings();
            this.plugin.refreshToolbars();
            this.display();
        };

        new Setting(containerEl)
            .addButton((button) =>
                button.setButtonText('Добавить команду…').onClick(() =>
                    new CommandPickerModal(this.app, (command) => void add(command.id, command.name)).open(),
                ),
            )
            .addButton((button) =>
                button.setButtonText('Добавить команды плагина…').onClick(() =>
                    new PluginPickerModal(this.app, async (plugin) => {
                        const prefix = `${plugin.id}:`;
                        for (const command of listAppCommands(this.app).filter((c) => c.id.startsWith(prefix))) {
                            if (!commands.some((c) => c.id === command.id)) commands.push({ id: command.id, label: command.name });
                        }
                        await this.plugin.saveSettings();
                        this.plugin.refreshToolbars();
                        this.display();
                    }).open(),
                ),
            );

        new Setting(containerEl)
            .setName('Вставка VL (vl-markdown)')
            .setDesc('Добавить в панель команды вставки конструкций VL из плагина vl-markdown.')
            .addButton((button) =>
                button.setButtonText('Добавить').onClick(() => void this.plugin.addVlMarkdownCommands()),
            );

        new Setting(containerEl).setName('Пресеты').setHeading();
        for (const preset of PRESETS) {
            new Setting(containerEl)
                .setName(preset.label)
                .setDesc(`Команды плагина ${preset.plugin} (только доступные)`)
                .addButton((button) =>
                    button.setButtonText('Добавить').onClick(() => void this.addPreset(preset)),
                );
        }
    }

    private async addPreset(preset: CommandPreset): Promise<void> {
        const available = new Set(listAppCommands(this.app).map((command) => command.id));
        const ids = preset.commands
            .map((command) => `${preset.plugin}:${command}`)
            .filter((id) => available.has(id));
        if (ids.length === 0) {
            new Notice(`VL Tools: команды плагина «${preset.plugin}» не найдены.`);
            return;
        }
        const commands = this.plugin.settings.externalCommands;
        for (const id of ids) {
            if (!commands.some((c) => c.id === id)) commands.push({ id, label: appCommandName(this.app, id) });
        }
        await this.plugin.saveSettings();
        this.plugin.refreshToolbars();
        this.display();
    }

    /* ─────────────────────────────── дополнительно ──────────────────────────── */

    private renderAdvanced(containerEl: HTMLElement): void {
        new Setting(containerEl)
            .setName('Команды-алиасы старых плагинов')
            .setDesc('PasteTypo/Text2Table: команды с прежними именами — чтобы заново повесить хоткеи.')
            .addToggle((toggle) =>
                toggle.setValue(this.plugin.settings.legacyAliasCommands).onChange(async (value) => {
                    this.plugin.settings.legacyAliasCommands = value;
                    await this.plugin.saveSettings();
                    this.plugin.refreshCommandRegistration();
                }),
            );

        new Setting(containerEl)
            .setName('Экспорт / импорт настроек')
            .setDesc(`Сниппеты, внешние команды, избранное и порядок групп. Файл в vault: ${EXPORT_PATH}`)
            .addButton((button) => button.setButtonText('Экспорт').onClick(() => void this.plugin.exportConfig()))
            .addButton((button) => button.setButtonText('Импорт').onClick(() => void this.plugin.importConfig()));
    }
}
