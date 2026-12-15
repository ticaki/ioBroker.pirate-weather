import { expect } from 'chai';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { genericStateObjects } from './definition';
import { Library, type AdapterClassDefinition } from './library';

const LANGUAGES = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];
const I18N = path.join(__dirname, '..', '..', 'admin', 'i18n');

/**
 * Deep merge like extendObject of js-controller (node.extend(true, …)): objects are merged recursively,
 * all other values (incl. null and arrays) replace the old value.
 *
 * @param target old object
 * @param source new object
 */
function extend(target: Record<string, any>, source: Record<string, any>): Record<string, any> {
    for (const [key, value] of Object.entries(source)) {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            const old = target[key];
            target[key] = extend(old && typeof old === 'object' && !Array.isArray(old) ? old : {}, value);
        } else if (value !== undefined) {
            target[key] = value;
        }
    }
    return target;
}

type Call = { method: string; id: string; obj?: any };

/**
 * Minimal adapter mock with an in-memory object database
 *
 * @param objects initial objects (full ids)
 */
function createAdapter(objects: Record<string, any> = {}): {
    adapter: AdapterClassDefinition;
    objects: Record<string, any>;
    calls: Call[];
} {
    const calls: Call[] = [];
    const ns = 'pirate-weather.0';
    const full = (id: string): string => (id.startsWith(`${ns}.`) ? id : `${ns}.${id}`);
    const log = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };
    const adapter = {
        name: 'pirate-weather',
        instance: 0,
        namespace: ns,
        language: 'de',
        FORBIDDEN_CHARS: /[\][*,;'"`<>\\?]/g,
        log,
        getObjectAsync: async (id: string) => {
            const obj = objects[full(id)];
            return obj ? JSON.parse(JSON.stringify(obj)) : null;
        },
        setObjectAsync: async (id: string, obj: any) => {
            calls.push({ method: 'setObject', id, obj });
            objects[full(id)] = JSON.parse(JSON.stringify(obj));
        },
        extendObjectAsync: async (id: string, obj: any) => {
            calls.push({ method: 'extendObject', id, obj: JSON.parse(JSON.stringify(obj)) });
            objects[full(id)] = extend(objects[full(id)] || {}, JSON.parse(JSON.stringify(obj)));
        },
        setStateAsync: async (id: string, state: any) => {
            calls.push({ method: 'setState', id, obj: state });
        },
        getForeignObjectsAsync: async (pattern: string) => {
            const prefix = pattern.replace(/\*$/, '');
            return Object.fromEntries(Object.entries(objects).filter(([id]) => id.startsWith(prefix)));
        },
        delObjectAsync: async (id: string, options?: { recursive?: boolean }) => {
            calls.push({ method: 'delObject', id, obj: options });
            for (const key of Object.keys(objects)) {
                if (key === full(id) || (options?.recursive && key.startsWith(`${full(id)}.`))) {
                    delete objects[key];
                }
            }
        },
    } as unknown as AdapterClassDefinition;
    return { adapter, objects, calls };
}

/**
 * Collects all English names and descriptions of the state definitions
 *
 * @param def definition
 * @param texts result
 */
function collectTexts(def: any, texts = new Set<string>()): Set<string> {
    if (!def || typeof def !== 'object') {
        return texts;
    }
    if (def.common && typeof def.common.name === 'string') {
        texts.add(def.common.name);
        if (typeof def.common.desc === 'string') {
            texts.add(def.common.desc);
        }
    }
    for (const [key, value] of Object.entries(def)) {
        if (key !== 'common' && key !== 'native') {
            collectTexts(value, texts);
        }
    }
    return texts;
}

