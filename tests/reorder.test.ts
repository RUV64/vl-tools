import assert from 'node:assert/strict';
import test from 'node:test';

import { moveItem } from '../src/toolbar/reorder';

test('moveItem: перемещает элемент вперёд и назад', () => {
    assert.deepEqual(moveItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
    assert.deepEqual(moveItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b']);
    assert.deepEqual(moveItem(['a', 'b', 'c'], 1, 1), ['a', 'b', 'c']);
});

test('moveItem: не выходит за границы', () => {
    assert.deepEqual(moveItem(['a', 'b'], -1, 0), ['a', 'b']);
    assert.deepEqual(moveItem(['a', 'b'], 0, 5), ['a', 'b']);
});

test('moveItem: не мутирует исходный список', () => {
    const source = ['a', 'b', 'c'];
    moveItem(source, 0, 2);
    assert.deepEqual(source, ['a', 'b', 'c']);
});
