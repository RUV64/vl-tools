import { App, Notice, PluginSettingTab, Setting } from 'obsidian';

import { appCommandName, CommandPickerModal, listAppCommands, PluginPickerModal } from './command-picker-modal';
import { CustomSymbol } from './catalog';
import { DEFAULT_CONFIG_PATH } from './config';
import { EXTERNAL_CATEGORY, ExternalCommand } from './external';
import { FilePickerModal } from './file-picker-modal';
import { ICON_CHOICES } from './icons';
import type VlToolsPlugin from './main';
import { PRESETS, type CommandPreset } from './presets';
import { EXPORT_PATH } from './portable';
import { Snippet } from './snippets';

/** Как выставлять каталог в списке команд Obsidian. */
export type CommandMode = 'off' | 'grouped' | 'all';

/** Настройки VL Tools. */
export interface VlToolsSettings {
    /** Имя автора примечаний — подставляется в новые (локально для этой машины). */
    author: string;
    /** Путь к vault-глобальному конфигу (относительно корня vault). */
    configPath: string;
    /** Пользовательские сниппеты (локально для этой машины). */
    snippets: Snippet[];
    /** Команды вставки: выкл. / по группам (выбор) / каждый элемент отдельно. */
    commandMode: CommandMode;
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
    /** Избранные действия панели (id, напр. `insert:bold`). */
    favorites: string[];
    /** Показывать в панели только избранное. */
    toolbarOnlyFavorites: boolean;
    /** Формат вставки спецсимволов. */
    symbolFormat: 'unicode' | 'html';
    /** Включённые категории каталога (пусто — все). */
    enabledCategories: string[];
    /** Свои символы (расширение каталога). */
    customSymbols: CustomSymbol[];
}

export const DEFAULT_SETTINGS: VlToolsSettings = {
    author: '',
    configPath: DEFAULT_CONFIG_PATH,
    snippets: [],
    commandMode: 'grouped',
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
    enabledCategories: [],
    customSymbols: [],
};

/** Значение «Другой…» в выпадающих списках авторов (ручной ввод). */
const OTHER = '__other__';

/**
 * Настройки VL Tools: разделы по функционалу, разворачиваются по нажатию.
 * Значения по возможности выбираются из списков/переключателей; ручной ввод —
 * только как крайний случай (своё имя автора, тело сниппета, путь к файлу).
 */
export class VlToolsSettingTab extends PluginSettingTab {
    private readonly openSections = new Set<string>(['Примечания']);

