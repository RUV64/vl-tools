# База знаний: плагин Obsidian «VL Tools» (`vl-tools`)

> Документ для преемственности между сессиями. Держать в актуальном состоянии.
> План: `docs/vl-tools-plan.md` (исторический), `docs/vl-tools-new-plan.md`
> (архитектура и требования к развитию).
> Родственные: рендерер **`vl-markdown`** (`~/Документы/vlm`) — там теперь и
> **авторинг VL-конструкций**; коллективный плагин **`vl-collab`**
> (`~/Документы/obsidian-plugins/obsidian-vl-collab`).

## 1. Что это

**Общие утилиты редактора + универсальный тулбар.** После миграции (см. §9) здесь
осталось только то, что **не относится к конструкции VL Markdown**:

- спецсимволы (перенос из PasteTypo), `<nobr>`, очистка;
- текст ↔ Markdown-таблица (перенос из Text2Table), CSV → таблица;
- типографская чистка, экранирование/деэкранирование;
- копирование в формах (markdown / текст / HTML / инлайн-код);
- общие умные действия (URL, CSV, список);
- сниппеты (пользовательские шаблоны), свои символы;
- блочные записи (минимальный git-дифф);
- редакционные примечания `span.vl-review` (вставка/удаление/правка, цвета);
- **панель и плавающий тулбар** — команды любого плагина (свои, `vl-markdown`,
  внешние).

**VL-конструкции** (директивы, роли, метки, подстановки, контейнеры, frontmatter,
палитра вставки, мастера) — **в `vl-markdown`** (`src/author/`), рядом с рендером
и знанием диалекта.

- **Репозиторий:** `~/Документы/vl-tools` → GitHub `RUV64/vl-tools`
- **id / имя:** `vl-tools` / «VL Tools»
- **Версия:** `manifest.json` (**2.0.0**); minAppVersion **1.13.0** (старые версии Obsidian не поддерживаются)
- **Тесты ядра:** 187

## 2. Команды

```bash
cd ~/Документы/vl-tools
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm test            # node --test — 187 тестов
pnpm run lint        # oxlint (correctness)
pnpm run lint:obsidian # eslint + eslint-plugin-obsidianmd (правила каталога)
pnpm run check       # typecheck + test + build
pnpm run build       # релизная сборка → release/vl-tools-v.<версия>/vl-tools/ + zip
pnpm run deploy      # скопировать release/ в vault (по умолчанию ~/Документы/vline)
```

## 3. Архитектура

Чистое ядро (`tests/*.test.ts`):

