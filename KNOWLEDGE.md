# База знаний: плагин Obsidian «VL Tools» (`vl-tools`)

> Документ для преемственности между сессиями. Держать в актуальном состоянии при
> изменениях плагина.
> План и уровни (базовый/расширенный/полный), этапы T1–T12: `docs/vl-tools-plan.md`.
> Канон диалекта: `~/Документы/vlm/docs/vl-markdown-pure.md`, `…-extras.md`.
> Родственные: рендерер **`vl-markdown`** (`~/Документы/vlm`), коллективный плагин
> **`vl-collab`** (`~/Документы/obsidian-plugins/obsidian-vl-collab`).

## 1. Что это

Единый плагин для **вставки, преобразования и копирования** символов и конструкций
**VL Markdown** (ядро + extras). Заменяет и **поглощает** два прежних плагина:

- **PasteTypo** → раздел «Спецсимволы» (`symbols.ts`);
- **Text2Table** → «Таблица из выделения» / «Таблица → текст» (`table.ts`).

Оба архивированы: `~/Документы/obsidian-plugins/archive/obsidian-pastetypo`,
`…/obsidian-text2table`.

- **Репозиторий:** `~/Документы/vl-tools` → GitHub `RUV64/vl-tools`
- **id / имя:** `vl-tools` / «VL Tools»
- **Сборка:** `release/vl-tools/` (артефакты — gitignore, см. §6)
- **Версия:** `1.0.0` (`manifest.json` + `package.json` + `versions.json`)
- **minAppVersion:** 1.1.0
- **Тесты ядра:** 135 (`node --test`)

## 2. Команды

```bash
cd ~/Документы/vl-tools
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm test            # node --test — 135 тестов (чистое ядро)
pnpm run check       # typecheck + test + build
pnpm run build       # esbuild → release/vl-tools/
pnpm run dev         # esbuild watch
pnpm run deploy      # скопировать release/ в vault (по умолчанию ~/Документы/vline)
```

`pnpm-workspace.yaml` (`allowBuilds: esbuild: true`) обязателен — иначе `pnpm install`
блокирует esbuild.

## 3. Архитектура

Единый каркас — **данные, а не код**: каталог вставок декларативен, палитра,
панель и команды строятся из него. Ядро — чистые функции, тесты без Obsidian.

Чистое ядро (`tests/*.test.ts`, 15 файлов):

| Модуль | Что |
|---|---|
| `symbols.ts` | каталог спецсимволов (Unicode/HTML), `insertText`, `<nobr>`, `cleanupSpecialSymbols` (перенос PasteTypo) |
| `table.ts` | `parseCells`, `buildTable`, `parseTable`, `tableToLines` (перенос Text2Table) |
| `transform.ts` | `csvToTable`, `linesToTable`, `escapeMarkdown`/`unescapeMarkdown`, `stripVlMarkup` |
| `clipboard.ts` | формы копирования: `toPlainText`, `escapeHtml`, `toInlineCode`, `formatCopy` |
| `recognize.ts` | `detectDelimiter`, `suggestions`, `menuSuggestions` — умные действия |
| `normalize.ts` | типографика: `smartQuotes`, `smartDashes`, `normalizeSpaces`, `typographer` |
| `convert.ts` | мастера: `gridMarkup`, `frontmatterMarkup` |
| `snippets.ts` | `Snippet`, `parseSnippets`, `snippetToInsertable` |
| `catalog.ts` | каталог вставок: `CONSTRUCTS`, `allInsertables`, `filterInsertables`, `applyInsertable`, `previewText`, `filterByCategory`, `isWrapped`, `activeWrapIds`, `slugify`, `customSymbolInsertables`, `parseCustomSymbols`, `filterEnabledCategories` |
| `colors.ts` | цвет по автору: `colorForAuthor`, `assignAuthorColor`, `AUTHOR_PALETTE` |
| `config.ts` | `parseConfig`/`serializeConfig` vault-конфига `_vl-tools.json` |
| `review.ts` | редакционные примечания: `wrapReview`, `parseReviews`, `unwrapReviews` |
| `block-edit.ts` | блочные записи: `splitBlocks`, `planBlockEdits`, `applyBlockEdits` |
| `external.ts` | внешние команды: `ExternalCommand`, `parseExternalCommands`, `EXTERNAL_CATEGORY` |
| `presets.ts` | пресеты команд известных плагинов (`PRESETS`) |
| `icons.ts` | иконки Lucide: `iconFor`, `CATEGORY_ICONS`, `ITEM_ICONS`, `ICON_CHOICES`, `RECENT_CATEGORY` |
| `legacy.ts` | алиасы команд PasteTypo/Text2Table (`LEGACY_ALIASES`, `validateAliases`) |
| `portable.ts` | экспорт/импорт настроек (`serializePortable`, `parsePortable`, `EXPORT_PATH`) |
| `util.ts` | `parseStringList`, `applyFavorites` |
| `vl-markdown.ts` | мост к API `vl-markdown` (`getVlMarkdownApi`, `describeFence`) |

