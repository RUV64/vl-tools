import assert from "node:assert/strict";
import test from "node:test";

import { aliasCommandId, aliasCommandName, LEGACY_ALIASES, validateAliases } from "../src/legacy";

test("таблица алиасов валидна", () => {
  assert.deepEqual(validateAliases(), []);
});

test("id и имена алиасов уникальны и осмысленны", () => {
  const ids = LEGACY_ALIASES.map(aliasCommandId);
  assert.equal(new Set(ids).size, ids.length);
  for (const alias of LEGACY_ALIASES) {
    assert.match(aliasCommandId(alias), /^legacy-[a-z0-9-]+$/);
    assert.ok(aliasCommandName(alias).startsWith(alias.plugin));
  }
});

test("покрыты команды обоих старых плагинов", () => {
  const plugins = new Set(LEGACY_ALIASES.map((alias) => alias.plugin));
  assert.ok(plugins.has("PasteTypo"));
  assert.ok(plugins.has("Text2Table"));
});

test("validateAliases ловит дубликаты и пустые ссылки", () => {
  const errors = validateAliases([
    { plugin: "PasteTypo", legacyId: "x", targetId: "", name: "" },
    { plugin: "PasteTypo", legacyId: "x", targetId: "y", name: "Y" },
  ]);
  assert.ok(errors.length >= 2);
});
