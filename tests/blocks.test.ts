import assert from 'node:assert/strict';
import test from 'node:test';

import {
    calloutBlock,
    codeBlock,
    dateStamp,
    emptyTable,
    footnote,
    horizontalRule,
    image,
    link,
    mathBlock,
    timeStamp,
} from '../src/format/blocks';

test('horizontalRule', () => {
    assert.equal(horizontalRule(), '\n---\n');
});

test('codeBlock: с языком и без', () => {
    assert.equal(codeBlock('const a = 1;'), '```\nconst a = 1;\n```');
    assert.equal(codeBlock('x', 'js'), '```js\nx\n```');
});

test('footnote', () => {
    assert.equal(footnote(), '[^1]');
});

test('link: с выделением и плейсхолдером', () => {
    assert.equal(link('текст'), '[текст](url)');
    assert.equal(link(''), '[текст](url)');
});

test('image: с подписью и плейсхолдером', () => {
    assert.equal(image('лого'), '![лого](url)');
    assert.equal(image(''), '![alt](url)');
});

test('dateStamp: формат YYYY-MM-DD', () => {
    assert.equal(dateStamp(new Date(2026, 11, 27)), '2026-12-27');
    assert.equal(dateStamp(new Date(2026, 0, 5)), '2026-01-05');
});

test('mathBlock: блок формулы с содержимым', () => {
    assert.equal(mathBlock('a^2'), '$$\na^2\n$$');
    assert.equal(mathBlock(''), '$$\n\n$$');
});

test('timeStamp: формат HH:MM', () => {
    assert.equal(timeStamp(new Date(2026, 0, 1, 9, 5)), '09:05');
    assert.equal(timeStamp(new Date(2026, 0, 1, 23, 59)), '23:59');
});

test('emptyTable: пустая таблица заданного размера', () => {
    assert.equal(emptyTable(2, 2), '|  |  |\n| --- | --- |\n|  |  |\n|  |  |');
    assert.equal(emptyTable(1, 0), '|  |\n| --- |');
});

test('calloutBlock: выноска с содержимым', () => {
    assert.equal(calloutBlock('Заголовок\nтекст'), '> [!note] Заголовок\n> текст');
    assert.equal(calloutBlock(''), '> [!note] ');
});
