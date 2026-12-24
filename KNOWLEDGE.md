# База знаний: плагин Obsidian «VL Tools» (`vl-tools`)

> Документ для преемственности между сессиями. Держать в актуальном состоянии при
> изменениях плагина.
> План и уровни (базовый/расширенный/полный), этапы T1–T7: `docs/vl-tools-plan.md`.
> Канон диалекта: `../../vlm/docs/vl-markdown-pure.md`, `…-extras.md`.
> Родственные: рендерер `vl-markdown` (`~/Документы/vlm`), коллективный плагин
> `vl-collab` (`../obsidian-vl-collab`).

## 1. Что это

Единый плагин для **вставки, преобразования и копирования** символов и конструкций
**VL Markdown** (ядро + extras). Заменяет и **поглощает** два прежних плагина:

- **PasteTypo** → раздел «Спецсимволы» (`symbols.ts`);
- **Text2Table** → «Таблица из выделения» / «Таблица → текст» (`table.ts`).

Оба архивированы: `../archive/obsidian-pastetypo`, `../archive/obsidian-text2table`.

- **Каталог:** `obsidian-plugins/obsidian-vl-tools`
- **id / имя:** `vl-tools` / «VL Tools»
- **Сборка:** `release/vl-tools/` (артефакты — gitignore, см. §6)
- **Текущая версия:** `manifest.json` (0.1.0)
- **minAppVersion:** 1.1.0

## 2. Команды

```bash
cd obsidian-plugins/obsidian-vl-tools
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm test            # node --test — 93 теста (чистое ядро)
pnpm run build       # esbuild → release/vl-tools/
pnpm run dev         # esbuild watch
pnpm run deploy      # скопировать release/ в vault (по умолчанию ~/Документы/vline)
```

`pnpm-workspace.yaml` (`allowBuilds: esbuild: true`) обязателен — иначе `pnpm install`
блокирует esbuild.

## 3. Архитектура

Единый каркас — **данные, а не код**: каталог вставок декларативен, палитра и
команды строятся из него. Всё ядро — чистые функции (`string → string`), тесты без
Obsidian.

Чистое ядро (`tests/*.test.ts`, 11 файлов):

| Модуль | Что |
|---|---|
| `symbols.ts` | каталог спецсимволов (Unicode/HTML), `insertText`, `<nobr>`, `cleanupSpecialSymbols` (перенос PasteTypo) |
| `table.ts` | `parseCells`, `buildTable`, `parseTable`, `tableToLines` (перенос Text2Table) |
| `transform.ts` | `csvToTable`, `linesToTable`, `escapeMarkdown`/`unescapeMarkdown`, `stripVlMarkup` |
| `clipboard.ts` | формы копирования: `toPlainText`, `escapeHtml`, `toInlineCode`, `formatCopy` |
| `recognize.ts` | `detectDelimiter`, `suggestions` — умные действия по выделению |
| `normalize.ts` | типографика: `smartQuotes`, `smartDashes`, `normalizeSpaces`, `typographer` |
| `snippets.ts` | `Snippet`, `parseSnippets`, `snippetToInsertable` |
| `catalog.ts` | каталог вставок: `CONSTRUCTS`, `Insertable`, `allInsertables`, `filterInsertables`, `applyInsertable` |
| `colors.ts` | цвет по автору: `colorForAuthor`, `assignAuthorColor`, `AUTHOR_PALETTE` |
| `config.ts` | `parseConfig`/`serializeConfig` vault-конфига `_vl-tools.json` |
| `review.ts` | редакционные примечания: `wrapReview`, `parseReviews`, `unwrapReviews` |
| `block-edit.ts` | блочные записи: `splitBlocks`, `planBlockEdits`, `applyBlockEdits` (минимальный дифф) |
| `external.ts` | внешние команды: `ExternalCommand`, `parseExternalCommands`, `EXTERNAL_CATEGORY` |
| `presets.ts` | пресеты команд известных плагинов (`PRESETS`) |
| `icons.ts` | иконки Lucide: `iconFor`, `CATEGORY_ICONS`, `ITEM_ICONS`, `RECENT_CATEGORY` |
| `util.ts` | `parseStringList` |

С Obsidian API: `modal.ts` (палитра), `suggest-modal.ts` (умные действия),
`command-picker-modal.ts` (выбор команд Obsidian), `file-picker-modal.ts` (выбор
файла vault), `toolbar-action.ts` (кнопка действия), `toolbar-view.ts` (панель),
`floating-toolbar.ts` (плавающий тулбар), `review-modal.ts`, `table-modal.ts`,
`settings.ts`, `main.ts`.

