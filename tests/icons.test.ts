import assert from "node:assert/strict";
import test from "node:test";

import { CATEGORY_ICONS, DEFAULT_ICON, iconFor, RECENT_CATEGORY } from "../src/icons";

test("iconFor: своя иконка элемента важнее иконки категории", () => {
  assert.equal(iconFor("bold", "Инлайн"), "bold");
  assert.equal(iconFor("table", "Блоки"), "table");
});

test("iconFor: иначе — иконка категории, затем по умолчанию", () => {
  assert.equal(iconFor("unknown-item", "Директивы"), "file-text");
  assert.equal(iconFor("unknown-item", "НетТакой"), DEFAULT_ICON);
});

test("у категорий и «Недавних» заданы иконки", () => {
  assert.equal(CATEGORY_ICONS[RECENT_CATEGORY], "history");
  assert.equal(CATEGORY_ICONS["Внешние"], "puzzle");
});
