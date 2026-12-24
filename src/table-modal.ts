import { App, Modal, Notice, Setting } from 'obsidian';

import { ConversionOptions } from './table';

interface SeparatorChoice {
    id: string;
    label: string;
}

/** Варианты разделителя значений во входном тексте. */
const SEPARATOR_CHOICES: SeparatorChoice[] = [
    { id: 'paragraph', label: 'Знак абзаца' },
    { id: 'comma', label: 'Запятая' },
    { id: 'semicolon', label: 'Точка с запятой' },
    { id: 'tab', label: 'Знак табуляции' },
    { id: 'custom', label: 'Другой' },
];

/**
 * Диалог с параметрами будущей таблицы: число столбцов, ожидаемое число
 * строк, разделитель значений во входном тексте и наличие заголовков.
 */
export class TableOptionsModal extends Modal {
    private columns: number;
    private hasHeader: boolean;
    private separatorId = 'paragraph';
    private customSeparator = '';

    private rowsEl!: HTMLElement;
    private readonly radios = new Map<string, HTMLInputElement>();

    constructor(
        app: App,
        private readonly countCells: (separator: string) => number,
        private readonly onSubmit: (options: ConversionOptions) => void,
        defaults: Partial<ConversionOptions> = {},
    ) {
        super(app);
        this.columns = Math.max(1, defaults.columns ?? 2);
        this.hasHeader = defaults.hasHeader ?? false;
    }

    onOpen(): void {
        this.titleEl.setText('Создать таблицу из выделения');

        const { contentEl } = this;
        contentEl.addClass('text2table-modal');

        this.renderColumns(contentEl);
        this.rowsEl = contentEl.createDiv({ cls: 'text2table-rows' });
        this.renderSeparators(contentEl);

        new Setting(contentEl)
            .setName('Заголовки')
            .setDesc('Считать первую строку заголовком таблицы')
            .addToggle((toggle) =>
                toggle.setValue(this.hasHeader).onChange((value) => {
                    this.hasHeader = value;
                }),
            );

        new Setting(contentEl)
            .addButton((button) => button.setButtonText('Создать').setCta().onClick(() => this.submit()))
            .addButton((button) => button.setButtonText('Отмена').onClick(() => this.close()));

        this.updateRows();
    }

    /** Текущий разделитель с учётом варианта «Другой». */
    private get separator(): string {
        switch (this.separatorId) {
            case 'comma':
                return ',';
            case 'semicolon':
                return ';';
            case 'tab':
                return '\t';
            case 'custom':
                return this.customSeparator;
            default:
                return '\n';
        }
    }

    private renderColumns(contentEl: HTMLElement): void {
        const setting = new Setting(contentEl)
            .setName('Число столбцов')
            .setDesc('Выберите стрелочками вверх-вниз');
        const control = setting.controlEl;

        const input = control.createEl('input', {
            type: 'text',
            cls: 'text2table-number',
            attr: { inputmode: 'numeric' },
        });
        input.value = String(this.columns);

        const apply = (value: number): void => {
            this.columns = Math.max(1, value);
            input.value = String(this.columns);
            this.updateRows();
        };

        input.addEventListener('input', () => {
            const parsed = Number.parseInt(input.value, 10);
            if (Number.isFinite(parsed) && parsed >= 1) {
                this.columns = parsed;
                this.updateRows();
            }
        });
        input.addEventListener('blur', () => apply(this.columns));
        input.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowUp') {
                event.preventDefault();
                apply(this.columns + 1);
            } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                apply(this.columns - 1);
            } else if (event.key === 'Enter') {
                event.preventDefault();
                this.submit();
            }
        });

        const stepUp = control.createEl('button', {
            text: '▲',
            cls: 'text2table-step',
            attr: { 'aria-label': 'Увеличить' },
        });
        const stepDown = control.createEl('button', {
            text: '▼',
            cls: 'text2table-step',
            attr: { 'aria-label': 'Уменьшить' },
        });
        stepUp.addEventListener('click', (event) => {
            event.preventDefault();
            apply(this.columns + 1);
        });
        stepDown.addEventListener('click', (event) => {
            event.preventDefault();
            apply(this.columns - 1);
        });

        window.setTimeout(() => input.focus(), 0);
    }

    private renderSeparators(contentEl: HTMLElement): void {
        const setting = new Setting(contentEl)
            .setName('Разделитель')
            .setDesc('Чем разделены значения в выделенном тексте');
        const group = setting.controlEl.createDiv({ cls: 'text2table-separators' });

        for (const choice of SEPARATOR_CHOICES) {
            const label = group.createEl('label', { cls: 'text2table-radio' });
            const radio = label.createEl('input', { type: 'radio', value: choice.id });
            radio.name = 'text2table-separator';
            radio.checked = this.separatorId === choice.id;
            radio.addEventListener('change', () => {
                if (!radio.checked) return;
                this.separatorId = choice.id;
                this.updateRows();
            });
            this.radios.set(choice.id, radio);
            label.createSpan({ text: choice.label });

            if (choice.id === 'custom') {
                const custom = label.createEl('input', {
                    type: 'text',
                    cls: 'text2table-custom',
                    placeholder: 'свой символ',
                });
                custom.value = this.customSeparator;
                custom.addEventListener('input', () => {
                    this.customSeparator = custom.value;
                    this.selectCustom();
                    this.updateRows();
                });
                custom.addEventListener('focus', () => {
                    this.selectCustom();
                    this.updateRows();
                });
            }
        }
    }

    /** Делает выбранным вариант «Другой». */
    private selectCustom(): void {
        this.separatorId = 'custom';
        const radio = this.radios.get('custom');
        if (radio) radio.checked = true;
    }

    private updateRows(): void {
        const cells = this.countCells(this.separator);
        const rows = cells === 0 ? 0 : Math.ceil(cells / this.columns);
        this.rowsEl.setText(`Число строк: ${rows}`);
    }

    private submit(): void {
        if (!Number.isFinite(this.columns) || this.columns < 1) {
            new Notice('Число столбцов должно быть не меньше 1.');
            return;
        }
        this.onSubmit({ columns: this.columns, hasHeader: this.hasHeader, separator: this.separator });
        this.close();
    }

    onClose(): void {
        this.contentEl.empty();
    }
}