| Модуль | Что |
|---|---|
| `symbols.ts` | спецсимволы (Unicode/HTML), `insertText`, `<nobr>`, `cleanupSpecialSymbols` |
| `table.ts` | `parseCells`, `buildTable`, `parseTable`, `tableToLines` |
| `transform.ts` | `csvToTable`, `linesToTable`, `escapeMarkdown`/`unescapeMarkdown` |
| `clipboard.ts` | копирование: `toPlainText`, `escapeHtml`, `toInlineCode`, `formatCopy` |
| `recognize.ts` | общие умные действия: `detectDelimiter`, `suggestions`, `menuSuggestions` |
| `normalize.ts` | типографика |
| `snippets.ts` | `Snippet`, `parseSnippets`, `snippetToInsertable` |
| `catalog.ts` | каталог **символов** (+ свои): `Insertable`, `allInsertables`, `filterInsertables`, `filterByCategory`, `applyInsertable`, `previewText` |
| `format/inline.ts` | инлайновые маркеры: `INLINE_MARKS`, `isInlineActive`, `toggleInline` |
| `format/case.ts` | регистр: `toUpperCase`, `toLowerCase`, `toTitleCase`, `toSentenceCase` |
| `format/lines.ts` | строки выделения: `applyHeading`/`isHeadingActive`, `applyList`/`isListActive`, `indentLines`, `toggleQuote`/`isQuoteActive` |
| `format/blocks.ts` | вставки: `horizontalRule`, `codeBlock`, `footnote`, `link`, `image`, `dateStamp`, `timeStamp`, `emptyTable`, `mathBlock` |
| `format/table-align.ts` | `alignTable` (выравнивание столбцов) |
| `format/table-edit.ts` | `rebuildTable`, `insertRow`/`insertRowAbove`, `deleteRow`, `insertColumn`/`appendColumn`, `deleteColumn`/`deleteLastColumn`, `sortRows`, `toggleHeaderRow`/`hasHeaderRow` |
| `format/toc.ts` | оглавление: `extractHeadings`, `buildToc` |
| `block-edit.ts` | блочные записи: `splitBlocks`, `planBlockEdits`, `applyBlockEdits` |
| `external.ts` | внешние команды (`ExternalCommand`, `parseExternalCommands`) |
| `vl-api.ts` | VL-контракт: `VlApi`/`VlHandlersProvider`, `parseProvider`, `providerToolbarItems`, `ExternalHandlerRegistry`, `createVlApi` (см. `docs/vl-contract.md`) |
| `presets.ts` | пресеты команд известных плагинов (`PRESETS`, данные — `constants/presets.json`) |
| `icons.ts` | иконки Lucide: `iconFor`, `CATEGORY_ICONS`, `ICON_CHOICES`, `RECENT_CATEGORY` (данные — `constants/icons.json`) |
| `i18n/core.ts` | ядро локализации: словари, `t()`, `setLocale`/`getLocale`, выбор локали по коду языка |
| `i18n/index.ts` | `detectLocale()` (Obsidian `getLanguage` + `navigator.language`), `resolveLocale()` |
| `portable.ts` | экспорт/импорт настроек |
| `util.ts` | `parseStringList`, `applyFavorites` |

Данные-константы — в `src/constants/*.json` (`symbols.json` — каталог спецсимволов,
`icons.json` — карты иконок, `presets.json` — пресеты). Локали — `locales/{ru,en}.json`
(плоские ключи через точку, интерполяция `{name}`), вшиваются в `main.js`.

С Obsidian API: `modal.ts` (палитра), `suggest-modal.ts`, `command-picker-modal.ts`,
`table-modal.ts`, `toolbar-action.ts`, `toolbar-view.ts`, `floating-toolbar.ts`,
`settings.ts`, `main.ts`.

**Модуль интеграции** (`src/integration/`) — ядро Фазы 2:

| Модуль | Что |
|---|---|
| `handler.ts` | контракт `VlHandler`/`VlSubcommand` + `EditorContext` |
| `context.ts` | `EditorContext` (редактор, выделение, файл), `createContext` |
| `groups.ts` | группы обработчиков (`GROUPS`: format, symbols, clipboard, case, paragraph, blocks, templates, tables, review, view, config) |
| `registry.ts` | `HandlerRegistry`: `register/get/list/byGroup` |
| `commands.ts` | `registerHandlerCommands` — обработчики → команды Obsidian (+ `hotkeys` из `handler.shortcut`) |
| `hotkeys.ts` | `parseShortcut` — разбор `Mod+Shift+B` в горячую клавишу Obsidian |
| `builtin.ts` | `createBuiltinHandlers(plugin)` — встроенные обработчики |
| `toolbar/model.ts` | организация панели (чистая): `organizeActions`, `groupActions`, `matchesQuery`, `filterByTab`, `groupToolbarItems` |
| `toolbar/tabs.ts` | вкладки панели (`TABS`) и «группа → вкладка» (`tabForGroup`) |
| `toolbar/reorder.ts` | `moveItem` — перестановка элементов (drag-and-drop команд) |
| `toolbar/topbar.ts` | горизонтальная панель тулбаров вверху окна (несколько тулбаров, перенос) |
| `toolbar/icon-sets.ts` | наборы иконок (`ICON_SETS`: default/compact/geometric/colored), `setActiveIconSet`, `resolveActionIcon` |
| `toolbar/icons.ts` | кастомные SVG-иконки наборов «geometric» и «colored», `registerCustomIcons` |

