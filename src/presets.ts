/**
 * Пресеты внешних команд для известных плагинов: наборы команд, которые можно
 * добавить в панель одной кнопкой. Добавляются только те команды, что реально
 * доступны (плагин установлен и включён).
 *
 * Данные — в `constants/presets.json`.
 */
import presetsData from './constants/presets.json';

/** Набор команд известного плагина. */
export interface CommandPreset {
    id: string;
    /** Название для интерфейса. */
    label: string;
    /** id плагина Obsidian (префикс команд). */
    plugin: string;
    /** id команд без префикса плагина. */
    commands: string[];
}

/** Готовые пресеты. */
export const PRESETS: CommandPreset[] = presetsData;
