import assert from 'node:assert/strict';
import test from 'node:test';

import { INLINE_MARKS, isInlineActive, toggleInline, type InlineMark } from '../src/format/inline';
import { toLowerCase, toSentenceCase, toTitleCase, toUpperCase } from '../src/format/case';

const mark = (id: string): InlineMark => INLINE_MARKS.find((m) => m.id === id)!;

test('у всех маркеров уникальные id и непустое обрамление', () => {
    const ids = INLINE_MARKS.map((m) => m.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const m of INLINE_MARKS) {
        assert.ok(m.open.length > 0 && m.close.length > 0, m.id);
    }
});

test('isInlineActive: обёрнуто тем же маркером', () => {
    assert.equal(isInlineActive('**жирный**', mark('bold')), true);
    assert.equal(isInlineActive('жирный', mark('bold')), false);
    assert.equal(isInlineActive('*л*', mark('italic')), true);
});

test('toggleInline: оборачивает и снимает', () => {
    assert.equal(toggleInline('текст', mark('bold')), '**текст**');
    assert.equal(toggleInline('**текст**', mark('bold')), 'текст');
});

test('toggleInline: разное открытие/закрытие (надстрочный)', () => {
    assert.equal(toggleInline('x', mark('superscript')), '<sup>x</sup>');
    assert.equal(toggleInline('<sup>x</sup>', mark('superscript')), 'x');
});

test('toUpperCase / toLowerCase', () => {
    assert.equal(toUpperCase('Привет мир'), 'ПРИВЕТ МИР');
    assert.equal(toLowerCase('ПРИВЕТ МИР'), 'привет мир');
});

test('toTitleCase: каждое слово с большой буквы', () => {
    assert.equal(toTitleCase('привет мир'), 'Привет Мир');
    assert.equal(toTitleCase('HELLO world'), 'Hello World');
});

test('toSentenceCase: предложения с большой буквы', () => {
    assert.equal(toSentenceCase('привет мир. как дела?'), 'Привет мир. Как дела?');
    assert.equal(toSentenceCase('HELLO. WORLD!'), 'Hello. World!');
});
