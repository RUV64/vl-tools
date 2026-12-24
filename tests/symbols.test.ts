import assert from 'node:assert/strict';
import test from 'node:test';

import {
    availableFormats,
    cleanupSpecialSymbols,
    defaultFormat,
    findSymbol,
    insertText,
    SPECIAL_SYMBOLS,
    wrapNoBreak,
} from '../src/symbols';

test('у всех символов уникальные идентификаторы', () => {
    const ids = SPECIAL_SYMBOLS.map((symbol) => symbol.id);
    assert.equal(new Set(ids).size, ids.length);
});

test('у каждого символа есть непустая HTML-запись', () => {
    for (const symbol of SPECIAL_SYMBOLS) {
        assert.ok(symbol.html.length > 0, symbol.id);
    }
});

test('разрыв страницы доступен только в HTML', () => {
    const pageBreak = findSymbol('page-break');
    assert.ok(pageBreak);
    assert.deepEqual(availableFormats(pageBreak), ['html']);
    assert.equal(defaultFormat(pageBreak), 'html');
    assert.equal(insertText(pageBreak, 'unicode'), pageBreak.html);
});

test('для символов с Unicode форматом по умолчанию выбран Unicode', () => {
    for (const symbol of SPECIAL_SYMBOLS) {
        if (symbol.unicode === undefined) continue;
        assert.deepEqual(availableFormats(symbol), ['unicode', 'html']);
        assert.equal(defaultFormat(symbol), 'unicode');
        assert.equal(insertText(symbol, 'unicode'), symbol.unicode);
    }
});

test('insertText возвращает HTML-запись для формата html', () => {
    const nbsp = findSymbol('nbsp');
    assert.ok(nbsp);
    assert.equal(insertText(nbsp, 'html'), '&nbsp;');
    assert.equal(insertText(nbsp, 'unicode'), '\u00A0');
});

test('коды Unicode соответствуют заявленным', () => {
    assert.equal(insertText(findSymbol('line-break')!, 'unicode'), '\n');
    assert.equal(insertText(findSymbol('nbsp')!, 'unicode'), '\u00A0');
    assert.equal(insertText(findSymbol('nb-hyphen')!, 'unicode'), '\u2011');
    assert.equal(insertText(findSymbol('soft-hyphen')!, 'unicode'), '\u00AD');
    assert.equal(insertText(findSymbol('nnbsp')!, 'unicode'), '\u202F');
    assert.equal(insertText(findSymbol('word-joiner')!, 'unicode'), '\u2060');
});

test('HTML-записи соответствуют заявленным', () => {
    assert.equal(insertText(findSymbol('line-break')!, 'html'), '<br>');
    assert.equal(insertText(findSymbol('nbsp')!, 'html'), '&nbsp;');
    assert.equal(insertText(findSymbol('nb-hyphen')!, 'html'), '&#8209;');
    assert.equal(insertText(findSymbol('soft-hyphen')!, 'html'), '&shy;');
    assert.equal(insertText(findSymbol('nnbsp')!, 'html'), '&#8239;');
    assert.equal(insertText(findSymbol('word-joiner')!, 'html'), '&NoBreak;');
});

test('findSymbol находит по id и не находит неизвестный', () => {
    assert.equal(findSymbol('nbsp')?.id, 'nbsp');
    assert.equal(findSymbol('nope'), undefined);
});

test('cleanupSpecialSymbols заменяет неразрывные пробелы обычными', () => {
    assert.equal(cleanupSpecialSymbols('a\u00A0b\u202Fc'), 'a b c');
});

test('cleanupSpecialSymbols заменяет неразрывный перенос дефисом', () => {
    assert.equal(cleanupSpecialSymbols('a\u2011b'), 'a-b');
});

test('cleanupSpecialSymbols удаляет невидимые служебные знаки', () => {
    assert.equal(cleanupSpecialSymbols('a\u00ADb\u2060c'), 'abc');
});

test('cleanupSpecialSymbols превращает HTML-разрыв строки в перевод строки', () => {
    assert.equal(cleanupSpecialSymbols('a<br>b'), 'a\nb');
});

test('cleanupSpecialSymbols удаляет HTML-разрыв страницы', () => {
    const pageBreak = '<div style="page-break-after: always;"></div>';
    assert.equal(cleanupSpecialSymbols(`a${pageBreak}b`), 'ab');
});

test('cleanupSpecialSymbols разворачивает HTML-записи', () => {
    assert.equal(cleanupSpecialSymbols('a&nbsp;b'), 'a b');
    assert.equal(cleanupSpecialSymbols('a&#8209;b'), 'a-b');
    assert.equal(cleanupSpecialSymbols('a&#8239;b'), 'a b');
    assert.equal(cleanupSpecialSymbols('a&shy;b'), 'ab');
    assert.equal(cleanupSpecialSymbols('a&NoBreak;b'), 'ab');
});

test('cleanupSpecialSymbols не трогает обычный текст', () => {
    const plain = 'Обычный текст — с дефисом и  пробелами.';
    assert.equal(cleanupSpecialSymbols(plain), plain);
});

test('wrapNoBreak оборачивает текст в тег запрета переноса', () => {
    assert.equal(wrapNoBreak('слово'), '<nobr>слово</nobr>');
});

test('cleanupSpecialSymbols удаляет теги запрета переноса, сохраняя текст', () => {
    assert.equal(cleanupSpecialSymbols('<nobr>a b</nobr>'), 'a b');
    assert.equal(cleanupSpecialSymbols('до <nobr>x</nobr> после'), 'до x после');
});

test('wrapNoBreak и очистка образуют пару', () => {
    const text = 'не разрывать';
    assert.equal(cleanupSpecialSymbols(wrapNoBreak(text)), text);
});
