import assert from 'node:assert/strict';
import test from 'node:test';

import {
    createVlApi,
    ExternalHandlerRegistry,
    externalToolbarItems,
    isCompatibleVersion,
    parseDescriptor,
} from '../src/vl-api';

test('isCompatibleVersion: совместимость по мажорной версии', () => {
    assert.equal(isCompatibleVersion('1.0.0'), true);
    assert.equal(isCompatibleVersion('1.7'), true);
    assert.equal(isCompatibleVersion('2.0.0'), false);
    assert.equal(isCompatibleVersion(''), false);
    assert.equal(isCompatibleVersion('nonsense'), false);
});

test('parseDescriptor: отбрасывает невалидные дескрипторы', () => {
    assert.equal(parseDescriptor(null), null);
    assert.equal(parseDescriptor({ version: '2.0.0', handlers: [{ command: 'x:y', title: 'Y' }] }), null);
    assert.equal(parseDescriptor({ version: '1.0.0' }), null);
    assert.equal(parseDescriptor({ version: '1.0.0', handlers: [{ title: 'нет команды' }] }), null);
});

test('parseDescriptor: очищает группы и обработчики', () => {
    const parsed = parseDescriptor({
        version: '1.0.0',
        groups: [{ id: 'vl', title: 'VL', icon: 'braces' }, { title: 'без id' }],
        handlers: [
            { command: 'vl-markdown:vl-insert', title: 'Вставить', group: 'vl', icon: 'plus' },
            { command: '  ', title: 'пусто' },
        ],
    });
    assert.ok(parsed);
    assert.equal(parsed.groups?.length, 1);
    assert.equal(parsed.handlers.length, 1);
    assert.equal(parsed.handlers[0].command, 'vl-markdown:vl-insert');
    assert.equal(parsed.handlers[0].icon, 'plus');
});

test('parseDescriptor: title по умолчанию — id команды', () => {
    const parsed = parseDescriptor({ version: '1.0.0', handlers: [{ command: 'p:c' }] });
    assert.equal(parsed?.handlers[0].title, 'p:c');
});

test('externalToolbarItems: категория — группа, иначе id плагина', () => {
    const items = externalToolbarItems('rutyp', {
        version: '1.0.0',
        groups: [{ id: 'typography', title: 'Типографика', icon: 'sparkles' }],
        handlers: [
            { command: 'rutypograph-ob:apply-typography', title: 'Типографика', group: 'typography' },
            { command: 'rutypograph-ob:other', title: 'Прочее' },
        ],
    });
    assert.equal(items[0].category, 'Типографика');
    assert.equal(items[0].icon, 'sparkles');
    assert.equal(items[1].category, 'rutyp');
    assert.equal(items[1].icon, 'puzzle');
});

test('ExternalHandlerRegistry: регистрация, замена, снятие', () => {
    const registry = new ExternalHandlerRegistry();
    const descriptor = { version: '1.0.0', handlers: [{ command: 'a:b', title: 'B' }] };

    registry.register('a', descriptor);
    registry.register('a', descriptor); // повторная — не дублирует
    assert.equal(registry.list().length, 1);

    registry.register('bad', { version: '9.9.9', handlers: [{ command: 'x:y', title: 'Y' }] } as never);
    assert.equal(registry.list().length, 1); // невалидный проигнорирован

    registry.unregister('a');
    assert.equal(registry.list().length, 0);
});

test('createVlApi делегирует в реестр', () => {
    const registry = new ExternalHandlerRegistry();
    const api = createVlApi(registry);
    assert.equal(typeof api.version, 'string');
    api.registerHandlers('p', { version: '1.0.0', handlers: [{ command: 'p:c', title: 'C' }] });
    assert.equal(registry.list().length, 1);
    api.unregisterHandlers('p');
    assert.equal(registry.list().length, 0);
});
