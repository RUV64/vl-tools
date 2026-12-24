import assert from 'node:assert/strict';
import test from 'node:test';

import { escapeAttr, parseReviews, unwrapReviews, wrapReview } from '../src/review';

test('wrapReview оборачивает фрагмент в span.vl-review', () => {
    const html = wrapReview('термин', { author: 'Юрий', note: 'уточнить', mode: 'inline' });
    assert.equal(
        html,
        '<span class="vl-review" data-author="Юрий" data-note="уточнить">термин</span>',
    );
});

test('wrapReview добавляет data-mode для показа на полях', () => {
    const html = wrapReview('x', { author: 'A', note: 'n', mode: 'margin' });
    assert.match(html, /data-mode="margin"/);
});

test('escapeAttr экранирует кавычки и переводы строк', () => {
    assert.equal(escapeAttr('a"b\nc'), 'a&quot;b&#10;c');
    assert.equal(escapeAttr('<&>'), '&lt;&amp;&gt;');
});

test('parseReviews извлекает автора, примечание, режим и границы', () => {
    const inner = 'уточнить "цитату"';
    const text = `до ${wrapReview('фрагмент', { author: 'Юрий', note: inner, mode: 'margin' })} после`;
    const notes = parseReviews(text);

    assert.equal(notes.length, 1);
    assert.equal(notes[0].author, 'Юрий');
    assert.equal(notes[0].note, inner);
    assert.equal(notes[0].mode, 'margin');
    assert.equal(notes[0].inner, 'фрагмент');
    assert.equal(
        text.slice(notes[0].start, notes[0].end),
        wrapReview('фрагмент', { author: 'Юрий', note: inner, mode: 'margin' }),
    );
});

test('parseReviews находит несколько примечаний', () => {
    const text = `${wrapReview('a', { author: 'A', note: '1', mode: 'inline' })} и ${wrapReview('b', { author: 'B', note: '2', mode: 'inline' })}`;
    assert.equal(parseReviews(text).length, 2);
});

test('parseReviews игнорирует чужие span', () => {
    assert.equal(parseReviews('<span class="other">x</span>').length, 0);
});

test('unwrapReviews снимает обёртки и сохраняет текст', () => {
    const text = `до ${wrapReview('фрагмент', { author: 'A', note: 'n', mode: 'inline' })} после`;
    assert.equal(unwrapReviews(text), 'до фрагмент после');
});

test('wrap → unwrap образуют пару', () => {
    const inner = 'исходный текст';
    const wrapped = wrapReview(inner, { author: 'Юрий', note: 'замечание', mode: 'inline' });
    assert.equal(unwrapReviews(wrapped), inner);
});

test('parseReviews/unwrapReviews не трогают текст без примечаний', () => {
    assert.equal(parseReviews('обычный текст').length, 0);
    assert.equal(unwrapReviews('обычный текст'), 'обычный текст');
});
