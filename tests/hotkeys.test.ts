import assert from 'node:assert/strict';
import test from 'node:test';

import { parseShortcut } from '../src/integration/hotkeys';

test('parseShortcut: модификаторы и клавиша', () => {
    assert.deepEqual(parseShortcut('Mod+B'), { modifiers: ['Mod'], key: 'b' });
    assert.deepEqual(parseShortcut('Mod+Shift+T'), { modifiers: ['Mod', 'Shift'], key: 't' });
    assert.deepEqual(parseShortcut('Ctrl+Alt+Delete'), { modifiers: ['Ctrl', 'Alt'], key: 'delete' });
});

test('parseShortcut: псевдонимы и регистр', () => {
    assert.deepEqual(parseShortcut('cmd+b'), { modifiers: ['Meta'], key: 'b' });
    assert.deepEqual(parseShortcut('option+shift+f'), { modifiers: ['Alt', 'Shift'], key: 'f' });
});

test('parseShortcut: без модификаторов', () => {
    assert.deepEqual(parseShortcut('F5'), { modifiers: [], key: 'f5' });
});
