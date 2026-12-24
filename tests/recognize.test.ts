import assert from "node:assert/strict";
import test from "node:test";

import { detectDelimiter, menuSuggestions, suggestions } from "../src/recognize";

const byId = (text: string, id: string) => suggestions(text).find((s) => s.id === id)!;

test("URL → автоссылка и ссылка", () => {
  const items = suggestions("https://example.com/a");
  assert.deepEqual(items.map((s) => s.id), ["url-autolink", "url-link"]);
  assert.equal(items[0].apply("https://example.com/a"), "<https://example.com/a>");
  assert.equal(
    items[1].apply("https://example.com/a"),
    "[https://example.com/a](https://example.com/a)"
  );
});

test("путь картинки → {figure}", () => {
  const out = byId("assets/pic.png", "image-figure").apply("assets/pic.png");
  assert.match(out, /```\{figure\} assets\/pic\.png/);
  assert.match(out, /:align: left/);
});

test("detectDelimiter: согласованные строки → разделитель", () => {
  assert.equal(detectDelimiter("a,b\nc,d"), ",");
  assert.equal(detectDelimiter("a;b\nc;d"), ";");
  assert.equal(detectDelimiter("a\tb\nc\td"), "\t");
  assert.equal(detectDelimiter("одна строка"), null);
  assert.equal(detectDelimiter("a,b\nc,d,e"), null);
});

test("CSV → таблица", () => {
  const out = byId("a,b\nc,d", "csv-table").apply("a,b\nc,d");
  assert.equal(out, "|  |  |\n| --- | --- |\n| a | b |\n| c | d |");
});

test("заголовок → метка раздела", () => {
  assert.equal(
    byId("# Введение", "heading-label").apply("# Введение"),
    "# Введение {#sec:}"
  );
});

test("список → таблица (маркеры сняты)", () => {
  const out = byId("- один\n- два\n- три", "list-table").apply("- один\n- два\n- три");
  assert.equal(out, "|  |  |\n| --- | --- |\n| один | два |\n| три |  |");
});

test("bib-ключ → {cite}", () => {
  assert.equal(byId("knuth1984", "citation").apply("knuth1984"), "{cite}`knuth1984`");
});

test("обычный текст → нет предложений", () => {
  assert.deepEqual(suggestions("просто текст без ничего"), []);
});

test("menuSuggestions: ограничивает число", () => {
  const items = menuSuggestions("https://example.com", 1);
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "url-autolink");
});
