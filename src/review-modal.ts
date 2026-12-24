import { App, Modal, Setting } from 'obsidian';

import { ReviewDraft } from './review';

export const REVIEW_ADD_TITLE = 'VL Tools: добавить примечание';
export const REVIEW_EDIT_TITLE = 'VL Tools: изменить примечание';

/** Диалог редакционного примечания: автор, текст, показ на полях. */
export class ReviewModal extends Modal {
    private draft: ReviewDraft;

    constructor(
        app: App,
        private readonly heading: string,
        initial: ReviewDraft,
        private readonly onSubmit: (draft: ReviewDraft) => void,
    ) {
        super(app);
        this.draft = { ...initial };
    }

    onOpen(): void {
        this.titleEl.setText(this.heading);
        this.contentEl.addClass('vl-tools-modal');

        new Setting(this.contentEl)
            .setName('Автор')
            .addText((text) =>
                text.setValue(this.draft.author).onChange((value) => {
                    this.draft.author = value.trim();
                }),
            );

        new Setting(this.contentEl)
            .setName('Кому (необязательно)')
            .setDesc('Адресат примечания — для коллективной работы')
            .addText((text) =>
                text.setPlaceholder('Имя автора').setValue(this.draft.to ?? '').onChange((value) => {
                    this.draft.to = value.trim() || undefined;
                }),
            );

        new Setting(this.contentEl)
            .setName('Примечание')
            .addTextArea((area) => {
                area.setValue(this.draft.note).onChange((value) => {
                    this.draft.note = value;
                });
                area.inputEl.rows = 3;
                window.setTimeout(() => area.inputEl.focus(), 0);
            });

        new Setting(this.contentEl)
            .setName('Показывать на полях')
            .setDesc('В Preview/печати — вынести примечание к краю (best-effort)')
            .addToggle((toggle) =>
                toggle.setValue(this.draft.mode === 'margin').onChange((value) => {
                    this.draft.mode = value ? 'margin' : 'inline';
                }),
            );

        new Setting(this.contentEl)
            .addButton((button) => button.setButtonText('Сохранить').setCta().onClick(() => this.submit()))
            .addButton((button) => button.setButtonText('Отмена').onClick(() => this.close()));
    }

    private submit(): void {
        if (!this.draft.note.trim()) {
            this.close();
            return;
        }
        this.onSubmit(this.draft);
        this.close();
    }

    onClose(): void {
        this.contentEl.empty();
    }
}
