# База знаний: плагин Obsidian «VL Tools» (`vl-tools`)

> Документ для преемственности между сессиями. Держать в актуальном состоянии.
> План: `docs/vl-tools-plan.md`.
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
- **Версия:** `manifest.json` (**2.0.0**); minAppVersion 1.1.0
- **Тесты ядра:** 123

## 2. Команды

```bash
cd ~/Документы/vl-tools
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm test            # node --test — 123 теста
pnpm run check       # typecheck + test + build
pnpm run build       # esbuild → release/vl-tools/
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
| `colors.ts` | цвет по автору |
| `config.ts` | vault-конфиг `_vl-tools.json` |
| `review.ts` | редакционные примечания: `wrapReview`, `parseReviews`, `unwrapReviews` |
| `block-edit.ts` | блочные записи: `splitBlocks`, `planBlockEdits`, `applyBlockEdits` |
| `external.ts` | внешние команды (`ExternalCommand`, `parseExternalCommands`) |
| `presets.ts` | пресеты команд известных плагинов (`PRESETS`) |
| `icons.ts` | иконки Lucide: `iconFor`, `CATEGORY_ICONS`, `ICON_CHOICES`, `RECENT_CATEGORY` |
| `legacy.ts` | алиасы PasteTypo/Text2Table (`LEGACY_ALIASES`) |
| `portable.ts` | экспорт/импорт настроек |
| `util.ts` | `parseStringList`, `applyFavorites` |

С Obsidian API: `modal.ts` (палитра), `suggest-modal.ts`, `command-picker-modal.ts`,
`file-picker-modal.ts`, `table-modal.ts`, `review-modal.ts`, `toolbar-action.ts`,
`toolbar-view.ts`, `floating-toolbar.ts`, `settings.ts`, `main.ts`.

## 4. Что реализовано

Команды: `insert` (палитра символов/сниппетов), `smart-action`, `no-break-selection`,
`cleanup-special-symbols`, `create-table-from-selection`, `create-text-from-table`,
`csv-to-table`, `escape-markdown`/`unescape-markdown`, `typographer`,
`typographer-note`, `typographer-file`, `copy-*`, `add-review`/`remove-review`/
`edit-review`, `open-toolbar`, `toggle-floating-toolbar`, `export-config`/
`import-config`, `insert-snippet-*`, `legacy-*`,
`add-latest-vl-commands` (добавить команды `vl-markdown` в панель).

Плюс контекстное меню редактора: умные действия, палитра, типографская чистка,
примечания.

**Панель и плавающий тулбар** (`toolbar-view.ts`/`floating-toolbar.ts`): кнопки из
символов/сниппетов + **внешних команд** (через реестр Obsidian — там же команды
`vl-markdown`), поиск, фильтр категорий, порядок групп (`categoryOrder`),
«Недавние», избранное, следование за курсором. Иконки — Lucide (`icons.ts`).

**Настройки** — разделы по функционалу (сворачиваемые): Примечания, Панель и
команды, Символы, Сниппеты, Внешние команды, Дополнительно. Значения — из
списков/переключателей.

### 4.1. Связь с `vl-markdown`

VL-конструкции вставляются командами `vl-markdown` (`vl-insert`,
`vl-insert-cat-*`/`vl-insert-*` по настройке «Команды вставки VL»). В панель
`vl-tools` их можно добавить кнопкой «Добавить команды вставки VL (vl-markdown)»
или как внешние команды. Связь — **только через реестр команд**, без импортов.

## 5. Редакционные примечания

**Авторство перенесено в `vl-collab`** (см. его KNOWLEDGE): вставка/удаление/правка
`span.vl-review`, цвета авторов, файл `_vl-collab.json`. Отображение
(подчёркивание/поповер/Live) — в `vl-markdown`. Здесь примечаний больше нет.

## 6. Сборка / CI

- `build.js` → `release/vl-tools/`; `release/`, `.tmp/` — gitignore.
- CI: `.github/workflows/ci.yml` → `pnpm run check`. Release: `release.yml` по тегу.

## 7. Решения

- **VL-конструкции — в `vl-markdown`** (рядом с рендером и знанием диалекта);
  `vl-tools` = общие утилиты + универсальный тулбар. Связь — через команды.
- **Тулбар не самодостаточен без содержимого** — поэтому в нём остаются общие
  утилиты (символы/таблицы/типографика/копирование/примечания), а не «только UI».
- **Каталог `vl-tools` — только символы/сниппеты**; VL-каталог — в `vl-markdown`.
- **Иконки — Lucide**; **избранное/порядок/«Недавние»** — настройки.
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

## 10. Состояние проекта

- **Репозиторий:** `~/Документы/vl-tools` (GitHub `RUV64/vl-tools`), remote — HTTPS
  (`gh`). Версия 2.0.0; тесты 98.
- **Workflow** `.github/workflows/` — в рабочем дереве, **не запушены** (у токена
  `gh` нет scope `workflow`): `gh auth refresh -s workflow && git push`.
- Родственный `vl-markdown` — `~/Документы/vlm` (версия 1.3.0).
