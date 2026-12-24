import assert from 'node:assert/strict';
import test from 'node:test';

import {
    activeWrapIds,
    allInsertables,
    applyInsertable,
    customSymbolInsertables,
    filterByCategory,
    filterEnabledCategories,
    filterInsertables,
    isWrapped,
    parseCustomSymbols,
    previewText,
    slugify,
    symbolInsertables,
} from '../src/catalog';

test('в каталоге уникальные идентификаторы', () => {
    const ids = allInsertables().map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length);
});

test('в каталоге есть спецсимволы, инлайн и блоки', () => {
    const categories = new Set(allInsertables().map((item) => item.category));
    assert.ok(categories.has('Спецсимволы'));
    assert.ok(categories.has('Инлайн'));
    assert.ok(categories.has('Блоки'));
});

test('applyInsertable оборачивает выделение и ставит курсор внутри', () => {
    const bold = allInsertables().find((item) => item.id === 'bold')!;
    assert.deepEqual(applyInsertable(bold, 'текст'), { text: '**текст**', cursorOffset: 2 });
});

test('applyInsertable подставляет курсор в шаблон', () => {
    const fence = allInsertables().find((item) => item.id === 'code-fence')!;
    const { text, cursorOffset } = applyInsertable(fence, '');
    assert.equal(text, '\n```\n\n```\n');
    assert.equal(text.slice(0, cursorOffset), '\n```\n');
});

test('filterInsertables ищет по метке и категории', () => {
    assert.ok(filterInsertables('жирн').some((item) => item.id === 'bold'));
    assert.ok(filterInsertables('блок').some((item) => item.id === 'code-fence'));
    assert.equal(filterInsertables('нет-такого').length, 0);
});

test('slugify: кириллица → стабильный ASCII-слаг', () => {
    assert.equal(slugify('Спецсимволы'), 'specsimvoly');
    assert.equal(slugify('Директивы'), 'direktivy');
    assert.equal(slugify('Сниппеты'), 'snippety');
    assert.equal(slugify('symbol:line-break'), 'symbol-line-break');
    assert.equal(slugify('Frontmatter'), 'frontmatter');
});

test('previewText: подставляет пример и сворачивает строки', () => {
    const bold = allInsertables().find((item) => item.id === 'bold')!;
    assert.equal(previewText(bold, 'текст'), '**текст**');
    assert.equal(previewText(bold, ''), '**текст**');

    const fence = allInsertables().find((item) => item.id === 'code-fence')!;
    assert.equal(previewText(fence, ''), '⏎```⏎⏎```⏎');
});

test('previewText: обрезает длинное значение', () => {
    const item = { id: 'x', category: 'c', label: 'x', kind: 'block' as const, template: 'a'.repeat(100) };
    const out = previewText(item, '', 10);
    assert.equal(out.length, 10);
    assert.ok(out.endsWith('…'));
});

test('filterByCategory: фильтрует по категории', () => {
    const all = allInsertables();
    const inline = filterByCategory(all, 'Инлайн');
    assert.ok(inline.length > 0 && inline.every((item) => item.category === 'Инлайн'));
    assert.equal(filterByCategory(all, '').length, all.length);
});

test('isWrapped и activeWrapIds: выделение внутри **…** (без ложного *…*)', () => {
    const text = '**текст**';
    assert.equal(isWrapped(text, 2, 7, '**', '**'), true);
    assert.equal(isWrapped(text, 0, 7, '**', '**'), false);

    const ids = activeWrapIds(allInsertables(), text, 2, 7);
    assert.ok(ids.includes('bold'));
    assert.ok(!ids.includes('italic'));
});

test('symbolInsertables: формат html/unicode', () => {
    const html = symbolInsertables('html').find((item) => item.id === 'symbol:nbsp')!;
    assert.equal(html.template, '&nbsp;');
    const uni = symbolInsertables('unicode').find((item) => item.id === 'symbol:nbsp')!;
    assert.equal(uni.template, '\u00A0');
});

test('filterEnabledCategories: пусто → все, иначе только включённые', () => {
    const items = allInsertables();
    assert.equal(filterEnabledCategories(items, []).length, items.length);
    const only = filterEnabledCategories(items, ['Инлайн']);
    assert.ok(only.length > 0 && only.every((item) => item.category === 'Инлайн'));
});

test('parseCustomSymbols и customSymbolInsertables', () => {
    const parsed = parseCustomSymbols([{ id: 'c1', label: 'Символ', text: '★' }, { text: '' }, 5]);
    assert.deepEqual(parsed, [{ id: 'c1', label: 'Символ', text: '★' }]);
    const insertables = customSymbolInsertables(parsed);
    assert.equal(insertables[0].category, 'Свои символы');
    assert.equal(insertables[0].template, '★');
});
