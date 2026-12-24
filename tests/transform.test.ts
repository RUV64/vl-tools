import assert from "node:assert/strict";
import test from "node:test";

import { csvToTable, escapeMarkdown, linesToTable, stripVlMarkup, unescapeMarkdown } from "../src/transform";

test("csvToTable: простая таблица", () => {
  assert.equal(
    csvToTable("a,b\nc,d", ",", false),
    "|  |  |\n| --- | --- |\n| a | b |\n| c | d |"
  );
});

test("csvToTable: кавычки и заголовок", () => {
  assert.equal(
    csvToTable('h1,h2\n"a, b",c', ",", true),
    "| h1 | h2 |\n| --- | --- |\n| a, b | c |"
  );
});

test("linesToTable: строки → таблица 2×N", () => {
  assert.equal(linesToTable("a\nb\nc", 2, false), "|  |  |\n| --- | --- |\n| a | b |\n| c |  |");
});

test("escape/unescape обратимы", () => {
  const src = "a*b_c[d]";
  assert.equal(unescapeMarkdown(escapeMarkdown(src)), src);
  assert.equal(escapeMarkdown("*"), "\\*");
});

test("stripVlMarkup убирает метки, блок-ссылки и роли", () => {
  assert.equal(stripVlMarkup("Заголовок {#sec:a .unnumbered}").trim(), "Заголовок");
  assert.equal(stripVlMarkup("текст ^blk-id"), "текст");
  assert.equal(stripVlMarkup("{#fig:logo}"), "");
  assert.equal(stripVlMarkup("{ref}`fig:logo` тут"), "fig:logo тут");
  assert.equal(stripVlMarkup("(sec:a)="), "");
});
