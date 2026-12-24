import assert from "node:assert/strict";
import test from "node:test";

import { escapeHtml, formatCopy, toInlineCode, toPlainText } from "../src/clipboard";

test("escapeHtml экранирует &, <, >", () => {
  assert.equal(escapeHtml("a & b < c > d"), "a &amp; b &lt; c &gt; d");
});

test("toPlainText: ссылки, картинки, выделения", () => {
  const md = "**жирный** *курс* [ссылка](http://x) ![лого](a.png) `код` ==метка==";
  assert.equal(toPlainText(md), "жирный курс ссылка лого код метка");
});

test("toPlainText: заголовки, цитаты, списки, HTML", () => {
  const md = "# Заголовок\n> цитата\n- пункт\n1. номер\n<span clas=\"x\">html</span>";
  assert.equal(toPlainText(md), "Заголовок\nцитата\nпункт\nномер\nhtml");
});

test("toPlainText: код-блок сохраняет содержимое без фенсов", () => {
  const md = "текст\n```js\nconst a = 1;\n```\nдальше";
  assert.equal(toPlainText(md), "текст\nconst a = 1;\nдальше");
});

test("toPlainText: снимает VL-разметку", () => {
  assert.equal(toPlainText("{ref}`fig:logo` и {#tbl:1}"), "fig:logo и");
});

test("toInlineCode подбирает обрамление под кавычки в тексте", () => {
  assert.equal(toInlineCode("код"), "`код`");
  assert.equal(toInlineCode("a `b` c"), "``a `b` c``");
  // Кавычка на краю — отделяем пробелами с обеих сторон (CommonMark их снимает).
  assert.equal(toInlineCode("`старт"), "`` `старт ``");
});

test("formatCopy: markdown не меняет текст", () => {
  assert.equal(formatCopy("**x**", "markdown"), "**x**");
  assert.equal(formatCopy("**x**", "plain"), "x");
  assert.equal(formatCopy("<x>", "html"), "&lt;x&gt;");
  assert.equal(formatCopy("x", "inline-code"), "`x`");
});
