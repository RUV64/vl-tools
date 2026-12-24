import assert from "node:assert/strict";
import test from "node:test";

import { PRESETS } from "../src/presets";

test("пресеты: уникальные id, задан плагин и есть команды", () => {
  const ids = PRESETS.map((preset) => preset.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const preset of PRESETS) {
    assert.ok(preset.plugin.length > 0);
    assert.ok(preset.commands.length > 0);
  }
});

test("есть пресеты для rutypograph-ob и vaultline-obsidian", () => {
  const plugins = PRESETS.map((preset) => preset.plugin);
  assert.ok(plugins.includes("rutypograph-ob"));
  assert.ok(plugins.includes("vaultline-obsidian"));
});
