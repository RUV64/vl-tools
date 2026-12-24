import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyConfig, parseConfig, serializeConfig } from '../src/config';

test('parseConfig разбирает карту авторов', () => {
    assert.deepEqual(parseConfig('{"authors":{"Юрий":"#e93147"}}'), { authors: { Юрий: '#e93147' } });
});

test('parseConfig на битый/пустой JSON → пустой конфиг', () => {
    assert.deepEqual(parseConfig('{oops'), emptyConfig());
    assert.deepEqual(parseConfig(''), emptyConfig());
});

test('parseConfig игнорирует не-объект authors', () => {
    assert.deepEqual(parseConfig('{"authors": 5}'), emptyConfig());
});

test('serializeConfig сортирует авторов и завершает переводом строки', () => {
    const out = serializeConfig({ authors: { Б: '#000', А: '#fff' } });
    assert.equal(out, '{\n  "authors": {\n    "А": "#fff",\n    "Б": "#000"\n  }\n}\n');
});

test('parse/serialize обратимы', () => {
    const config = { authors: { Юрий: '#e93147' } };
    assert.deepEqual(parseConfig(serializeConfig(config)), config);
});