С Obsidian API: `modal.ts` (палитра), `suggest-modal.ts` (умные действия),
`command-picker-modal.ts` (выбор команд Obsidian), `file-picker-modal.ts` (выбор
файла vault), `grid-modal.ts`, `frontmatter-modal.ts`, `toolbar-action.ts` (кнопка
действия), `toolbar-view.ts` (панель), `floating-toolbar.ts` (плавающий тулбар),
`review-modal.ts`, `table-modal.ts`, `settings.ts`, `main.ts`.

### 3.1. Плейсхолдеры

- `${cursor}` — позиция курсора после вставки;
- `${sel}` — выделенный текст (в `wrap`-обёртках и в шаблонах).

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
| `add-review` / `remove-review` / `edit-review` | Редакционное примечание |
| `csv-to-table` | CSV → таблица |
| `escape-markdown` / `unescape-markdown` | Экранировать / снять экранирование |
| `strip-vl-markup` | Снять VL-разметку |
| `typographer` | Типографская чистка (выделение) |
| `typographer-note` | Типографская чистка заметки (блочно) |
| `typographer-file` | Типографская чистка файла (vault, блочно) |
| `grid-wizard` | Сетка… (мастер) |
| `frontmatter-wizard` | Frontmatter… (мастер) |
| `copy-markdown` / `copy-plain` / `copy-html` / `copy-inline-code` | Копировать в формах |
| `export-config` / `import-config` | Экспорт/импорт настроек |
| `detect-construct` | Конструкция под курсором (vl-markdown) |
| `open-toolbar` | Открыть панель вставки |
| `toggle-floating-toolbar` | Плавающий тулбар: показать/скрыть |
| `insert-snippet-<id>` | Вставить сниппет |
| `insert-cat-<slug>` | Вставить: `<Категория>`… (режим `grouped`) |
| `insert-<slug>` | Вставить элемент каталога (режим `all`) |
| `legacy-<id>` | Команды-алиасы PasteTypo/Text2Table (настройка) |

Плюс контекстное меню редактора: умные действия, палитра, типографская чистка,
примечания.

**Палитра (одна на всё)** — поиск, **превью результата**, звёздочка избранного,
группировка по категориям: Спецсимволы, Свои символы, Инлайн, Блоки, Контейнеры,
Директивы, Роли, Метки, Подстановки, Frontmatter, Сниппеты.

**Умные действия** (`recognize.ts`): URL → ссылка, путь картинки → `{figure}`,
CSV/TSV → таблица, заголовок → метка, список → таблица, bib-ключ → `{cite}`.

### 4.1. Панель и плавающий тулбар

`toolbar-view.ts` — `VlToolsToolbarView` (`ItemView`, тип `vl-tools-toolbar`):
кнопки каталога/сниппетов/внешних команд, **поиск**, **фильтр категорий**,
**подсветка активного форматирования** (`activeWrapIds`). Действия — общий тип
`ToolbarAction` и кнопка `createActionButton` (иконка Lucide + подпись).

`floating-toolbar.ts` — `FloatingToolbar`: та же панель **поверх редактора**,
перетаскивается, положение в `settings.floatingPosition`; «следовать за курсором»
(`floatingFollowCursor`) — `positionAtSelection`.

Порядок и «недавние»: `categoryOrder` (стрелки в настройках), группа **«Недавние»**
(`recent`, до 10, вкл/выкл `showRecent`); **избранное** (`favorites`,
`toolbarOnlyFavorites`, звёздочка в палитре, фильтр `applyFavorites`).

### 4.2. Команды вставки

Настройка `commandMode`: `off` — только палитра; `grouped` (**по умолчанию**) —
команда на категорию → палитра по категории; `all` — каждый элемент. Идентификаторы
ASCII (`slugify`). Команды-алиасы старых плагинов — настройка `legacyAliasCommands`.

### 4.3. Блочные записи

`block-edit.ts` — правки по блокам; неизменённые байты сохраняются (минимум
git-диффа). `typographer-note` — в редакторе (`replaceRange` по блокам);
`typographer-file` — через vault (`applyBlockEdits` + `vault.modify`).

### 4.4. Внешние команды

`external.ts` — модель `ExternalCommand { id, label?, category?, icon? }`. Добавление
по одной (`CommandPickerModal`) или всеми командами плагина (`PluginPickerModal`);
**пресеты** (`presets.ts`): ruTypographOB, VaultLine. Выполнение —
`app.commands.executeCommandById` (`executeAppCommand`); реестр команд Obsidian
доступен через локальный `CommandRegistryLike`. Категория/иконка — в настройках.

### 4.5. Настройки

Разделы по функционалу, **разворачиваются** (`<details>`, состояние в
`openSections`): **Примечания**, **Панель и команды**, **Каталог**, **Сниппеты**,
**Внешние команды**, **Дополнительно**. Значения — из списков/переключателей,
ручной ввод — крайний случай.

- Каталог: формат символов (Unicode/HTML), включённые категории, свои символы.
- Панель: открыть панель, плавающий тулбар, «следовать за курсором», режим команд,
  «Недавние», «Только избранное», порядок групп.
- Внешние команды: категория/иконка на команду, пресеты.
- Дополнительно: файл общих настроек (выбор файла vault), экспорт/импорт.

