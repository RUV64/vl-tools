import assert from "node:assert/strict";
import test from "node:test";

import { EXTERNAL_CATEGORY, parseExternalCommands } from "../src/external";

test("parseExternalCommands: читает id, label и category", () => {
  const out = parseExternalCommands([
    { id: "rutypograph-ob:apply-typography", label: "Типографика", category: "Правка" },
    { id: "vaultline-obsidian:preset-espd" },
  ]);
  assert.deepEqual(out, [
    { id: "rutypograph-ob:apply-typography", label: "Типографика", category: "Правка", icon: undefined },
    { id: "vaultline-obsidian:preset-espd", label: undefined, category: undefined, icon: undefined },
  ]);
});

test("parseExternalCommands: отбрасывает пустые и не-объекты", () => {
  const out = parseExternalCommands([{ id: "  " }, null, 5, { label: "без id" }, { id: "ok:cmd" }]);
  assert.deepEqual(out, [{ id: "ok:cmd", label: undefined, category: undefined, icon: undefined }]);
});

test("parseExternalCommands: не массив → пусто", () => {
  assert.deepEqual(parseExternalCommands(null), []);
  assert.deepEqual(parseExternalCommands({ id: "x" }), []);
});

test("EXTERNAL_CATEGORY задан", () => {
  assert.equal(EXTERNAL_CATEGORY, "Внешние");
});