### 3.1. Плейсхолдеры

- `${cursor}` — позиция курсора после вставки;
- `${sel}` — выделенный текст (в `wrap`-обёртках и в шаблонах —
  подставляется в `applyInsertable`).

## 4. Что реализовано

Команды (id → название):

| id | Название |
|---|---|
| `insert` | Вставить символ или конструкцию (палитра) |
| `smart-action` | Умное действие по выделению |
| `no-break-selection` | Запрет переноса для выделенного |
| `cleanup-special-symbols` | Очистка спецсимволов в выбранном |
| `create-table-from-selection` | Таблица из выделения |
| `create-text-from-table` | Таблица → текст |
| `add-review` / `remove-review` / `edit-review` | Редакционное примечание: добавить / убрать / изменить |
| `csv-to-table` | CSV → таблица |
| `escape-markdown` / `unescape-markdown` | Экранировать / снять экранирование Markdown |
| `strip-vl-markup` | Снять VL-разметку |
| `typographer` | Типографская чистка |
| `copy-markdown` / `copy-plain` / `copy-html` / `copy-inline-code` | Копировать как Markdown / обычный текст / HTML / инлайн-код |
| `typographer-note` | Типографская чистка заметки (блочно) |
| `open-toolbar` | Открыть панель вставки |
| `insert-snippet-<id>` | Вставить сниппет (по одному на сниппет) |
| `insert-cat-<slug>` | Вставить: `<Категория>`… — палитра по категории (режим `grouped`, см. §4.2) |
| `insert-<slug>` | Вставить элемент каталога (режим `all`, см. §4.2) |

Плюс пункты контекстного меню редактора (примечания).

**Палитра (одна на всё)** — поиск + группировка по категориям: Спецсимволы,
Инлайн, Блоки, Контейнеры, Директивы, Роли, Метки, Подстановки, Frontmatter,
Сниппеты. Клик — вставка в курсор/вокруг выделения.

**Умные действия** (`recognize.ts`): URL → ссылка, путь картинки → `{figure}`,
CSV/TSV → таблица, заголовок → метка `{#sec:…}`, список → таблица, bib-ключ →
`{cite}`.

**Сниппеты** (`snippets.ts`): пользовательские шаблоны с `${cursor}`/`${sel}`,
менеджер — в настройках (локально, `data.json`), доступны в палитре и командами.

### 4.1. Панель (тулбар) и плавающий тулбар

`src/toolbar-view.ts` — `VlToolsToolbarView` (`ItemView`, тип `vl-tools-toolbar`):
кнопки каталога + сниппетов + внешних команд, сгруппированные по категориям, с
поиском. Действия — общий тип `ToolbarAction` (`src/toolbar-action.ts`) и общая
кнопка `createActionButton` (иконка Lucide + подпись). Открытие — команда
`open-toolbar` и иконка в ленте (`activateToolbar`: правая боковая панель).

`src/floating-toolbar.ts` — `FloatingToolbar`: та же панель **поверх редактора**
(`document.body`), перетаскивается за заголовок, положение — в
`settings.floatingPosition`. Команда `toggle-floating-toolbar`, иконка в ленте.

Порядок и «недавние»:

- группы упорядочены `settings.categoryOrder` (`getToolbarCategories`), сверху —
  группа **«Недавние»** (`RECENT_CATEGORY`, `settings.recent`, до 10, вкл/выкл
  `settings.showRecent`); запись — `rememberRecent` при вставке/внешней команде.
- **иконки** (`src/icons.ts`): `iconFor(id, category)` — иконка элемента →
  категории → `dot`. Набор — **Lucide** (ISC, встроен в Obsidian, `setIcon`).

Это **ещё одно представление каталога** (как палитра), не отдельный источник.

### 4.2. Команды вставки

Настройка «Команды вставки» (`commandMode`):

- `off` — только палитра (общая команда `insert`);
- `grouped` (**по умолчанию**) — **по одной команде на категорию**
  (`insert-cat-<slug>`, имя `Вставить: <Категория>…`), которая открывает палитру,
  **отфильтрованную по категории** (выбор внутри). ~10 команд вместо 62;
- `all` — каждый элемент отдельной командой `insert-<slug>`
  (`Вставить: <метка>`) — удобно для хоткеев, но список длинный.

Идентификаторы — ASCII через `slugify` (транслитерация кириллицы). Добавление
действует сразу; сокращение — после перезагрузки плагина (Obsidian не убирает
команды; `registeredCommandIds` защищает от дублей).

Тулбар при этом выставляет элементы **по отдельности** (кнопка на элемент) — это
не зависит от режима команд.

