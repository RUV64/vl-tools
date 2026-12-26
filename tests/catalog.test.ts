import assert from "node:assert/strict";
import test from "node:test";

import {
  allInsertables,
  applyInsertable,
  customSymbolInsertables,
  filterInsertables,
  parseCustomSymbols,
  previewText,
  symbolInsertables,
} from "../src/catalog";

test("символы: формат Unicode/HTML", () => {
  const html = symbolInsertables("html").find((item) => item.id === "symbol:nbsp")!;
  assert.equal(html.template, "&nbsp;");
  const uni = symbolInsertables("unicode").find((item) => item.id === "symbol:nbsp")!;
  assert.equal(uni.template, "\u00A0");
});

test("каталог vl-tools содержит только символы (без VL-конструкций)", () => {
  const ids = allInsertables().map((item) => item.id);
  assert.ok(ids.length > 0);
  assert.ok(ids.every((id) => id.startsWith("symbol:")));
});

test("applyInsertable: шаблон и курсор", () => {
  const nbsp = symbolInsertables().find((item) => item.id === "symbol:nbsp")!;
  const { text, cursorOffset } = applyInsertable(nbsp, "");
  assert.equal(text, "\u00A0");
  assert.equal(cursorOffset, text.length);
});

test("previewText", () => {
  const nbsp = symbolInsertables().find((item) => item.id === "symbol:nbsp")!;
  assert.equal(previewText(nbsp, ""), "\u00A0");
});

test("filterInsertables ищет по метке", () => {
  assert.ok(filterInsertables("пробел").some((item) => item.id === "symbol:nbsp"));
  assert.equal(filterInsertables("нет-такого").length, 0);
});

test("parseCustomSymbols и customSymbolInsertables", () => {
  const parsed = parseCustomSymbols([{ id: "c1", label: "Символ", text: "★" }, { text: "" }, 5]);
  assert.deepEqual(parsed, [{ id: "c1", label: "Символ", text: "★" }]);
  const insertables = customSymbolInsertables(parsed);
  assert.equal(insertables[0].category, "Свои символы");
  assert.equal(insertables[0].template, "★");
});