describe('library', () => {
    describe('translations', () => {
        it('has a translation in all languages for every name and description of the weather states', () => {
            const texts = [...collectTexts(genericStateObjects.weather)];
            const missing: string[] = [];
            for (const lang of LANGUAGES) {
                const translations = JSON.parse(fs.readFileSync(path.join(I18N, lang, 'translations.json'), 'utf8'));
                for (const text of texts) {
                    if (typeof translations[text] !== 'string' || !translations[text]) {
                        missing.push(`${lang}: ${text}`);
                    }
                }
            }
            expect(missing).to.deep.equal([]);
        });

        it('translates common.name and common.desc into all languages', async () => {
            const { adapter } = createAdapter();
            const library = new Library(adapter);
            const obj = JSON.parse(JSON.stringify(genericStateObjects.weather.currently.liftedIndex));
            await library.translateObjectTexts(obj);
            expect(Object.keys(obj.common.name)).to.have.members(LANGUAGES);
            expect(obj.common.name.en).to.equal('Lifted index');
            expect(obj.common.name.de).to.equal('Lifted Index');
            expect(Object.keys(obj.common.desc)).to.have.members(LANGUAGES);
            expect(obj.common.desc.de).to.match(/^Temperaturdifferenz in 500 hPa/);
        });

        it('keeps texts without translation', async () => {
            const { adapter } = createAdapter();
            const library = new Library(adapter);
            const obj: any = { type: 'state', common: { name: 'unknownKey' }, native: {} };
            await library.translateObjectTexts(obj);
            expect(obj.common.name).to.equal('unknownKey');
        });
    });

    describe('writedp', () => {
        it('overwrites name and desc of existing objects only with extendObject', async () => {
            const id = 'pirate-weather.0.weather.currently.kIndex';
            const { adapter, objects, calls } = createAdapter({
                [id]: {
                    _id: id,
                    type: 'state',
                    common: {
                        name: 'Mein K-Index',
                        type: 'number',
                        role: 'value',
                        custom: { 'history.0': { enabled: true } },
                    },
                    native: {},
                },
            });
            const library = new Library(adapter);
            const def = JSON.parse(JSON.stringify(genericStateObjects.weather.currently.kIndex));
            await library.writedp('weather.currently.kIndex', 28.4, def);

            expect(calls.filter(c => c.method === 'setObject')).to.deep.equal([]);
            expect(objects[id].common.name.en).to.equal('K-index');
            expect(objects[id].common.name.de).to.equal('K-Index');
            expect(objects[id].common.desc.en).to.match(/^Thunderstorm index/);
            expect(objects[id].common.unit).to.equal('°C');
            // vom Nutzer gesetzte Attribute bleiben erhalten
            expect(objects[id].common.custom).to.deep.equal({ 'history.0': { enabled: true } });
        });

        it('replaces common.states in two extendObject steps so old keys are removed', async () => {
            const id = 'pirate-weather.0.test.mode';
            const { adapter, objects, calls } = createAdapter({
                [id]: {
                    _id: id,
                    type: 'state',
                    common: {
                        name: 'Mode',
                        type: 'number',
                        role: 'value',
                        states: { 0: 'off', 1: 'on', 2: 'auto' },
                        custom: { 'history.0': { enabled: true } },
                    },
                    native: { keep: 1 },
                },
            });
            const library = new Library(adapter);
            const def: ioBroker.StateObject = {
                _id: '',
                type: 'state',
                common: {
                    name: 'Mode',
                    type: 'number',
                    role: 'value',
                    read: true,
                    write: false,
                    states: { 0: 'aus', 1: 'an' },
                },
                native: {},
            };
            await library.writedp('test.mode', 1, def);

            const extendCalls = calls.filter(c => c.method === 'extendObject');
            expect(extendCalls).to.have.length(2);
            expect(extendCalls[0].obj).to.deep.equal({ common: { states: null } });
            expect(calls.filter(c => c.method === 'setObject')).to.deep.equal([]);
            expect(objects[id].common.states).to.deep.equal({ 0: 'aus', 1: 'an' });
            expect(objects[id].common.custom).to.deep.equal({ 'history.0': { enabled: true } });
            expect(objects[id].native.keep).to.equal(1);
        });

        it('creates new objects with a single extendObject call', async () => {
            const { adapter, objects, calls } = createAdapter();
            const library = new Library(adapter);
            const def = JSON.parse(JSON.stringify(genericStateObjects.weather.alerts.count));
            await library.writedp('weather.alerts.count', 2, def);
            expect(calls.filter(c => c.method === 'extendObject')).to.have.length(1);
            expect(objects['pirate-weather.0.weather.alerts.count'].common.name.de).to.equal(
                'Anzahl aktiver Warnungen',
            );
        });
    });

    describe('missing values (-999)', () => {
        const ns = 'pirate-weather.0';
        const stateCalls = (calls: Call[], id: string): Call[] =>
            calls.filter(c => c.method === 'setState' && (c.id === id || c.id === `${ns}.${id}`));

        it('does not create a state for -999', async () => {
            const { adapter, objects, calls } = createAdapter();
            const library = new Library(adapter);
            await library.writeFromJson(
                'weather',
                'weather',
                genericStateObjects,
                { currently: { kIndex: -999, temperature: 5.5 } },
                true,
            );
            expect(objects[`${ns}.weather.currently.kIndex`]).to.equal(undefined);
            expect(stateCalls(calls, 'weather.currently.kIndex')).to.deep.equal([]);
            expect(objects[`${ns}.weather.currently.temperature`]).to.be.an('object');
            expect(stateCalls(calls, 'weather.currently.temperature')).to.have.length(1);
        });

        it('writes null if the state already had a real value', async () => {
            const id = `${ns}.weather.currently.kIndex`;
            const { adapter, calls } = createAdapter({
                [id]: JSON.parse(JSON.stringify({ ...genericStateObjects.weather.currently.kIndex, _id: id })),
            });
            const library = new Library(adapter);
            await library.initStates({ [id]: { val: 27.5, ts: Date.now(), ack: true } });
            await library.writeFromJson(
                'weather',
                'weather',
                genericStateObjects,
                { currently: { kIndex: -999 } },
                true,
            );
            const written = stateCalls(calls, 'weather.currently.kIndex');
            expect(written).to.have.length(1);
            const state = written[0].obj;
            expect(state && typeof state === 'object' ? state.val : state).to.equal(null);
        });
    });

    describe('missing values (-999) from older versions', () => {
        it('deletes a state that only ever had -999', async () => {
            const ns = 'pirate-weather.0';
            const id = `${ns}.weather.currently.kIndex`;
            const { adapter, objects, calls } = createAdapter({
                [id]: JSON.parse(JSON.stringify({ ...genericStateObjects.weather.currently.kIndex, _id: id })),
            });
            const library = new Library(adapter);
            await library.initStates({ [id]: { val: -999, ts: Date.now(), ack: true } });
            await library.writeFromJson(
                'weather',
                'weather',
                genericStateObjects,
                { currently: { kIndex: -999 } },
                true,
            );
            expect(objects[id]).to.equal(undefined);
            expect(calls.filter(c => c.method === 'setState' && String(c.id).endsWith('kIndex'))).to.deep.equal([]);
            // beim nächsten Abruf wird er nicht wieder angelegt
            await library.writeFromJson(
                'weather',
                'weather',
                genericStateObjects,
                { currently: { kIndex: -999 } },
                true,
            );
            expect(objects[id]).to.equal(undefined);
        });
    });

    describe('cleanUpArray', () => {
        it('deletes array entries from the given index on', async () => {
            const ns = 'pirate-weather.0';
            const { adapter, objects, calls } = createAdapter({
                [`${ns}.weather.alerts`]: { type: 'folder' },
                [`${ns}.weather.alerts.count`]: { type: 'state' },
                [`${ns}.weather.alerts.00`]: { type: 'folder' },
                [`${ns}.weather.alerts.00.title`]: { type: 'state' },
                [`${ns}.weather.alerts.01`]: { type: 'folder' },
                [`${ns}.weather.alerts.01.title`]: { type: 'state' },
                [`${ns}.weather.alerts.02.title`]: { type: 'state' },
            });
            const library = new Library(adapter);
            await library.cleanUpArray('weather.alerts', 1);
            expect(calls.filter(c => c.method === 'delObject').map(c => c.id)).to.have.members([
                'weather.alerts.01',
                'weather.alerts.02',
            ]);
            expect(Object.keys(objects)).to.have.members([
                `${ns}.weather.alerts`,
                `${ns}.weather.alerts.count`,
                `${ns}.weather.alerts.00`,
                `${ns}.weather.alerts.00.title`,
            ]);
        });

        it('only deletes numeric children', async () => {
            const ns = 'pirate-weather.0';
            const { adapter, objects } = createAdapter({
                [`${ns}.weather.units`]: { type: 'state' },
                [`${ns}.weather.daily.00.time`]: { type: 'state' },
                [`${ns}.weather.00.title`]: { type: 'state' },
            });
            const library = new Library(adapter);
            await library.cleanUpArray('weather', 0);
            expect(Object.keys(objects)).to.have.members([`${ns}.weather.units`, `${ns}.weather.daily.00.time`]);
        });
    });
});