### 4.3. Блочные записи

`src/block-edit.ts` — правки по **блокам** (абзацы, разделённые пустыми строками):
`splitBlocks` (границы), `planBlockEdits` (правки только для изменившихся блоков),
`applyBlockEdits` (применение от конца к началу). Неизменённые байты сохраняются —
минимум git-диффа (идея «Word mode»). Команда `typographer-note` применяет
трансформер к заметке блочно (в редакторе — через `replaceRange` по блокам).

### 4.4. Внешние команды

`src/external.ts` — модель `ExternalCommand { id, label?, category? }` и
`parseExternalCommands` (чистые). Пользователь добавляет команды других плагинов
(напр. `rutypograph-ob:apply-typography`, `vaultline-obsidian:preset-espd`) —
по одной (`CommandPickerModal`) или **сразу все команды плагина**
(`PluginPickerModal`). Хранятся в настройках (`externalCommands`), показываются
кнопками в панели (категория по умолчанию — `EXTERNAL_CATEGORY` = «Внешние»).

Выполнение — `app.commands.executeCommandById(id)` через `executeAppCommand`
(реестр команд Obsidian не входит в публичные типы — доступ через локальный
интерфейс `CommandRegistryLike` в `command-picker-modal.ts`). Если команда
недоступна (плагин выключен) — `Notice`. Панель строит общий список действий
`ToolbarAction` (вставки каталога/сниппетов + внешние команды). **Пресеты**
(`presets.ts`): готовые наборы команд для ruTypographOB и VaultLine — добавляются
одной кнопкой (только доступные команды; иначе — `Notice`).

### 4.5. Настройки

Настройки (`settings.ts`) — **разделы по функционалу**, разворачиваются по нажатию
(`<details>`/`<summary>`, состояние в `openSections` сохраняется между
перерисовками): **Примечания**, **Панель и команды**, **Сниппеты**, **Внешние
команды**, **Дополнительно**.

Принцип: значения выбираются **из списков/переключателей**, ручной ввод — только
как крайний случай.

- Имя автора и «задать цвет автора» — выпадающий список известных авторов
  (`knownAuthors`: ключи `_vl-tools.json` + текущее имя) + «Другой…» (ручное поле).
- Команды вставки — список; «Открывать панель при запуске» — переключатель.
- Файл общих настроек — выбор файла vault (`FilePickerModal`); ручной ввод пути —
  в «Дополнительно» (крайний случай).
- Сниппеты (имя/тело) — ручной ввод по природе (пользовательский шаблон).

## 5. Редакционные примечания

- **Markup:** инлайн-HTML `span.vl-review` с `data-author`, `data-note`, `data-to`
  (адресат), `data-color`, `data-mode="margin"`. Рендерится Obsidian нативно.
- **Цвет по автору** (`colors.ts`): приоритет `data-color` → переопределение из
  vault-конфига → детерминированно из имени (`hash(name) → hsl`). Детерминизм
  важен: авторы на разных машинах получают один цвет без синхронизации настроек.
- **Vault-конфиг `_vl-tools.json`** (в vault, синхронизируется git): схема
  `{ "authors": { "Имя": "#rrggbb" } }`. Новому автору цвет назначается из
  `AUTHOR_PALETTE` и пишется в файл.
- **Локальные настройки:** имя автора, путь к общему файлу, сниппеты.
- **Отображение** (подчёркивание/поповер/поля) — в **`vl-markdown`** (пост-процессор
  `reading.ts`, `src/render/review.ts`, CSS `.vl-review`). В `vl-tools` — только
  вставка/удаление/правка и CSS-подчёркивание.
- **Мессенджинг/доска/сводка ревью — вне `vl-tools`** → плагин `vl-collab`.

## 6. Сборка / публикация

- `build.js` копирует `manifest.json`/`styles.css`/`versions.json` в `release/vl-tools/`;
  `deploy.js` — дальше в vault (по умолчанию `~/Документы/vline`, иначе аргумент
  или `OBSIDIAN_VAULT`).
- `release/` и `.tmp/` — **gitignore** (артефакты; deploy сам просит сначала собрать).
- Версия правится в `manifest.json` + `package.json` + `versions.json`.

## 7. Решения и ограничения

- **Парсеры VL — из `vl-markdown`** (решение §9 плана): распознавание конструкций
  (полный уровень) должно переиспользовать модули рендерера, а не дублировать.
  *Ещё не подключено* — `vl-tools` сейчас не зависит от `vl-markdown`.
- **Палитра одна** (не отдельные команды по категориям); отдельные команды —
  опционально.
