import { App, Modal, Notice, Setting } from 'obsidian';

import { t } from './i18n';
import { ConversionOptions } from './table';

interface SeparatorChoice {
    id: string;
    /** i18n-ключ подписи. */
    labelKey: string;
}

/** Варианты разделителя значений во входном тексте. */
const SEPARATOR_CHOICES: SeparatorChoice[] = [
    { id: 'paragraph', labelKey: 'table.sep.paragraph' },
    { id: 'comma', labelKey: 'table.sep.comma' },
    { id: 'semicolon', labelKey: 'table.sep.semicolon' },
    { id: 'tab', labelKey: 'table.sep.tab' },
    { id: 'custom', labelKey: 'table.sep.custom' },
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
        this.titleEl.setText(t('table.title'));

        const { contentEl } = this;
        contentEl.addClass('vl-table-modal');

        this.renderColumns(contentEl);
        this.rowsEl = contentEl.createDiv({ cls: 'vl-table-rows' });
        this.renderSeparators(contentEl);

        new Setting(contentEl)
            .setName(t('table.header.name'))
            .setDesc(t('table.header.desc'))
            .addToggle((toggle) =>
                toggle.setValue(this.hasHeader).onChange((value) => {
                    this.hasHeader = value;
                }),
            );

        new Setting(contentEl)
            .addButton((button) => button.setButtonText(t('table.create')).setCta().onClick(() => this.submit()))
            .addButton((button) => button.setButtonText(t('table.cancel')).onClick(() => this.close()));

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
            .setName(t('table.columns.name'))
            .setDesc(t('table.columns.desc'));
        const control = setting.controlEl;

        const input = control.createEl('input', {
            type: 'text',
            cls: 'vl-table-number',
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
            cls: 'vl-table-step',
            attr: { 'aria-label': t('table.stepUp') },
        });
        const stepDown = control.createEl('button', {
            text: '▼',
            cls: 'vl-table-step',
            attr: { 'aria-label': t('table.stepDown') },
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
            .setName(t('table.separator.name'))
            .setDesc(t('table.separator.desc'));
        const group = setting.controlEl.createDiv({ cls: 'vl-table-separators' });

        for (const choice of SEPARATOR_CHOICES) {
            const label = group.createEl('label', { cls: 'vl-table-radio' });
            const radio = label.createEl('input', { type: 'radio', value: choice.id });
            radio.name = 'vl-table-separator';
            radio.checked = this.separatorId === choice.id;
            radio.addEventListener('change', () => {
                if (!radio.checked) return;
                this.separatorId = choice.id;
                this.updateRows();
            });
            this.radios.set(choice.id, radio);
            label.createSpan({ text: t(choice.labelKey) });

            if (choice.id === 'custom') {
                const custom = label.createEl('input', {
                    type: 'text',
                    cls: 'vl-table-custom',
                    placeholder: t('table.customPlaceholder'),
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
        this.rowsEl.setText(t('table.rows', { count: rows }));
    }

    private submit(): void {
        if (!Number.isFinite(this.columns) || this.columns < 1) {
            new Notice(t('table.columnsError'));
            return;
        }
        this.onSubmit({ columns: this.columns, hasHeader: this.hasHeader, separator: this.separator });
        this.close();
    }

    onClose(): void {
        this.contentEl.empty();
    }
}
