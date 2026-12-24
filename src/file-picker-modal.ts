import { App, SuggestModal } from 'obsidian';

/**
 * Модал выбора файла vault из списка — вместо ручного ввода пути.
 * Список формируется вызывающим (например, все `.json` vault).
 */
export class FilePickerModal extends SuggestModal<string> {
    constructor(
        app: App,
        private readonly files: string[],
        private readonly onPick: (path: string) => void,
        placeholder = 'Файл vault…',
    ) {
        super(app);
        this.setPlaceholder(placeholder);
    }

    getSuggestions(query: string): string[] {
        const q = query.trim().toLowerCase();
        const matched = q ? this.files.filter((path) => path.toLowerCase().includes(q)) : this.files;
        return matched.slice(0, 200);
    }

    renderSuggestion(path: string, el: HTMLElement): void {
        el.setText(path);
    }

    onChooseSuggestion(path: string): void {
        this.onPick(path);
    }
}
