import type { App, Editor, TFile } from 'obsidian';

/**
 * Контекст выполнения обработчика: активный редактор (если есть), выделение и
 * файл. Интегратор строит его перед вызовом `run`/`available`/`isActive`.
 */
export interface EditorContext {
    app: App;
    /** Активный редактор (может отсутствовать у «прикладных» команд). */
    editor: Editor | null;
    /** Текущее выделение (для редакторных команд — непустое). */
    selection: string;
    /** Активный файл vault, если есть. */
    file: TFile | null;
}

/** Строит контекст обработчика из приложения и (опционально) редактора. */
export function createContext(app: App, editor: Editor | null): EditorContext {
    return {
        app,
        editor,
        selection: editor?.getSelection() ?? '',
        file: app.workspace.getActiveFile(),
    };
}
