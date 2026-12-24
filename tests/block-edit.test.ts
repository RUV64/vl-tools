import assert from "node:assert/strict";
import test from "node:test";

import { applyBlockEdits, planBlockEdits, splitBlocks } from "../src/block-edit";
import { typographer } from "../src/normalize";

test("splitBlocks: блоки и их границы", () => {
  const blocks = splitBlocks("a\n\nb");
  assert.deepEqual(blocks, [
    { text: "a", start: 0, end: 1 },
    { text: "b", start: 3, end: 4 },
  ]);
});

test("splitBlocks: многострочный блок и несколько пустых строк", () => {
  const blocks = splitBlocks("a1\na2\n\n\nb");
  assert.deepEqual(
    blocks.map((b) => b.text),
    ["a1\na2", "b"]
  );
  assert.equal(blocks[0].start, 0);
  assert.equal(blocks[0].end, 5);
});

test("splitBlocks: пустой исходник → нет блоков", () => {
  assert.deepEqual(splitBlocks(""), []);
  assert.deepEqual(splitBlocks("\n\n"), []);
});

test("planBlockEdits: правка только для изменившихся блоков", () => {
  const source = "keep me\n\nchange me";
  const edits = planBlockEdits(source, (b) => (b === "change me" ? "CHANGED" : b));
  assert.deepEqual(edits, [{ start: 9, end: 18, text: "CHANGED" }]);
});

test("applyBlockEdits: неизменённые блоки остаются как есть", () => {
  const source = "keep me\n\nchange me";
  const edits = planBlockEdits(source, (b) => (b === "change me" ? "CHANGED" : b));
  assert.equal(applyBlockEdits(source, edits), "keep me\n\nCHANGED");
});

test("applyBlockEdits: несколько правок применяются от конца к началу", () => {
  const source = "a\n\nb\n\nc";
  const edits = planBlockEdits(source, (b) => b.toUpperCase());
  assert.deepEqual(edits.map((e) => e.text), ["A", "B", "C"]);
  assert.equal(applyBlockEdits(source, edits), "A\n\nB\n\nC");
});

test("applyBlockEdits: тождественное преобразование не меняет байты", () => {
  const source = "раз\n\nдва\n\n\nтри\n";
  assert.equal(applyBlockEdits(source, planBlockEdits(source, (b) => b)), source);
  assert.deepEqual(planBlockEdits(source, (b) => b), []);
});

test("applyBlockEdits: идемпотентно (повтор не даёт новых правок)", () => {
  const source = "текст  \n\n\nконец...";
  const once = applyBlockEdits(source, planBlockEdits(source, (b) => b.trimEnd()));
  assert.equal(applyBlockEdits(once, planBlockEdits(once, (b) => b.trimEnd())), once);
});

test("блочная типографская чистка меняет только изменённые блоки", () => {
  const source = "«уже» ок\n\n\"нет\"  \n\nт...";
  const out = applyBlockEdits(source, planBlockEdits(source, typographer));
  assert.equal(out, "«уже» ок\n\n«нет»\n\nт…");
});
