# VL-контракт: интеграция плагинов с `vl-tools`

Документ для **родственных `vl-*` плагинов** (`vl-markdown`, `vaultline`,
`rutypograph-ob`, `vl-spell`, `vl-collab`): как отдавать свои команды в
универсальную панель `vl-tools`. См. реализацию — `src/vl-api.ts`,
план — `vl-tools-new-plan.md` §9.

## Два уровня

**Уровень 0 — откат через реестр команд Obsidian (работает всегда).**
Пользователь вручную добавляет внешние команды в настройках «Внешние команды»
(или пресетами). `vl-tools` берёт имя/доступность из реестра Obsidian. Требование
к плагину — предсказуемый id команды `<plugin>:<command>`.

**Уровень 1 — декларативный дескриптор (рекомендуемый).** Плагин публикует
группы и обработчики; `vl-tools` строит кнопки панели сразу с иконками и
группами, без ручной настройки.

## Runtime-API

`vl-tools` выставляет объект `vlApi` на своём инстансе:

```ts
const vt = (app.plugins as { plugins?: Record<string, unknown> }).plugins?.['vl-tools'] as
    | { vlApi?: {
          readonly version: string;
          registerHandlers(pluginId: string, descriptor: VlApiDescriptor): void;
          unregisterHandlers(pluginId: string): void;
      } }
    | undefined;
```

Регистрируйте в `onload()` **и** по `app.workspace.onLayoutReady(...)`, чтобы не
зависеть от порядка загрузки плагинов. При выгрузке своего плагина вызывайте
`unregisterHandlers('<plugin-id>')`.

## Дескриптор

```ts
vt?.vlApi?.registerHandlers('vl-markdown', {
    version: '1.0.0', // версия VL-контракта (не плагина)
    groups: [
        { id: 'vl', title: 'VL Markdown', icon: 'braces' },
    ],
    handlers: [
        { command: 'vl-markdown:vl-insert', title: 'Вставить конструкцию…', group: 'vl', icon: 'plus' },
        { command: 'vl-markdown:vl-insert-grid', title: 'Сетка', group: 'vl', icon: 'columns' },
    ],
});
```

Типы (см. `src/vl-api.ts`):

```ts
interface VlApiGroup { id: string; title: string; icon?: string; }
interface VlApiHandler {
    command: string;   // полный id команды Obsidian `<plugin>:<command>`
    title: string;     // локализованное название кнопки
    group?: string;    // id группы из groups; иначе — группа по id плагина
    icon?: string;     // имя иконки Lucide
    hint?: string;     // подсказка (по умолчанию — id команды)
}
interface VlApiDescriptor { version: string; groups?: VlApiGroup[]; handlers: VlApiHandler[]; }
```

`title` — уже локализованная строка (плагин знает свой язык). Для единообразия
имена/иконки берите из своей схемы i18n/констант (`rutyp`-схема, §11–§12 плана).

## Версионирование

`version` — версия **контракта** в semver. Текущая — `1.0.0`
(`VL_API_VERSION`). Совместимость проверяется **по мажорной версии**: дескриптор
с другой мажорной версией игнорируется (в консоль — предупреждение).

## Правила для `vl-*` плагинов

1. Префикс id команд — `vl-*` (или id плагина), имена предсказуемы и стабильны.
2. Дескриптор `{ groups, handlers }` с иконками и (опционально) подсказками.
3. Общий слой i18n/констант — по схеме `rutypograph-ob` (плоские ключи, JSON).
4. Совместимую мажорную версию контракта объявляйте явно.

## Что видит пользователь

Обработчики уровня 1 попадают в панель/плавающий тулбар как кнопки в группе
плагина (иконка из дескриптора). При совпадении с уже добавленной вручную
внешней командой дубликат не создаётся. Выполнение — через
`app.commands.executeCommandById`.