- **Команды вставки — по группам по умолчанию** (`commandMode: 'grouped'`): одна
  команда на категорию, дальше — выбор в палитре (компромисс между доступностью и
  засорением списка). `all` — каждый элемент (для хоткеев), `off` — только палитра.
  Тулбар при этом выставляет элементы по отдельности.
- **Внешние команды — через реестр команд Obsidian** (`executeCommandById`), а не
  прямой импорт: работает для любых плагинов (`rutypograph-ob:*`,
  `vaultline-obsidian:*`). Примитив «каталог действий → команды» уже есть в
  `obsidian-vaultline` (presets). Настройки хранят `externalCommands`.
- **Настройки — разделы по функционалу (сворачиваемые)** и **выбор из списков/
  переключателей**; ручной ввод — только крайний случай (своё имя, тело сниппета,
  путь к файлу). Состояние разделов сохраняется (`openSections`).
- **Иконки — Lucide** (ISC, встроен в Obsidian, `setIcon`); `icons.ts` —
  соответствие «категория/элемент → имя иконки». Другие открытые наборы можно
  подключить через `addIcon`.
- **Порядок групп** — `categoryOrder` (стрелки в настройках); **«Недавние»** —
  до 10 действий, вкл/выкл (`showRecent`).
- **Плавающий тулбар** — тот же набор действий поверх редактора; положение
  запоминается (`floatingPosition`); общий `ToolbarAction` + `createActionButton`.
- **Блочные записи** — ради минимума git-диффа (авторы синхронизируют vault);
  применяем через `replaceRange` по блокам, а не `setValue`.
- **Сниппеты в полном уровне** (реализованы).
- **Имена команд старых плагинов сохранить алиасами** (`pastetypo:*`,
  `text2table:*`) — запланировано (§7 плана), пока не сделано.
- Примечания пишутся HTML в исходник заметки; ручного HTML не требуется.

## 8. Что осталось

- Алиасы команд `pastetypo:*` / `text2table:*` (переходный период).
- Палитра/панель: превью результата (пункты §3.3 плана).
- Панель: фильтр категорий, «следовать за курсором», toggle-подсветка активного
  форматирования (идеи Editing Toolbar / Awesome Format Bar / Text Formatting
  Toolbar); выбор отдельных кнопок в тулбаре (избранное).
- Внешние команды: иконка/группа на команду в настройках, проверка доступности.
- Блочные записи: переиспользовать в `vl-collab` и для vault-операций
  (`applyBlockEdits` уже есть, но не подключён к командному пути).
- Подключение парсеров `vl-markdown` для контекстных действий «полного» уровня.
- Контекстное меню с умными действиями (сейчас только примечания).
- CI для плагина (в монорепозитории своего CI пока нет).

## 9. История

| Дата | Что |
|---|---|
| 2026-12-24 | Каркас `vl-tools`: `symbols`/`table` (перенос), каталог + палитра, примечания (вставка/удаление/правка), цвета по автору, vault-конфиг. |
| 2026-12-24 | **T2** — шаблоны VL-конструкций (~55 позиций каталога). **T3** — трансформеры. **T4** — копирование в формах. **T5** — умные действия. **T6** — сниппеты (+ обобщение `applyInsertable` на `${sel}`). **T7** — типографская чистка. Тесты ядра: 93. |
| 2026-12-24 | **T9** — панель `toolbar-view.ts` (ItemView) + команды вставки (`commandMode`). **T10** — `block-edit.ts` (блочные записи) + команда `typographer-note`. Тесты ядра: 101. |
| 2026-12-24 | Команды вставки — **режим «по группам»** по умолчанию (команда на категорию → палитра по категории); `slugify` (ASCII-id); тулбар — по элементам. Тесты ядра: 102. |
| 2026-12-24 | **Внешние команды** (`external.ts`, `command-picker-modal.ts`): добавление команд других плагинов (rutypograph-ob, vaultline-obsidian) по одной или всеми командами плагина; кнопки в панели через `executeCommandById`. Тесты ядра: 106. |
| 2026-12-24 | **Настройки переработаны**: разделы по функционалу (сворачиваемые, состояние сохраняется), выбор из списков/переключателей, ручной ввод — крайний случай; `FilePickerModal`, `toolbarOpenOnStartup`. Тесты ядра: 106. |
| 2026-12-24 | Панель: **иконки Lucide** (`icons.ts`), **порядок групп**, группа **«Недавние»**; **пресеты** команд известных плагинов (`presets.ts`); **плавающий тулбар** (`floating-toolbar.ts`, `toolbar-action.ts`). Тесты ядра: 113. |
