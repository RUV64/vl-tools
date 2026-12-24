import assert from "node:assert/strict";
import test from "node:test";

import { describeFence, vlMarkdownApiFrom } from "../src/vl-markdown";

test("vlMarkdownApiFrom: находит API и возвращает null без него", () => {
  const api = { version: "1", parseFences: () => [], fenceAt: () => null };
  assert.equal(vlMarkdownApiFrom({ plugins: { "vl-markdown": { api } } }), api);
  assert.equal(vlMarkdownApiFrom({ plugins: {} }), null);
  assert.equal(vlMarkdownApiFrom(undefined), null);
});

test("describeFence: класс, arg и строки", () => {
  assert.equal(
    describeFence({ startLine: 2, endLine: 4, node: { info: { classes: ["note"], arg: "Заголовок" } } }),
    "{note} Заголовок — строки 3–5"
  );
  assert.equal(
    describeFence({ startLine: 0, endLine: 0, node: { info: { classes: [], arg: "" } } }),
    "фенс — строки 1–1"
  );
});
