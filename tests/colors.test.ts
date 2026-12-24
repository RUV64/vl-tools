import assert from 'node:assert/strict';
import test from 'node:test';

import { assignAuthorColor, colorForAuthor, DEFAULT_REVIEW_COLOR } from '../src/colors';

test('colorForAuthor детерминирован по имени', () => {
    assert.equal(colorForAuthor('Юрий'), colorForAuthor('Юрий'));
    assert.match(colorForAuthor('Юрий'), /^hsl\(\d+ 65% 45%\)$/);
});

test('пустое имя — цвет по умолчанию', () => {
    assert.equal(colorForAuthor(''), DEFAULT_REVIEW_COLOR);
    assert.equal(colorForAuthor('   '), DEFAULT_REVIEW_COLOR);
});

test('colorForAuthor учитывает переопределения из конфига', () => {
    assert.equal(colorForAuthor('Юрий', { Юрий: '#000000' }), '#000000');
    assert.match(colorForAuthor('Аня', { Юрий: '#000000' }), /^hsl\(/);
});

test('assignAuthorColor назначает из палитры и не перезаписывает', () => {
    const mapping: Record<string, string> = {};
    const first = assignAuthorColor('Юрий', mapping);
    assert.equal(mapping['Юрий'], first);
    assert.equal(assignAuthorColor('Юрий', mapping), first);
    assert.notEqual(assignAuthorColor('Аня', mapping), first);
});

test('assignAuthorColor на пустое имя — пусто', () => {
    const mapping: Record<string, string> = {};
    assert.equal(assignAuthorColor('', mapping), '');
    assert.deepEqual(mapping, {});
});
