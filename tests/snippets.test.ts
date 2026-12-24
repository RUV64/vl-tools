import assert from "node:assert/strict";
import test from "node:test";

import { applyInsertable } from "../src/catalog";
import { parseSnippets, snippetToInsertable, SNIPPET_CATEGORY } from "../src/snippets";

test("parseSnippets отбрасывает некорректные и пустые", () => {
  const out = parseSnippets([
    { id: "a", name: "A", body: "привет" },
    { name: "пусто", body: "  " },
    5,
    { body: "есть тело" },
  ]);
  assert.deepEqual(
    out.map((s) => s.id),
    ["a", "snippet-1"]
  );
  assert.equal(out[1].name, "Сниппет");
});

test("parseSnippets: не массив → пусто", () => {
  assert.deepEqual(parseSnippets(null), []);
  assert.deepEqual(parseSnippets("x"), []);
});

test("сниппет вставляется с подстановкой ${sel} и курсором", () => {
  const item = snippetToInsertable({ id: "s1", name: "Обёртка", body: "**${sel}**${cursor}" });
  assert.equal(item.category, SNIPPET_CATEGORY);
  const { text, cursorOffset } = applyInsertable(item, "текст");
  assert.equal(text, "**текст**");
  assert.equal(cursorOffset, text.length);
});

test("сниппет без ${sel}: курсор встаёт на ${cursor}", () => {
  const item = snippetToInsertable({ id: "s2", name: "Скелет", body: "::: {.note}\n${cursor}\n:::" });
  const { text, cursorOffset } = applyInsertable(item, "неважно");
  assert.equal(text, "::: {.note}\n\n:::");
  assert.equal(text.slice(0, cursorOffset), "::: {.note}\n");
});