## 5. Редакционные примечания

- **Markup:** инлайн-HTML `span.vl-review` (`data-author`, `data-note`, `data-to`,
  `data-color`, `data-mode="margin"`).
- **Цвет по автору** (`colors.ts`): `data-color` → переопределение из vault-конфига →
  детерминированно из имени (`hash → hsl`).
- **Vault-конфиг `_vl-tools.json`** (git): `{ "authors": { "Имя": "#rrggbb" } }`.
- **Отображение** (подчёркивание/поповер/поля/Live) — в **`vl-markdown`**.
- **Мессенджинг/доска/сводка ревью** — в `vl-collab`.

## 6. Сборка / публикация / CI

- `build.js` копирует `manifest.json`/`styles.css`/`versions.json` в `release/vl-tools/`;
  `deploy.js` — в vault (по умолчанию `~/Документы/vline`, иначе аргумент или
  `OBSIDIAN_VAULT`).
- `release/`, `.tmp/` — gitignore. Версия — `manifest.json` + `package.json` +
  `versions.json`.
- **CI:** `.github/workflows/ci.yml` (`pnpm install --frozen-lockfile` → `pnpm run check`).
- **Release:** `.github/workflows/release.yml` — по тегу `<x.y.z>` сверяет версию с
  `manifest.json`, гоняет `pnpm run check`, прикрепляет `main.js`/`manifest.json`/
  `styles.css` к GitHub Release.

## 7. Решения и ограничения

- **Парсеры VL — из `vl-markdown`** через **публичный API** (`vl-markdown/src/api.ts`):
  `vl-tools` достаёт `app.plugins.plugins["vl-markdown"]?.api` (`getVlMarkdownApi`) и
  использует `fenceAt`/`parseFences`; без плагина — деградация.
- **Палитра/панель/плавающий тулбар — представления одного каталога**, не отдельные
  источники.
- **Команды вставки — по группам по умолчанию**; алиасы старых плагинов — под
  настройкой (полный id Obsidian `<плагин>:<id>`, чужой префикс не подставить).
- **Внешние команды — через реестр команд** (`executeCommandById`).
- **Настройки** — разделы по функционалу, выбор из списков/переключателей.
- **Иконки — Lucide** (ISC, встроен в Obsidian); другие наборы — через `addIcon`.
- **Избранное/порядок/«Недавние»** — настройки `favorites`/`categoryOrder`/`recent`.
- **Блочные записи** — ради минимума git-диффа.
- Примечания пишутся HTML в исходник; ручного HTML не требуется.

## 8. Что осталось

- Автонумерация таблиц (`Table N.`) в `vl-markdown` — не сделана.
- `vl-collab` — состав функций обсуждается (см. его KNOWLEDGE).
- Идеи на будущее: превью в палитре богаче, «недавние» с иконками, больше пресетов.

## 9. История

| Дата | Что |
|---|---|
| 2026-12-24 | Каркас: `symbols`/`table` (перенос), каталог + палитра, примечания, цвета по автору, vault-конфиг. |
| 2026-12-24 | **T2–T7** — конструкции, трансформеры, копирование, умные действия, сниппеты, типографская чистка. Тесты: 93. |
| 2026-12-24 | **T9–T10** — панель, команды вставки, блочные записи. Тесты: 101. |
| 2026-12-24 | Режим команд «по группам», `slugify`. Тесты: 102. |
| 2026-12-24 | **T11** — внешние команды (rutypograph-ob, vaultline-obsidian). Тесты: 106. |
| 2026-12-24 | Настройки: разделы, выбор из списков; `FilePickerModal`. Тесты: 106. |
| 2026-12-24 | **T12** — иконки Lucide, порядок групп, «Недавние», пресеты, плавающий тулбар. Тесты: 113. |
| 2026-12-24 | **§10 п.1–11** — алиасы команд, превью палитры, фильтр категорий/подсветка/следование, избранное, мастера (сетка/frontmatter), экспорт/импорт, наборы/формат/свои символы, API `vl-markdown`, умные действия в контекстном меню, vault-записи, CI. Тесты: 135. |
| 2026-12-24 | **Релиз 1.0.0** в отдельном репозитории `~/Документы/vl-tools` → GitHub `RUV64/vl-tools` (тег и Release с артефактами). |

## 10. Состояние проекта

- **Репозиторий:** `~/Документы/vl-tools` (GitHub `RUV64/vl-tools`), ветка `main`,
  remote — **HTTPS** (`gh` credential helper; SSH-ключ — deploy key без прав).
- **Версия:** 1.0.0; тег `1.0.0` и GitHub Release (main.js/manifest.json/styles.css)
  созданы.
- **CI/Release:** workflow в `.github/workflows/` **в рабочем дереве и локальном
  коммите**, но **не запушены**: у токена `gh` нет scope `workflow` (GitHub
  отклоняет push `.github/workflows`). Разблокировать:
  `gh auth refresh -s workflow && git push`.
- **Монорепозиторий** `~/Документы/obsidian-plugins` содержит старую копию
  `obsidian-vl-tools` (планируется разнести плагины по отдельным репозиториям).
