import assert from 'node:assert/strict';
import test from 'node:test';

import { alignTable } from '../src/format/table-align';

const TABLE = '| a | b |\n| --- | --- |\n| 1 | 2 |';

test('alignTable: перезаписывает строку-разделитель', () => {
    assert.equal(
        alignTable(TABLE, 'center'),
        '| a | b |\n| :--: | :--: |\n| 1 | 2 |',
    );
    assert.equal(
        alignTable(TABLE, 'left'),
        '| a | b |\n| :--- | :--- |\n| 1 | 2 |',
    );
    assert.equal(
        alignTable(TABLE, 'right'),
        '| a | b |\n| ---: | ---: |\n| 1 | 2 |',
    );
});

test('alignTable: не-таблица возвращается как есть', () => {
    assert.equal(alignTable('просто текст', 'center'), 'просто текст');
    assert.equal(alignTable('| одна строка |', 'center'), '| одна строка |');
});