Команды `vl-tools:<command>` (и подкоманды `vl-tools:<command>-<sub>`, напр.
`copy-markdown`) собираются реестром из обработчиков. Логика остаётся в
методах плагина, а описания (команда, группа, иконка, доступность) — в
`builtin.ts`. Обработчики с флагом **`toolbar: true`** попадают кнопками в
панель/плавающий тулбар (группа — заголовок из `groups.ts`), с подсветкой по
`isActive` (например, инлайновый формат).

**Модель панели** (`src/toolbar/model.ts`, чистая, тестируется): `organizeActions`
(избранное → скрытие групп и действий → порядок → «Недавние»), `groupActions`,
`matchesQuery`, `filterByTab`. Вкладки — `src/toolbar/tabs.ts`. Используется и
панелью (`toolbar-view.ts`), и плавающим тулбаром (`floating-toolbar.ts`).

## 4. Что реализовано

Команды (объявлены обработчиками в `integration/builtin.ts`, регистрируются
реестром): `insert` (палитра символов/сниппетов), `smart-action`,
`no-break-selection`,
`cleanup-special-symbols`, `create-table-from-selection`, `create-text-from-table`,
`csv-to-table`, `escape-markdown`/`unescape-markdown`, `typographer`,
`typographer-note`, `typographer-file`, `copy-*`, `open-toolbar`,
`toggle-floating-toolbar`, `export-config`/`import-config`, `insert-snippet-*`,
`add-latest-vl-commands` (добавить команды `vl-markdown` в панель), а также
**формат текста** (`bold`, `italic`, `strike`, `highlight`, `code`,
`superscript`, `subscript`), **регистр** (`uppercase`, `lowercase`,
`title-case`, `sentence-case`), **заголовки** (`h1`–`h6`, `paragraph`) и
**списки** (`bullet-list`, `numbered-list`, `checklist`), **абзац** (`indent`,
`outdent`, `quote`), **стиль** (`clear-formatting`), **блоки** (`hr`,
`code-block`, `footnote`, `date`, `time`, `table`, `link`, `image`, `math`,
`callout`, `table-of-contents`) и **таблицы** (`table-align-left/center/right`,
`table-insert-row`, `table-insert-row-above`, `table-delete-row`,
`table-insert-column`, `table-insert-column-left`, `table-delete-column`,
`table-sort`, `table-toggle-header`) — по позиции курсора. Часть команд имеет
предопределённые горячие клавиши (`handler.shortcut`).

Плюс контекстное меню редактора: умные действия, палитра, типографская чистка.

**Панель и плавающий тулбар** (`toolbar-view.ts`/`floating-toolbar.ts`): **вкладки**
(Главная/Вставка/Таблицы/Рецензирование/Вид), кнопки из символов/сниппетов,
обработчиков с `toolbar` и **внешних команд** (реестр Obsidian + VL-провайдеры),
поиск, фильтр категорий, порядок групп (`categoryOrder`), **видимость групп**
(`hiddenToolbarGroups`) и **отдельных команд** (`hiddenActions`), **порядок команд**
(`actionOrder` — перетаскиванием в настройках, `toolbar/reorder.ts`), «Недавние»,
избранное, следование за курсором, **режим отображения** кнопок (`toolbarDisplay`),
**набор иконок** (`iconSet`: Lucide / компактный / геометрический / цветной SVG).
**Горизонтальная панель** (`toolbar/topbar.ts`, настройка `topToolbar`):
сверху — **меню вкладок** (Главная/Вставка/…), под ним — **тулбары**
(`vl-tools` и по одному на внешний VL-плагин, `getToolbars()`); выводятся подряд,
при нехватке ширины переносятся на следующую строку, ширина не превышает окна.
Похожие кнопки (регистр, заголовки, списки, спецсимволы) свёрнуты в **подменю**
(`groupToolbarItems`); при наведении — **подсказка**: пояснение и пример
(`attachTooltip`).

Вывод панели и плавающего тулбара идёт через общую модель (`toolbar/model.ts`).
Иконки — Lucide (`icons.ts`); подсветка активного форматирования — `action.active`
(заполняется обработчиками с `isActive`, по мере наполнения в Фазе 6).

