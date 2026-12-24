import assert from "node:assert/strict";
import test from "node:test";

import { applyFavorites, parseStringList } from "../src/util";

test("parseStringList: массив → непустые строки", () => {
  assert.deepEqual(parseStringList(["a", "", "b"]), ["a", "b"]);
});

test("parseStringList: не массив → пусто", () => {
  assert.deepEqual(parseStringList(null), []);
  assert.deepEqual(parseStringList("x"), []);
  assert.deepEqual(parseStringList({ 0: "a" }), []);
});

test("applyFavorites: режим «только избранное»", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(applyFavorites(items, ["b"], false), items);
  assert.deepEqual(applyFavorites(items, ["b"], true), [{ id: "b" }]);
  assert.deepEqual(applyFavorites(items, [], true), []);
});
