import assert from 'node:assert/strict';
import test from 'node:test';

import type { ToolbarAction } from '../src/toolbar-action';
import { ICON_SETS, resolveActionIcon, setActiveIconSet } from '../src/toolbar/icon-sets';

function action(icon?: string): ToolbarAction {
    return { id: 'a', category: 'X', label: 'A', icon, run: () => { /* noop */ } };
}

test('наборы: уникальные id, есть базовый', () => {
    const ids = ICON_SETS.map((set) => set.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.includes('default'));
});

test('resolveActionIcon: базовый набор сохраняет иконку', () => {
    setActiveIconSet('default');
    assert.equal(resolveActionIcon(action('bold')), 'bold');
    assert.equal(resolveActionIcon(action()), 'dot');
});

test('resolveActionIcon: набор переопределяет имя', () => {
    setActiveIconSet('geometric');
    assert.equal(resolveActionIcon(action('bold')), 'vlt-bold');
    assert.equal(resolveActionIcon(action('strikethrough')), 'vlt-strike');
});

test('setActiveIconSet: неизвестный id — без переопределений', () => {
    setActiveIconSet('нет-такого');
    assert.equal(resolveActionIcon(action('bold')), 'bold');
});