**Настройки** — **декларативные** (`getSettingDefinitions()`, Obsidian ≥ 1.13):
язык интерфейса, Панель и команды, Символы, Сниппеты, Внешние команды,
Дополнительно. Все строки — через `t()` из i18n. Значения — из
списков/переключателей.

### 4.1. Связь с `vl-markdown`

VL-конструкции вставляются командами `vl-markdown` (`vl-insert`,
`vl-insert-cat-*`/`vl-insert-*` по настройке «Команды вставки VL»). В панель
`vl-tools` их можно добавить кнопкой «Добавить команды вставки VL (vl-markdown)»
или как внешние команды. Связь — **только через реестр команд**, без импортов.
Помимо этого — **VL-контракт** (уровень 1): плагин вызывает
`vl-tools.plugin.api.registerHandlers(provider)` и получает кнопки панели с
группами/иконками; см. `docs/vl-contract.md` и `src/vl-api.ts`.

## 5. Редакционные примечания

**Авторство перенесено в `vl-collab`** (см. его KNOWLEDGE): вставка/удаление/правка
`span.vl-review`, цвета авторов, файл `_vl-collab.json`. Отображение
(подчёркивание/поповер/Live) — в `vl-markdown`. Здесь примечаний больше нет.

## 6. Сборка / CI

- `build.js` (esbuild JS API + fflate) → версионированная раскладка:
  `release/vl-tools-v.<версия>/vl-tools/{main.js, manifest.json, styles.css, versions.json}`
  и рядом `release/vl-tools-v.<версия>.zip` (внутри — папка `vl-tools`).
  `pnpm run dev` — без минификации и zip; `pnpm run build` — релиз.
- `release/`, `.tmp/` — gitignore.
- **Линт:** `oxlint` (`pnpm run lint`, `.oxlintrc.json`) + официальный
  `eslint-plugin-obsidianmd` (`pnpm run lint:obsidian`, `eslint.config.mjs`).
- **Node:** `.nvmrc` → 24.
- CI: `.github/workflows/ci.yml` → `pnpm run check`. Release: `release.yml` по тегу
  (берёт файлы из `release/vl-tools-v.<версия>/vl-tools/`).

## 7. Решения

- **VL-конструкции — в `vl-markdown`** (рядом с рендером и знанием диалекта);
  `vl-tools` = общие утилиты + универсальный тулбар. Связь — через команды.
- **Тулбар не самодостаточен без содержимого** — поэтому в нём остаются общие
  утилиты (символы/таблицы/типографика/копирование/примечания), а не «только UI».
- **Каталог `vl-tools` — только символы/сниппеты**; VL-каталог — в `vl-markdown`.
- **Иконки — Lucide**; **избранное/порядок/«Недавние»** — настройки.
- **i18n — по схеме `rutypograph-ob`/`vl-spell`:** строки в `locales/{ru,en}.json`,
  доступ через `t()`; константы-данные — в `src/constants/*.json`; настройки —
  декларативные (`getSettingDefinitions`, Obsidian ≥ 1.13). Данные-идентификаторы
  категорий (`Спецсимволы`, `Внешние`…) остаются стабильными ключами (хранятся в
  `categoryOrder`/иконках); перевод их подписей — на этапе реестра (Фаза 2/3).
- **Команды — через обработчики (`VlHandler`) и реестр** (`integration/`): единый
  контракт с `titleKey`/группой/иконкой/доступностью; id команд сохраняются
  (`vl-tools:<command>`, подкоманды — `vl-tools:<command>-<sub>`). Логика — в
  методах плагина, описания — в `builtin.ts`.
- **Вывод панели/плавающего тулбара — через общую модель** (`toolbar/model.ts`):
  организация (порядок/видимость/избранное/«Недавние») и группировка. Модель
  чистая и покрыта тестами.
- **Новые команды §6 — через обработчики** с флагом `toolbar`: попадают и в
  команды Obsidian, и в панель. Формат/регистр/блоки/таблицы — чистые функции
  (`src/format/`). Подсветка кнопок — по `isActive` (для инлайнового формата).
