import assert from 'node:assert/strict';
import test from 'node:test';

import { appendColumn, deleteColumn, deleteLastColumn, deleteRow, hasHeaderRow, insertColumn, insertRow, insertRowAbove, rebuildTable, sortRows, toggleHeaderRow } from '../src/format/table-edit';

const ROWS = [['a', 'b'], ['---', '---'], ['1', '2']];

test('rebuildTable: собирает таблицу и выравнивает ширину', () => {
    assert.equal(rebuildTable(ROWS), '| a | b |\n| --- | --- |\n| 1 | 2 |');
    assert.equal(rebuildTable([['a'], ['---'], ['1', '2']]), '| a |  |\n| --- | --- |\n| 1 | 2 |');
});

test('insertRow: строка данных — после неё', () => {
    assert.equal(
        rebuildTable(insertRow(ROWS, 2)),
        '| a | b |\n| --- | --- |\n| 1 | 2 |\n|  |  |',
    );
});

test('insertRow: курсор в заголовке — вставка под разделителем', () => {
    assert.equal(
        rebuildTable(insertRow(ROWS, 0)),
        '| a | b |\n| --- | --- |\n|  |  |\n| 1 | 2 |',
    );
});

test('deleteRow: удаляет строку данных', () => {
    assert.equal(rebuildTable(deleteRow(ROWS, 2)), '| a | b |\n| --- | --- |');
});

test('deleteRow: заголовок/разделитель не трогает', () => {
    assert.deepEqual(deleteRow(ROWS, 0), ROWS);
    assert.deepEqual(deleteRow(ROWS, 1), ROWS);
});

test('insertRowAbove: вставляет перед строкой данных', () => {
    assert.equal(
        rebuildTable(insertRowAbove(ROWS, 2)),
        '| a | b |\n| --- | --- |\n|  |  |\n| 1 | 2 |',
    );
});

test('insertColumn: на заданную позицию', () => {
    assert.equal(
        rebuildTable(insertColumn(ROWS, 0)),
        '|  | a | b |\n| --- | --- | --- |\n|  | 1 | 2 |',
    );
    assert.equal(
        rebuildTable(insertColumn(ROWS, 1)),
        '| a |  | b |\n| --- | --- | --- |\n| 1 |  | 2 |',
    );
});

test('deleteColumn: по индексу', () => {
    assert.equal(rebuildTable(deleteColumn(ROWS, 0)), '| b |\n| --- |\n| 2 |');
});

test('appendColumn: добавляет пустой столбец справа', () => {
    assert.equal(
        rebuildTable(appendColumn(ROWS)),
        '| a | b |  |\n| --- | --- | --- |\n| 1 | 2 |  |',
    );
});

test('deleteLastColumn: удаляет последний столбец', () => {
    assert.equal(rebuildTable(deleteLastColumn(ROWS)), '| a |\n| --- |\n| 1 |');
});

test('deleteLastColumn: единственный столбец не удаляет', () => {
    const single = [['a'], ['---']];
    assert.deepEqual(deleteLastColumn(single), single);
});

test('sortRows: сортирует данные по столбцу, заголовок/разделитель сверху', () => {
    const rows = [['имя', 'n'], ['---', '---'], ['в', '2'], ['а', '10'], ['б', '1']];
    const sorted = sortRows(rows, 0, 1);
    assert.deepEqual(sorted.map((row) => row[0]), ['имя', '---', 'а', 'б', 'в']);
});

test('sortRows: числовая колонка — численно', () => {
    const rows = [['n'], ['---'], ['10'], ['2'], ['1']];
    const sorted = sortRows(rows, 0, 1);
    assert.deepEqual(sorted.map((row) => row[0]), ['n', '---', '1', '2', '10']);
});

test('sortRows: одна строка данных — без изменений', () => {
    const rows = [['a'], ['---'], ['1']];
    assert.deepEqual(sortRows(rows, 0, 1), rows);
});

test('hasHeaderRow', () => {
    assert.equal(hasHeaderRow([['a'], ['---'], ['1']]), true);
    assert.equal(hasHeaderRow([[''], ['---'], ['1']]), false);
});

test('toggleHeaderRow: убирает и возвращает шапку', () => {
    const rows = [['a', 'b'], ['---', '---'], ['1', '2']];
    const noHeader = toggleHeaderRow(rows);
    assert.equal(rebuildTable(noHeader), '|  |  |\n| --- | --- |\n| a | b |\n| 1 | 2 |');
    assert.equal(rebuildTable(toggleHeaderRow(noHeader)), '| a | b |\n| --- | --- |\n| 1 | 2 |');
});
