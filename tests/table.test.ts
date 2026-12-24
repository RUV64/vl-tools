import assert from 'node:assert/strict';
import test from 'node:test';

import { buildTable, parseCells, surroundWithBlankLines, tableToLines } from '../src/table';

test('parseCells trims lines and drops blanks', () => {
    assert.deepEqual(parseCells(' a \n\n b\n  \nc'), ['a', 'b', 'c']);
});

test('parseCells handles CRLF', () => {
    assert.deepEqual(parseCells('a\r\nb\r\nc'), ['a', 'b', 'c']);
});

test('parseCells splits by a comma separator', () => {
    assert.deepEqual(parseCells('a, b, c', ','), ['a', 'b', 'c']);
});

test('parseCells keeps quoted values whole when splitting', () => {
    assert.deepEqual(parseCells('a, "b, c", d', ','), ['a', 'b, c', 'd']);
});

test('parseCells unescapes doubled quotes', () => {
    assert.deepEqual(parseCells('"a ""b""", c', ','), ['a "b"', 'c']);
});

test('parseCells supports semicolon, tab and custom separators', () => {
    assert.deepEqual(parseCells('a;b;c', ';'), ['a', 'b', 'c']);
    assert.deepEqual(parseCells('a\tb\tc', '\t'), ['a', 'b', 'c']);
    assert.deepEqual(parseCells('a|b|c', '|'), ['a', 'b', 'c']);
});

test('parseCells drops empty values', () => {
    assert.deepEqual(parseCells('a,,b', ','), ['a', 'b']);
});

test('parseCells treats an empty separator like a paragraph mark', () => {
    assert.deepEqual(parseCells('a\nb', ''), ['a', 'b']);
});

test('buildTable fills left-to-right, top-to-bottom with header', () => {
    const table = buildTable(['h1', 'h2', 'a', 'b', 'c', 'd'], {
        columns: 2,
        hasHeader: true,
    });
    assert.equal(
        table,
        ['| h1 | h2 |', '| --- | --- |', '| a | b |', '| c | d |'].join('\n'),
    );
});

test('buildTable without header inserts an empty header row', () => {
    const table = buildTable(['a', 'b', 'c'], { columns: 2, hasHeader: false });
    assert.equal(
        table,
        ['|  |  |', '| --- | --- |', '| a | b |', '| c |  |'].join('\n'),
    );
});

test('buildTable pads the last row with empty cells', () => {
    const table = buildTable(['a', 'b', 'c', 'd', 'e'], { columns: 3, hasHeader: false });
    assert.equal(
        table,
        [
            '|  |  |  |',
            '| --- | --- | --- |',
            '| a | b | c |',
            '| d | e |  |',
        ].join('\n'),
    );
});

test('buildTable escapes pipe characters', () => {
    const table = buildTable(['a|b'], { columns: 1, hasHeader: false });
    assert.equal(table, ['|  |', '| --- |', '| a\\|b |'].join('\n'));
});

test('buildTable always emits at least one column', () => {
    const table = buildTable(['a'], { columns: 0, hasHeader: false });
    assert.equal(table, ['|  |', '| --- |', '| a |'].join('\n'));
});

test('tableToLines reads a table with a header left-to-right, top-to-bottom', () => {
    const table = [
        '| Name | Age |',
        '| --- | --- |',
        '| Ann | 30 |',
        '| Bob | 25 |',
    ].join('\n');
    assert.deepEqual(tableToLines(table), ['Name', 'Age', 'Ann', '30', 'Bob', '25']);
});

test('tableToLines preserves empty cells inside the table', () => {
    const table = ['| a |  | c |', '| --- | --- | --- |'].join('\n');
    assert.deepEqual(tableToLines(table), ['a', '', 'c']);
});

test('tableToLines unescapes pipe characters', () => {
    const table = ['| a\\|b | c |', '| --- | --- |'].join('\n');
    assert.deepEqual(tableToLines(table), ['a|b', 'c']);
});

test('tableToLines ignores surrounding non-table lines', () => {
    const table = ['до', '| a | b |', '| --- | --- |', '| c | d |', 'после'].join('\n');
    assert.deepEqual(tableToLines(table), ['a', 'b', 'c', 'd']);
});

test('round-trip without headers restores the original lines', () => {
    const lines = ['a', 'b', 'c', 'd'];
    const table = buildTable(lines, { columns: 2, hasHeader: false });
    assert.deepEqual(tableToLines(table), lines);
});

test('round-trip with headers restores the original lines', () => {
    const lines = ['h1', 'h2', 'a', 'b', 'c'];
    const table = buildTable(lines, { columns: 2, hasHeader: true });
    assert.deepEqual(tableToLines(table), lines);
});

test('round-trip drops padding added to the last row', () => {
    const lines = ['a', 'b', 'c'];
    const table = buildTable(lines, { columns: 2, hasHeader: false });
    assert.deepEqual(tableToLines(table), lines);
});

test('surroundWithBlankLines adds a blank line before and after', () => {
    assert.equal(surroundWithBlankLines('X'), '\nX\n');
});

test('tableToLines handles a table wrapped in blank lines', () => {
    const lines = ['a', 'b', 'c', 'd'];
    const wrapped = surroundWithBlankLines(buildTable(lines, { columns: 2, hasHeader: false }));
    assert.deepEqual(tableToLines(wrapped), lines);
});

test('round-trip keeps quoted values from a comma-separated input', () => {
    const cells = parseCells('a, "b, c", d, e', ',');
    const table = buildTable(cells, { columns: 2, hasHeader: false });
    assert.deepEqual(tableToLines(table), ['a', 'b, c', 'd', 'e']);
});
