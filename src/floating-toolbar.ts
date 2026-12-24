import { App, setIcon } from 'obsidian';

import { filterByCategory } from './catalog';
import type VlToolsPlugin from './main';
import { createActionButton } from './toolbar-action';

/**
 * Плавающий тулбар — поверх редактора, перетаскивается за заголовок, положение
 * запоминается. Те же действия, что и в панели (каталог, сниппеты, внешние
 * команды), с поиском, фильтром категорий и подсветкой активного форматирования.
 * Опционально «следует за курсором» (`floatingFollowCursor`).
 */
export class FloatingToolbar {
    private el: HTMLElement | null = null;
    private query = '';
    private category = '';
    private renderList: (() => void) | null = null;

    constructor(private readonly app: App, private readonly plugin: VlToolsPlugin) {}

    isOpen(): boolean {
        return this.el !== null;
    }

    /** Открывает/закрывает плавающий тулбар. */
    toggle(): void {
        if (this.el) this.close();
        else this.open();
    }

    open(): void {
        if (this.el) return;
        const el = document.body.createDiv({ cls: 'vl-tools-floating' });
        this.el = el;

        const header = el.createDiv({ cls: 'vl-tools-floating-header' });
        const grip = header.createSpan({ cls: 'vl-tools-floating-grip' });
        setIcon(grip, 'grip-horizontal');
        header.createSpan({ cls: 'vl-tools-floating-title', text: 'VL Tools' });
        const close = header.createEl('button', { cls: 'vl-tools-floating-close' });
        setIcon(close, 'x');
        close.setAttribute('aria-label', 'Закрыть');
        close.addEventListener('click', () => this.close());

        const body = el.createDiv({ cls: 'vl-tools-floating-body' });
        const search = body.createEl('input', {
            type: 'search',
            cls: 'vl-tools-toolbar-search',
            placeholder: 'Поиск…',
        });
        search.value = this.query;
        search.addEventListener('input', () => {
            this.query = search.value;
            this.renderList?.();
        });

        const select = body.createEl('select', { cls: 'vl-tools-toolbar-filter' });
        select.createEl('option', { value: '', text: 'Все категории' });
        for (const category of this.plugin.getToolbarCategories()) {
            select.createEl('option', { value: category, text: category });
        }
        select.value = this.category;
        select.addEventListener('change', () => {
            this.category = select.value;
            this.renderList?.();
        });

        const list = body.createDiv({ cls: 'vl-tools-floating-list' });

        this.renderList = () => {
            const q = this.query.trim().toLowerCase();
            let actions = filterByCategory(this.plugin.getToolbarActions(), this.category);
            if (q) {
                actions = actions.filter((a) => `${a.label} ${a.category} ${a.hint ?? ''}`.toLowerCase().includes(q));
            }
            list.empty();
            const active = new Set(this.plugin.getActiveWrapIds());
            let category = '';
            let group: HTMLElement | null = null;
            for (const action of actions) {
                if (action.category !== category) {
                    category = action.category;
                    group = list.createDiv({ cls: 'vl-tools-toolbar-group' });
                    group.createDiv({ cls: 'vl-tools-toolbar-group-title', text: category });
                }
                createActionButton(group as HTMLElement, action, active.has(action.id));
            }
        };
        this.renderList();

        this.makeDraggable(el, header);
        this.restorePosition(el);
        if (this.plugin.settings.floatingFollowCursor) this.positionAtSelection();
    }

    close(): void {
        this.el?.remove();
        this.el = null;
        this.renderList = null;
    }

    /** Перерисовка при изменении набора действий (сниппеты/команды/недавние). */
    refresh(): void {
        this.renderList?.();
    }

    /** Ставит тулбар рядом с текущим выделением/курсором (best-effort). */
    positionAtSelection(): void {
        if (!this.el) return;
        const selection = window.getSelection();
        const rect = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).getBoundingClientRect() : null;
        if (!rect || (rect.width === 0 && rect.height === 0)) return;
        this.el.style.left = `${Math.max(0, Math.min(window.innerWidth - 100, rect.left))}px`;
        this.el.style.top = `${Math.max(0, rect.bottom + 8)}px`;
    }

    private makeDraggable(el: HTMLElement, handle: HTMLElement): void {
        handle.addEventListener('pointerdown', (event: PointerEvent) => {
            if ((event.target as HTMLElement).closest('button')) return;
            const rect = el.getBoundingClientRect();
            const dx = event.clientX - rect.left;
            const dy = event.clientY - rect.top;

            const onMove = (move: PointerEvent): void => {
                el.style.left = `${Math.max(0, move.clientX - dx)}px`;
                el.style.top = `${Math.max(0, move.clientY - dy)}px`;
            };
            const onUp = (): void => {
                document.removeEventListener('pointermove', onMove);
                document.removeEventListener('pointerup', onUp);
                void this.plugin.setFloatingPosition({ x: el.offsetLeft, y: el.offsetTop });
            };
            document.addEventListener('pointermove', onMove);
            document.addEventListener('pointerup', onUp);
        });
    }

    private restorePosition(el: HTMLElement): void {
        const position = this.plugin.settings.floatingPosition;
        if (!position) return;
        el.style.left = `${position.x}px`;
        el.style.top = `${position.y}px`;
    }
}
