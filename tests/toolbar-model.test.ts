import assert from 'node:assert/strict';
import test from 'node:test';

import type { ToolbarAction } from '../src/toolbar-action';
import { filterByTab, groupActions, matchesQuery, organizeActions } from '../src/toolbar/model';

function action(id: string, category: string, label = id, hint?: string): ToolbarAction {
    return { id, category, label, hint, run: () => { /* noop */ } };
}

const BASE_OPTIONS = {
    groupOrder: [],
    hiddenGroups: [],
    hiddenActions: [],
    actionOrder: [],
    favorites: [],
    onlyFavorites: false,
    recent: [],
    showRecent: false,
    recentTitle: 'Недавние',
};

test('organizeActions: сортирует по порядку групп', () => {
    const actions = [action('a', 'B'), action('b', 'A')];
    const sorted = organizeActions(actions, { ...BASE_OPTIONS, groupOrder: ['A', 'B'] });
    assert.deepEqual(sorted.map((a) => a.id), ['b', 'a']);
});

test('organizeActions: скрывает группы', () => {
    const actions = [action('a', 'A'), action('b', 'B')];
    const visible = organizeActions(actions, { ...BASE_OPTIONS, hiddenGroups: ['B'] });
    assert.deepEqual(visible.map((a) => a.id), ['a']);
});

test('organizeActions: скрывает отдельные действия по id', () => {
    const actions = [action('a', 'A'), action('b', 'A')];
    const visible = organizeActions(actions, { ...BASE_OPTIONS, hiddenActions: ['b'] });
    assert.deepEqual(visible.map((a) => a.id), ['a']);
});

test('organizeActions: порядок отдельных действий внутри группы', () => {
    const actions = [action('a', 'A'), action('b', 'A'), action('c', 'A')];
    const sorted = organizeActions(actions, { ...BASE_OPTIONS, actionOrder: ['c', 'a'] });
    assert.deepEqual(sorted.map((a) => a.id), ['c', 'a', 'b']);
});

test('filterByTab: оставляет действия вкладки', () => {
    const actions: ToolbarAction[] = [
        { id: 'a', category: 'X', tab: 'main', label: 'a', run: () => {} },
        { id: 'b', category: 'X', tab: 'insert', label: 'b', run: () => {} },
        { id: 'c', category: 'X', label: 'c', run: () => {} },
    ];
    assert.deepEqual(filterByTab(actions, 'main').map((a) => a.id), ['a']);
    assert.deepEqual(filterByTab(actions, 'insert').map((a) => a.id), ['b', 'c']);
});

test('organizeActions: режим «только избранное»', () => {
    const actions = [action('a', 'A'), action('b', 'A')];
    const visible = organizeActions(actions, { ...BASE_OPTIONS, favorites: ['b'], onlyFavorites: true });
    assert.deepEqual(visible.map((a) => a.id), ['b']);
});

test('organizeActions: «Недавние» сверху c заголовком', () => {
    const actions = [action('a', 'A'), action('b', 'A')];
    const result = organizeActions(actions, {
        ...BASE_OPTIONS,
        showRecent: true,
        recent: ['b'],
        recentTitle: 'Недавние',
    });
    assert.equal(result[0].id, 'b');
    assert.equal(result[0].category, 'Недавние');
    assert.equal(result.length, 3);
});

test('groupActions: группирует по категории, сохраняя порядок', () => {
    const sections = groupActions([action('a', 'X'), action('b', 'X'), action('c', 'Y')]);
    assert.deepEqual(sections.map((s) => s.title), ['X', 'Y']);
    assert.deepEqual(sections[0].actions.map((a) => a.id), ['a', 'b']);
    assert.deepEqual(sections[1].actions.map((a) => a.id), ['c']);
});

test('matchesQuery: пустой запрос подходит всем', () => {
    assert.equal(matchesQuery(action('a', 'X', 'Метка'), ''), true);
});

test('matchesQuery: ищет по метке, категории и подсказке', () => {
    assert.equal(matchesQuery(action('a', 'X', 'Неразрывный', 'U+00A0'), 'неразрывный'), true);
    assert.equal(matchesQuery(action('a', 'X', 'Метка', 'hint-word'), 'HINT'), true);
    assert.equal(matchesQuery(action('a', 'Категория', 'Метка'), 'категор'), true);
    assert.equal(matchesQuery(action('a', 'X', 'Метка'), 'нет-такого'), false);
});
