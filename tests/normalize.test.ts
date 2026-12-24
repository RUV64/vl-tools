import assert from "node:assert/strict";
import test from "node:test";

import { normalizeSpaces, smartDashes, smartQuotes, typographer } from "../src/normalize";

test("smartQuotes: прямые кавычки → «ёлочки»", () => {
  assert.equal(smartQuotes('он сказал "привет" и ушёл'), "он сказал «привет» и ушёл");
});

test("smartDashes: тире и многоточие", () => {
  assert.equal(smartDashes("а---б"), "а—б");
  assert.equal(smartDashes("а--б"), "а–б");
  assert.equal(smartDashes("и т..."), "и т…");
});

test("normalizeSpaces: хвостовые пробелы и пустые строки", () => {
  assert.equal(normalizeSpaces("а  \n\n\n\nб"), "а\n\nб");
  assert.equal(normalizeSpaces("\n\nтекст"), "текст");
});

test("typographer: всё вместе", () => {
  assert.equal(typographer('"текст"  \n\n\n\nконец...'), "«текст»\n\nконец…");
});
