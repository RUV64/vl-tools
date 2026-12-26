import assert from 'node:assert/strict';
import test from 'node:test';

import { appendColumn, deleteLastColumn, deleteRow, insertRow, rebuildTable } from '../src/format/table-edit';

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
