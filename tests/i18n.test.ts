import assert from 'node:assert/strict';
import test from 'node:test';

import ru from '../locales/ru.json';
import en from '../locales/en.json';
import {
    getLocale,
    localeFromLanguageTag,
    localeFromNavigator,
    nativeName,
    setLocale,
    t,
} from '../src/i18n/core';

test('ru и en: одинаковый набор ключей (паритет локалей)', () => {
    assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort());
});

test('t(): интерполяция плейсхолдеров', () => {
    setLocale('ru');
    assert.equal(t('commands.copy', { format: 'Markdown' }), 'Копировать как Markdown');
});

test('t(): fallback на en, затем на сам ключ', () => {
    setLocale('ru');
    assert.equal(t('нет.такого.ключа'), 'нет.такого.ключа');
});

test('t(): смена локали меняет строку', () => {
    setLocale('en');
    assert.equal(t('settings.section.symbols'), 'Symbols');
    setLocale('ru');
    assert.equal(t('settings.section.symbols'), 'Символы');
});

test('setLocale: неизвестная локаль → en', () => {
    setLocale('fr' as never);
    assert.equal(getLocale(), 'en');
});

test('nativeName: нативные названия', () => {
    assert.equal(nativeName('ru'), 'Русский');
    assert.equal(nativeName('en'), 'English');
});

test('localeFromLanguageTag: код Obsidian → локаль', () => {
    assert.equal(localeFromLanguageTag('ru'), 'ru');
    assert.equal(localeFromLanguageTag('EN'), 'en');
    assert.equal(localeFromLanguageTag('zh-CN'), null);
    assert.equal(localeFromLanguageTag('de'), null);
});

test('localeFromNavigator: префикс языка → локаль', () => {
    assert.equal(localeFromNavigator('ru-RU'), 'ru');
    assert.equal(localeFromNavigator('en-US'), 'en');
    assert.equal(localeFromNavigator('de-DE'), null);
});
