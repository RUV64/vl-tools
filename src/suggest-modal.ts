import { App, SuggestModal } from 'obsidian';

import { t } from './i18n';
import type { Suggestion } from './recognize';

/** Модал выбора действия из предложенных для выделения. */
export class ActionSuggestModal extends SuggestModal<Suggestion> {
    constructor(
        app: App,
        private readonly items: Suggestion[],
        private readonly onPick: (suggestion: Suggestion) => void,
    ) {
        super(app);
        this.setPlaceholder(t('suggest.placeholder'));
    }

    getSuggestions(query: string): Suggestion[] {
        const q = query.trim().toLowerCase();
        if (!q) return this.items;
        return this.items.filter((item) => `${item.label} ${item.hint ?? ''}`.toLowerCase().includes(q));
    }

    renderSuggestion(item: Suggestion, el: HTMLElement): void {
        el.createDiv({ cls: 'vl-tools-item', text: item.label });
        if (item.hint) el.createDiv({ cls: 'vl-tools-item-hint', text: item.hint });
    }

    onChooseSuggestion(item: Suggestion): void {
        this.onPick(item);
    }
}