- **Порядок в `onload`:** реестр обработчиков (`this.registry`) инициализируется
  **до** `addSettingTab(...)`: Obsidian при добавлении вкладки вызывает
  `getSettingDefinitions()`, а тот обращается к `registry.list()` (иначе —
  падение загрузки плагина). Реестр также инициализирован значением поля.
- **Внешние плагины — два уровня** (§9): 0 — откат через реестр команд Obsidian
  (настройка «Внешние команды»); 1 — runtime-API `plugin.api.registerHandlers(provider)`
  с провайдером `{ pluginId, pluginName, version, groups, handlers }` (у обработчиков
  локализованный `title` и `run(ctx)`). Версия контракта — semver
  (`VL_API_VERSION`), совместимость по мажору. Провайдеры — в памяти.
- **Блочные записи** — минимум git-диффа.

## 8. Что осталось

- Авторство примечаний в `vl-collab`? (открытый вопрос).
- `vl-collab` — состав функций (см. его KNOWLEDGE).

## 9. История

| Дата | Что |
|---|---|
| 2026-12-24 | Каркас, символы/таблицы (перенос), примечания, цвета, палитра. |
| 2026-12-24 | T2–T12: конструкции, палитра, панель, плавающий тулбар, иконки, пресеты, настройки. Тесты: 135. |
| 2026-12-24 | Релиз **1.0.0** (`RUV64/vl-tools`). |
| 2026-12-25 | **Миграция:** VL-конструкции (каталог, палитра, мастера, снятие разметки, VL-действия) → `vl-markdown/src/author/`; `vl-tools` = утилиты + тулбар; кнопка добавления команд `vl-markdown`. Тесты: 135 → 123. Версия **1.1.0**. |
| 2026-12-26 | **Авторство примечаний** `span.vl-review` перенесено в `vl-collab`; здесь остались только общие утилиты и тулбар. Удалены `review*`/`colors`/`config`/`file-picker-modal`. Тесты: 123 → 98. Версия **2.0.0**. |
| 2026-12-26 | Убраны костыли обратной совместимости: модуль `legacy.ts` и команды-алиасы старых плагинов. Релиз раскладывается версионированно: `release/vl-tools-v.<версия>/vl-tools/` + `release/vl-tools-v.<версия>.zip`. |
| 2026-12-26 | **Фаза 1 (фундамент):** i18n (`locales/{ru,en}.json` + `src/i18n`, настройка «Язык», `t()` во всём UI), константы-данные в `src/constants/*.json`, настройки переведены на **декларативные** `getSettingDefinitions()`. Тесты: 98 → 106. |
| 2026-12-26 | **Линт:** `oxlint` + `eslint-plugin-obsidianmd` (по образцу `rutyp`/`vl-spell`); `.oxlintrc.json`, `eslint.config.mjs`, `.nvmrc`; исправлены реальные замечания. |
| 2026-12-26 | **Фаза 2 (ядро + реестр):** `src/integration/` — контракт `VlHandler`/`EditorContext`, `HandlerRegistry`, группы, регистрация команд, `createBuiltinHandlers`; команды собраны через реестр без смены id/поведения. Тесты 106. |
| 2026-12-26 | **Фаза 3 (тулбар):** `src/toolbar/model.ts` (организация/группировка, чистая, общая для панели и плавающего тулбара), **видимость групп** (`hiddenToolbarGroups`), **режим отображения** кнопок (`toolbarDisplay`), подсветка через `action.active`. Тесты 106 → 113. |
| 2026-12-26 | **Фаза 4 (внешние плагины):** VL-контракт — `src/vl-api.ts` (`vlApi.registerHandlers`, дескриптор `{groups,handlers}`, semver-совместимость), кнопки панели из дескрипторов + откат на реестр команд; `docs/vl-contract.md`. Тесты 113 → 120. |
| 2026-12-26 | **Фаза 6 (начало):** формат текста (`src/format/inline.ts`: 7 маркеров) и регистр (`src/format/case.ts`: 4) — команды + кнопки панели (обработчики с `toolbar`), подсветка по `isActive`. Тесты 120 → 127. |
| 2026-12-26 | **Фаза 6:** заголовки (`h1`–`h6`, `paragraph`) и списки (`bullet-list`, `numbered-list`, `checklist`) — `src/format/lines.ts`, с подсветкой. Тесты 127 → 136. |
| 2026-12-26 | **VL-контракт выровнен** с ожиданием sibling-плагинов: `plugin.api.registerHandlers(provider)` (`{ pluginId, pluginName, version, groups, handlers }`, локализованный `title`, `run(ctx)`); обновлены `docs/vl-contract.md` и тесты. |
| 2026-12-27 | **Фаза 6:** абзац (`indent`, `outdent`, `quote`) и стиль (`clear-formatting`); группы «Абзац»/«Стиль». Написаны `docs/vlt-recommends.md` в sibling-репозиториях (`vlm`, `rutyp`, `vl-spell`, `vaultline`, `vl-collab`). Тесты 136 → 139. |
| 2026-12-27 | **Фаза 6:** блоки (`hr`, `code-block`, `footnote`, `date`, `link`, `image`) + выравнивание таблиц (`table-align-*`). **Фаза 3 (хвосты):** вкладки (`toolbar/tabs.ts`), видимость отдельных команд (`hiddenActions`). Тесты 139 → 149. |
| 2026-12-27 | **Фаза 6:** операции с таблицами (`table-insert-row`, `table-delete-row`, `table-insert-column`, `table-delete-column`). **Фаза 3:** наборы иконок (`toolbar/icon-sets.ts` + `toolbar/icons.ts`, набор «geometric» с кастомными SVG). Тесты 149 → 161. |
| 2026-12-27 | **Фаза 6:** сортировка таблиц (`table-sort`, `sortRows`) и блок формулы (`math`, `mathBlock`). Тесты 161 → 165. |
| 2026-12-27 | **Фаза 6:** таблицы по позиции курсора (`insert-row-above`, `insert-column-left`, `delete-column` по столбцу), блоки `time`/`table` (`timeStamp`, `emptyTable`). **Фаза 3:** порядок отдельных команд (`actionOrder`, стрелки в настройках) и цветной набор иконок (`vltc-*`). Тесты 165 → 171. |
| 2026-12-27 | **Фаза 3:** порядок команд **перетаскиванием** (`toolbar/reorder.ts`, drag-and-drop в настройках вместо стрелок). Тесты 171 → 174. |
| 2026-12-27 | **Fix запуска:** `addSettingTab` вызывался до создания `registry`, а `getSettingDefinitions()` читает `registry.list()` → падение загрузки. Реестр инициализируется значением поля и до вкладки настроек. Проверено изолированной загрузкой сборки (заглушка Obsidian). |
| 2026-12-27 | **§5:** горизонтальная панель тулбаров вверху окна (`toolbar/topbar.ts`) — несколько тулбаров (vl-tools + по одному на внешний плагин), вывод подряд с переносом по ширине окна; настройка `topToolbar`. **§5:** предопределённые горячие клавиши (`handler.shortcut` → `hotkeys`, `integration/hotkeys.ts`). **§6:** блок `callout`. Тесты 174 → 178. |
| 2026-12-27 | **§5 (UX):** меню вкладок — над тулбаром; всплывающие подсказки (пояснение + пример, `attachTooltip`); подменю для регистра/заголовков/списков/спецсимволов (`groupToolbarItems`, `createMenuButton`). Тесты 178 → 179. |
| 2026-12-27 | **§6:** переключение шапки таблицы (`table-toggle-header`, `toggleHeaderRow`) и оглавление (`table-of-contents`, `format/toc.ts`). Тесты 179 → 187. |

## 10. Состояние проекта

- **Репозиторий:** `~/Документы/vl-tools` (GitHub `RUV64/vl-tools`), remote — HTTPS
  (`gh`). Версия 2.0.0; тесты 187.
- **Workflow** `.github/workflows/` — в рабочем дереве, **не запушены** (у токена
  `gh` нет scope `workflow`): `gh auth refresh -s workflow && git push`.
- Родственный `vl-markdown` — `~/Документы/vlm` (версия 1.3.0).
