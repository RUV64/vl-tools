import assert from "node:assert/strict";
import test from "node:test";

import { parsePortable, serializePortable } from "../src/portable";

test("serialize → parse обратимы", () => {
  const parsed = parsePortable(
    serializePortable({
      snippets: [{ id: "s1", name: "N", body: "b" }],
      externalCommands: [{ id: "p:c", label: "L" }],
      favorites: ["insert:bold"],
      categoryOrder: ["Инлайн"],
    })
  );
  assert.deepEqual(parsed, {
    snippets: [{ id: "s1", name: "N", body: "b" }],
    externalCommands: [{ id: "p:c", label: "L", category: undefined, icon: undefined }],
    favorites: ["insert:bold"],
    categoryOrder: ["Инлайн"],
  });
});

test("parsePortable: битый JSON → null", () => {
  assert.equal(parsePortable("{oops"), null);
});