    constructor(app: App, private readonly plugin: VlToolsPlugin) {
        super(app, plugin);
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        this.renderNotes(this.section(containerEl, 'Примечания', true));
        this.renderPanel(this.section(containerEl, 'Панель и команды'));
        this.renderCatalog(this.section(containerEl, 'Каталог'));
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

    /** Авторы, известные на этой машине: из vault-конфига и текущего имени. */
    private knownAuthors(): string[] {
        const names = new Set<string>(Object.keys(this.plugin.getAuthorColors()));
        if (this.plugin.settings.author) names.add(this.plugin.settings.author);
        return [...names].sort((a, b) => a.localeCompare(b));
    }

    /** Строка выбора автора: список известных + «Другой…» (ручной ввод). */
    private authorPicker(
        containerEl: HTMLElement,
        name: string,
        desc: string,
        value: string,
        onPick: (author: string) => void,
        allowEmpty = false,
    ): void {
        const authors = this.knownAuthors();
        const known = value !== '' && authors.includes(value);
        const manualBox = containerEl.createDiv({ cls: 'vl-tools-hidden' });

        new Setting(containerEl)
            .setName(name)
            .setDesc(desc)
            .addDropdown((dropdown) => {
                if (allowEmpty) dropdown.addOption('', '— не задан —');
                for (const author of authors) dropdown.addOption(author, author);
                dropdown.addOption(OTHER, 'Другой…');
                dropdown.setValue(known ? value : value === '' && allowEmpty ? '' : OTHER);
                dropdown.onChange((choice) => {
                    const isOther = choice === OTHER;
                    manualBox.toggleClass('vl-tools-hidden', !isOther);
                    if (!isOther) onPick(choice);
                });
            });

        new Setting(manualBox)
            .setName('Своё имя')
            .setDesc('Ввод вручную — крайний случай.')
            .addText((text) => text.setValue(known ? '' : value).onChange((v) => onPick(v.trim())));

        manualBox.toggleClass('vl-tools-hidden', known || (value === '' && allowEmpty));
    }

    /* ─────────────────────────────── примечания ─────────────────────────────── */

    private renderNotes(containerEl: HTMLElement): void {
        this.authorPicker(
            containerEl,
            'Имя автора примечаний',
            'Подставляется в новые примечания. Локально для этой машины.',
            this.plugin.settings.author,
            async (author) => {
                this.plugin.settings.author = author;
                await this.plugin.saveSettings();
            },
            true,
        );

        new Setting(containerEl).setName('Цвета примечаний по авторам').setHeading();
        containerEl.createEl('p', {
            cls: 'setting-item-description',
            text: 'Пусто — цвет выводится из имени автоматически (одинаково на всех машинах).',
        });

        const overrides = this.plugin.getAuthorColors();
        for (const name of Object.keys(overrides).sort()) {
            new Setting(containerEl)
                .setName(name)
                .addColorPicker((picker) =>
                    picker.setValue(overrides[name]).onChange(async (value) => {
                        await this.plugin.setAuthorColor(name, value);
                    }),
                )
                .addExtraButton((button) =>
                    button
                        .setIcon('trash')
                        .setTooltip('Убрать переопределение')
                        .onClick(async () => {
                            await this.plugin.setAuthorColor(name, null);
                            this.display();
                        }),
                );
        }

        const available = this.knownAuthors().filter((author) => !(author in overrides));
        let chosen = available[0] ?? '';
        let color = '#e93147';
        this.authorPicker(
            containerEl,
            'Задать цвет автора',
            'Записать в общий файл — подхватят все авторы.',
            chosen,
            (author) => {
                chosen = author;
            },
        );
        new Setting(containerEl)
            .addColorPicker((picker) => picker.setValue(color).onChange((value) => (color = value)))
            .addButton((button) =>
                button.setButtonText('Сохранить').setCta().onClick(async () => {
                    if (!chosen) return;
                    await this.plugin.setAuthorColor(chosen, color);
                    this.display();
                }),
            );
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
            .setName('Команды вставки')
            .setDesc('Как выставлять каталог в списке команд: по группам (по команде на категорию, дальше — выбор) или каждый элемент отдельно (много команд).')
            .addDropdown((dropdown) =>
                dropdown
                    .addOption('off', 'Только палитра')
                    .addOption('grouped', 'По группам (рекомендуется)')
                    .addOption('all', 'Каждый элемент')
                    .setValue(this.plugin.settings.commandMode)
                    .onChange(async (value) => {
                        this.plugin.settings.commandMode = value as CommandMode;
                        await this.plugin.saveSettings();
                        this.plugin.refreshCommandRegistration();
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

        new Setting(containerEl).setName('Категории каталога').setHeading();
        containerEl.createEl('p', {
            cls: 'setting-item-description',
            text: 'Пусто — показывать все.',
        });
        const allCategories = this.plugin.getCatalogCategories();
        for (const category of allCategories) {
            const enabled = this.plugin.settings.enabledCategories;
            new Setting(containerEl).setName(category).addToggle((toggle) =>
                toggle.setValue(enabled.length === 0 || enabled.includes(category)).onChange(async (value) => {
                    const current = new Set(this.plugin.settings.enabledCategories);
                    if (current.size === 0) for (const name of allCategories) current.add(name);
                    if (value) current.add(category);
                    else current.delete(category);
                    this.plugin.settings.enabledCategories = [...current];
                    await this.plugin.saveSettings();
                    this.plugin.refreshToolbars();
                }),
            );
        }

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
            .setName('Файл общих настроек (vault)')
            .setDesc(`Синхронизируется через git. Сейчас: ${this.plugin.settings.configPath}`)
            .addButton((button) =>
                button.setButtonText('Выбрать файл…').onClick(() =>
                    new FilePickerModal(this.app, this.vaultFiles(), (path) => void this.setConfigPath(path)).open(),
                ),
            )
            .addExtraButton((button) =>
                button
                    .setIcon('rotate-ccw')
                    .setTooltip('По умолчанию')
                    .onClick(() => void this.setConfigPath(DEFAULT_CONFIG_PATH)),
            );

        new Setting(containerEl)
            .setName('Файл (вручную)')
            .setDesc('Ввод пути вручную — крайний случай.')
            .addText((text) => {
                text.setValue(this.plugin.settings.configPath);
                text.inputEl.addEventListener('blur', () => {
                    void this.setConfigPath(text.getValue().trim() || DEFAULT_CONFIG_PATH);
                });
            });

        new Setting(containerEl)
            .setName('Экспорт / импорт настроек')
            .setDesc(`Сниппеты, внешние команды, избранное и порядок групп. Файл в vault: ${EXPORT_PATH}`)
            .addButton((button) => button.setButtonText('Экспорт').onClick(() => void this.plugin.exportConfig()))
            .addButton((button) => button.setButtonText('Импорт').onClick(() => void this.plugin.importConfig()));
    }

    /** Файлы vault для выбора общего конфига (сначала JSON). */
    private vaultFiles(): string[] {
        return this.app.vault
            .getFiles()
            .map((file) => file.path)
            .sort((a, b) => {
                const aj = a.toLowerCase().endsWith('.json') ? 0 : 1;
                const bj = b.toLowerCase().endsWith('.json') ? 0 : 1;
                return aj - bj || a.localeCompare(b);
            });
    }

    private async setConfigPath(path: string): Promise<void> {
        this.plugin.settings.configPath = path;
        await this.plugin.saveSettings();
        await this.plugin.reloadConfig();
        this.display();
    }
}
