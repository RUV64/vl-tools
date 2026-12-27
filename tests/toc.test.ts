import assert from 'node:assert/strict';
import test from 'node:test';

import { buildToc, extractHeadings } from '../src/format/toc';

test('extractHeadings: уровни и текст', () => {
    assert.deepEqual(extractHeadings('# A\nтекст\n## B\n### C'), [
        { level: 1, text: 'A' },
        { level: 2, text: 'B' },
        { level: 3, text: 'C' },
    ]);
});

test('extractHeadings: закрывающие решётки отбрасываются', () => {
    assert.deepEqual(extractHeadings('## Заголовок ##'), [{ level: 2, text: 'Заголовок' }]);
});

test('buildToc: вложенный список ссылок', () => {
    assert.equal(buildToc('# A\n## B'), '- [A](#A)\n  - [B](#B)');
});

test('buildToc: пробелы в анкере кодируются', () => {
    assert.equal(buildToc('# Мой раздел'), '- [Мой раздел](#Мой%20раздел)');
});

test('buildToc: без заголовков — пусто', () => {
    assert.equal(buildToc('просто текст'), '');
});

test('buildToc: minLevel отсекает верхние уровни', () => {
    assert.equal(buildToc('# A\n## B', 2), '- [B](#B)');
});
