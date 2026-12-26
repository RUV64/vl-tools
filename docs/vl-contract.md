# VL-контракт: интеграция плагинов с `vl-tools`

Документ для **родственных `vl-*` плагинов** (`vl-markdown`, `vaultline`,
`rutypograph-ob`, `vl-spell`, `vl-collab`): как отдавать свои команды в
универсальную панель `vl-tools`. Реализация — `src/vl-api.ts`, рекомендации по
конкретным репозиториям — `docs/vlt-recommends.md` в каждом из них.

## Два уровня

**Уровень 0 — откат через реестр команд Obsidian (работает всегда).**
Пользователь вручную добавляет внешние команды в настройках «Внешние команды»
(или пресетами). `vl-tools` берёт имя/доступность из реестра Obsidian. Требование
к плагину — предсказуемый id команды `<plugin>:<command>`.

**Уровень 1 — провайдер обработчиков (рекомендуемый).** Плагин публикует группы и
обработчики; `vl-tools` строит кнопки панели с иконками и группами, без ручной
настройки.

## Runtime-API

`vl-tools` выставляет объект `api` на своём инстансе:

```ts
const vt = (app.plugins as {
    plugins?: Record<string, { api?: {
        readonly version: string;
        registerHandlers(provider: VlHandlersProvider): void;
        unregisterHandlers(pluginId: string): void;
    } }>;
}).plugins?.['vl-tools'];

if (vt?.api) {
    vt.api.registerHandlers({
        pluginId: 'vl-markdown',
        pluginName: 'VL Markdown',
        version: '1.0.0', // версия VL-контракта (не плагина)
        groups: [
            { id: 'vl', title: 'VL Markdown', icon: 'braces' },
        ],
        handlers: [
            {
                id: 'vl-insert',
                title: 'Вставить конструкцию…', // локализовано
                group: 'vl',
                icon: 'plus',
                command: 'vl-markdown:vl-insert', // необязательно
                run: (ctx) => { /* вставка через свой плагин */ },
            },
        ],
    });
}
```

Регистрируйте в `onload()` **и** по `app.workspace.onLayoutReady(...)`, чтобы не
зависеть от порядка загрузки. При выгрузке — `unregisterHandlers('<plugin-id>')`.

## Типы (`src/vl-api.ts`)

```ts
interface VlEditorContext { editor: Editor | null; selection: string; }

interface VlGroupDescriptor { id: string; title?: string; titleKey?: string; icon?: string; order?: number; }

interface VlHandlerDescriptor {
    id: string;              // стабильный id внутри плагина
    title?: string;          // локализованное название (приоритет)
    titleKey?: string;       // i18n-ключ (задел)
    desc?: string; descKey?: string;
    group: string;           // id группы из groups
    icon?: string;           // имя иконки Lucide
    command?: string;        // полный id команды Obsidian (для подсказки)
    available?(ctx: VlEditorContext): boolean;
    run(ctx: VlEditorContext): void | Promise<void>;
}

interface VlHandlersProvider {
    pluginId: string; pluginName: string; version?: string;
    groups?: VlGroupDescriptor[]; handlers: VlHandlerDescriptor[];
}
```

**Название — локализованное (`title`), а не только `titleKey`:** `vl-tools` не
знает чужих i18n-ключей. `titleKey` оставлен заделом под общий слой i18n.

## Версионирование

`version` — версия **контракта** в semver. Текущая — `1.0.0` (`VL_API_VERSION`).
Совместимость — **по мажорной версии**: провайдер с другой мажорной версией
игнорируется.

## Правила для `vl-*` плагинов

1. Префикс id команд — `vl-*` (или id плагина), имена стабильны.
2. Провайдер `{ pluginId, pluginName, version, groups, handlers }` с **локализованными
   `title`**, иконками и `run`.
3. Общий слой i18n/констант — по схеме `rutypograph-ob` (плоские ключи, JSON).
4. Совместимую мажорную версию контракта объявляйте явно.

## Что видит пользователь

Обработчики уровня 1 попадают в панель/плавающий тулбар кнопками в группе
плагина (иконка из провайдера). Если та же команда уже добавлена вручную во
«Внешние команды», дубликат не создаётся. `run` вызывается напрямую (в процессе).
