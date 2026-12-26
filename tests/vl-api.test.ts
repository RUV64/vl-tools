import assert from 'node:assert/strict';
import test from 'node:test';

import {
    createVlApi,
    ExternalHandlerRegistry,
    isCompatibleVersion,
    parseProvider,
    providerToolbarItems,
    type VlHandlersProvider,
} from '../src/vl-api';

const provider = (over: Partial<VlHandlersProvider> = {}): VlHandlersProvider => ({
    pluginId: 'p',
    pluginName: 'Plugin P',
    handlers: [{ id: 'run', group: 'g', title: 'Run', run: () => { /* noop */ } }],
    ...over,
});

test('isCompatibleVersion: совместимость по мажорной версии', () => {
    assert.equal(isCompatibleVersion('1.0.0'), true);
    assert.equal(isCompatibleVersion('1.7'), true);
    assert.equal(isCompatibleVersion('2.0.0'), false);
    assert.equal(isCompatibleVersion(''), false);
    assert.equal(isCompatibleVersion('nonsense'), false);
});

test('parseProvider: отбрасывает невалидные провайдеры', () => {
    assert.equal(parseProvider(null), null);
    assert.equal(parseProvider({ pluginName: 'X', handlers: [] }), null); // нет pluginId
    assert.equal(parseProvider({ pluginId: 'p', handlers: [] }), null); // нет обработчиков
    assert.equal(parseProvider({ pluginId: 'p', version: '2.0.0', handlers: [{ id: 'a', run: () => {} }] }), null);
    // обработчик без run пропускается
    assert.equal(parseProvider({ pluginId: 'p', handlers: [{ id: 'a', group: 'g' }] }), null);
});

test('parseProvider: очищает группы и обработчики, версия по умолчанию', () => {
    const parsed = parseProvider({
        pluginId: 'vl-markdown',
        pluginName: 'VL Markdown',
        groups: [{ id: 'vl', title: 'VL', icon: 'braces' }, { title: 'без id' }],
        handlers: [
            { id: 'insert', title: 'Вставить', group: 'vl', icon: 'plus', command: 'vl-markdown:vl-insert', run: () => {} },
            { id: '', run: () => {} },
        ],
    });
    assert.ok(parsed);
    assert.equal(parsed.pluginId, 'vl-markdown');
    assert.equal(parsed.version, '1.0.0');
    assert.equal(parsed.groups?.length, 1);
    assert.equal(parsed.handlers.length, 1);
    assert.equal(parsed.handlers[0].command, 'vl-markdown:vl-insert');
});

test('providerToolbarItems: категория — группа, иначе имя плагина', () => {
    const items = providerToolbarItems(provider({
        groups: [{ id: 'typography', title: 'Типографика', icon: 'sparkles' }],
        handlers: [
            { id: 'apply', title: 'Типографика', group: 'typography', run: () => {} },
            { id: 'other', title: 'Прочее', group: 'unknown', run: () => {} },
        ],
    }));
    assert.equal(items[0].id, 'p:apply');
    assert.equal(items[0].category, 'Типографика');
    assert.equal(items[0].icon, 'sparkles');
    assert.equal(items[1].category, 'Plugin P');
    assert.equal(items[1].icon, 'puzzle');
});

test('providerToolbarItems: title по умолчанию — titleKey, затем id', () => {
    const items = providerToolbarItems(provider({
        handlers: [
            { id: 'a', titleKey: 'key.a', group: 'g', run: () => {} },
            { id: 'b', group: 'g', run: () => {} },
        ],
    }));
    assert.equal(items[0].title, 'key.a');
    assert.equal(items[1].title, 'b');
});

test('ExternalHandlerRegistry: регистрация, замена, снятие', () => {
    const registry = new ExternalHandlerRegistry();
    registry.register(provider());
    registry.register(provider()); // повторная — не дублирует
    assert.equal(registry.list().length, 1);

    registry.register({ pluginId: 'bad', pluginName: 'Bad', version: '9.9.9', handlers: [{ id: 'x', group: 'g', run: () => {} }] });
    assert.equal(registry.list().length, 1); // невалидный проигнорирован

    registry.unregister('p');
    assert.equal(registry.list().length, 0);
});

test('createVlApi делегирует в реестр', () => {
    const registry = new ExternalHandlerRegistry();
    const api = createVlApi(registry);
    assert.equal(typeof api.version, 'string');
    api.registerHandlers(provider());
    assert.equal(registry.list().length, 1);
    api.unregisterHandlers('p');
    assert.equal(registry.list().length, 0);
});
