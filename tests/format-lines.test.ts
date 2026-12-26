import assert from 'node:assert/strict';
import test from 'node:test';

import { applyHeading, applyList, indentLines, isHeadingActive, isListActive, isQuoteActive, toggleQuote } from '../src/format/lines';

test('applyHeading: ставит и снимает уровень', () => {
    assert.equal(applyHeading('текст', 2), '## текст');
    assert.equal(applyHeading('## текст', 0), 'текст');
    assert.equal(applyHeading('#### текст', 1), '# текст');
});

test('applyHeading: каждая непустая строка, пустые не трогает', () => {
    assert.equal(applyHeading('a\n\nb', 3), '### a\n\n### b');
});

test('isHeadingActive', () => {
    assert.equal(isHeadingActive('## x', 2), true);
    assert.equal(isHeadingActive('## x', 1), false);
    assert.equal(isHeadingActive('x', 0), true);
    assert.equal(isHeadingActive('## x', 0), false);
});

test('applyList: включает маркированный список', () => {
    assert.equal(applyList('a\nb', 'bullet'), '- a\n- b');
});

test('applyList: выключает, если уже размечено', () => {
    assert.equal(applyList('- a\n- b', 'bullet'), 'a\nb');
});

test('applyList: нумерация с 1', () => {
    assert.equal(applyList('a\nb\nc', 'numbered'), '1. a\n2. b\n3. c');
});

test('applyList: чек-лист', () => {
    assert.equal(applyList('a\nb', 'checklist'), '- [ ] a\n- [ ] b');
});

test('applyList: смена вида списка (маркер заменяется)', () => {
    assert.equal(applyList('- a\n- b', 'numbered'), '1. a\n2. b');
});

test('isListActive', () => {
    assert.equal(isListActive('- a', 'bullet'), true);
    assert.equal(isListActive('1. a', 'numbered'), true);
    assert.equal(isListActive('- [ ] a', 'checklist'), true);
    assert.equal(isListActive('a', 'bullet'), false);
});

test('indentLines: увеличивает и уменьшает отступ', () => {
    assert.equal(indentLines('a\nb', 1), '    a\n    b');
    assert.equal(indentLines('    a\n    b', -1), 'a\nb');
    assert.equal(indentLines('a\n\nb', 1), '    a\n\n    b'); // пустая строка не трогается
});

test('toggleQuote: включает и выключает цитату', () => {
    assert.equal(toggleQuote('a\nb'), '> a\n> b');
    assert.equal(toggleQuote('> a\n> b'), 'a\nb');
});

test('isQuoteActive', () => {
    assert.equal(isQuoteActive('> a'), true);
    assert.equal(isQuoteActive('a'), false);
});
