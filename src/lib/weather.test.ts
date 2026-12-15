import { expect } from 'chai';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { genericStateObjects, MISSING_VALUE, type AlertData, type PirateWeatherTestdata } from './definition';
import {
    getIconCandidates,
    getWindBearingText,
    resolveIconFile,
    transformAlerts,
    transformWeatherData,
    type TransformOptions,
} from './weather';

const ROOT = path.join(__dirname, '..', '..');
const ICON_DIR = path.join(ROOT, 'admin', 'icons', 'icebear');
const FIXTURE = path.join(ROOT, 'test', 'fixtures', 'forecast-berlin.json');

const iconExists = (name: string): boolean => fs.existsSync(path.join(ICON_DIR, `${name}.svg`));

function loadFixture(): PirateWeatherTestdata {
    return JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
}

/**
 * Alle Icon-Namen, die die API laut Doku liefern kann (https://docs.pirateweather.net/en/latest/API/data-blocks/):
 * Standard-Set + erweitertes Set bei icon=pirate, dazu 'hail' (angekündigt).
 */
const API_ICONS = [
    'clear-day',
    'clear-night',
    'thunderstorm',
    'rain',
    'snow',
    'sleet',
    'wind',
    'fog',
    'cloudy',
    'partly-cloudy-day',
    'partly-cloudy-night',
    'mostly-clear-day',
    'mostly-clear-night',
    'mostly-cloudy-day',
    'mostly-cloudy-night',
    'possible-rain-day',
    'possible-rain-night',
    'possible-snow-day',
    'possible-snow-night',
    'possible-sleet-day',
    'possible-sleet-night',
    'possible-precipitation-day',
    'possible-precipitation-night',
    'possible-thunderstorm-day',
    'possible-thunderstorm-night',
    'precipitation',
    'drizzle',
    'light-rain',
    'heavy-rain',
    'flurries',
    'light-snow',
    'heavy-snow',
    'very-light-sleet',
    'light-sleet',
    'heavy-sleet',
    'breezy',
    'dangerous-wind',
    'mist',
    'haze',
    'smoke',
    'mixed',
    'hail',
];

describe('weather', () => {
    describe('getWindBearingText', () => {
        it('maps degrees to a 16-point compass rose', () => {
            expect(getWindBearingText(0)).to.equal('N');
            expect(getWindBearingText(90)).to.equal('E');
            expect(getWindBearingText(180)).to.equal('S');
            expect(getWindBearingText(225)).to.equal('SW');
            expect(getWindBearingText(270)).to.equal('W');
        });

        it('handles sector boundaries and wrap-around', () => {
            expect(getWindBearingText(11.24)).to.equal('N');
            expect(getWindBearingText(11.25)).to.equal('NNE');
            expect(getWindBearingText(350)).to.equal('N');
            expect(getWindBearingText(360)).to.equal('N');
            expect(getWindBearingText(720 + 45)).to.equal('NE');
        });

        it('returns an empty string without bearing', () => {
            expect(getWindBearingText(undefined)).to.equal('');
        });
    });

    describe('icons', () => {
        it('has an icon file for every icon the API can return', async () => {
            const missing: string[] = [];
            for (const icon of API_ICONS) {
                const file = await resolveIconFile(icon, iconExists);
                if (file === 'not-available' || !iconExists(file)) {
                    missing.push(`${icon} -> ${file}`);
                }
            }
            expect(missing).to.deep.equal([]);
        });

        it('prefers a file with the exact icon name', async () => {
            expect(await resolveIconFile('possible-thunderstorm-day', iconExists)).to.equal(
                'possible-thunderstorm-day',
            );
            expect(await resolveIconFile('possible-rain-night', iconExists)).to.equal('possible-rain-night');
        });

        it('falls back to alias and base icon', async () => {
            expect(await resolveIconFile('mostly-cloudy-night', iconExists)).to.equal('cloudy');
            expect(await resolveIconFile('possible-drizzle-day', iconExists)).to.equal('drizzle');
            expect(await resolveIconFile('possible-thunderstorm-day', () => false)).to.equal('not-available');
            expect(await resolveIconFile('possible-thunderstorm-day', name => name === 'thunderstorm')).to.equal(
                'thunderstorm',
            );
        });

        it('uses not-available for none, unknown and invalid icons', async () => {
            expect(await resolveIconFile('none', iconExists)).to.equal('not-available');
            expect(await resolveIconFile('totally-unknown', iconExists)).to.equal('not-available');
            expect(await resolveIconFile(undefined, iconExists)).to.equal('not-available');
            expect(await resolveIconFile('', iconExists)).to.equal('not-available');
            expect(await resolveIconFile('../../etc/passwd', () => true)).to.equal('not-available');
        });

        it('lists candidates in lookup order without duplicates', () => {
            expect(getIconCandidates('possible-thunderstorm-day')).to.deep.equal([
                'possible-thunderstorm-day',
                'thunderstorm',
            ]);
            expect(getIconCandidates('light-rain')).to.deep.equal(['light-rain', 'rain']);
            expect(getIconCandidates(42)).to.deep.equal([]);
        });
    });

    describe('transformWeatherData', () => {
        const NOW = 1_750_500_123_456;
        const options = (overrides: Partial<TransformOptions> = {}): TransformOptions => ({
            hours: 2,
            units: 'si',
            minutes: false,
            latitude: 52.52,
            longitude: 13.405,
            translate: text => `t(${text})`,
            resolveIconUrl: icon => `/icons/${icon}.svg`,
            now: NOW,
            ...overrides,
        });

        it('moves flags to top level and sets lastUpdate', async () => {
            const data = await transformWeatherData(loadFixture(), options());
            expect(data.flags).to.equal(undefined);
            expect(data.units).to.equal('si');
            expect(data.version).to.equal('V2.7.0');
            expect(data['nearest-station']).to.equal(0);
            expect(data.lastUpdate).to.equal(NOW);
        });

        it('limits hourly data to the configured hours', async () => {
            expect((await transformWeatherData(loadFixture(), options({ hours: 2 }))).hourly.data).to.have.length(2);
            expect((await transformWeatherData(loadFixture(), options({ hours: 0 }))).hourly.data).to.have.length(0);
            expect((await transformWeatherData(loadFixture(), options({ hours: 48 }))).hourly.data).to.have.length(4);
        });

        it('removes minutely data unless enabled', async () => {
            expect((await transformWeatherData(loadFixture(), options({ minutes: false }))).minutely).to.equal(
                undefined,
            );
            expect(
                (await transformWeatherData(loadFixture(), options({ minutes: true }))).minutely?.data,
            ).to.have.length(2);
        });

        it('converts currently values', async () => {
            const raw = loadFixture();
            const c = (await transformWeatherData(loadFixture(), options())).currently;
            expect(c.time).to.equal(raw.currently.time * 1000);
            expect(c.cloudCover).to.equal(42);
            expect(c.precipProbability).to.equal(35);
            expect(c.humidity).to.equal(57);
            expect(c.windBearingText).to.equal('t(N)');
            expect(c.iconUrl).to.equal('/icons/partly-cloudy-day.svg');
            expect(c.temperature).to.equal(raw.currently.temperature);
        });

        it('converts hourly values', async () => {
            const raw = loadFixture();
            const h = (await transformWeatherData(loadFixture(), options())).hourly.data;
            expect(h[0].time).to.equal(raw.hourly.data[0].time * 1000);
            expect(h[1].time - h[0].time).to.equal(3600_000);
            expect(h[1].windBearingText).to.equal('t(E)');
            expect(h[0].iconUrl).to.equal('/icons/possible-thunderstorm-day.svg');
            expect(h[1].humidity).to.equal(57);
        });

        it('converts daily times to milliseconds and moon phase to percent', async () => {
            const raw = loadFixture().daily.data[0];
            const d = (await transformWeatherData(loadFixture(), options())).daily.data[0];
            for (const key of [
                'time',
                'sunriseTime',
                'sunsetTime',
                'temperatureHighTime',
                'temperatureLowTime',
                'temperatureMinTime',
                'temperatureMaxTime',
                'apparentTemperatureHighTime',
                'apparentTemperatureLowTime',
                'apparentTemperatureMinTime',
                'apparentTemperatureMaxTime',
                'windGustTime',
                'precipIntensityMaxTime',
                'uvIndexTime',
                'capeMaxTime',
                'solarMaxTime',
                'dawnTime',
                'duskTime',
                'smokeMaxTime',
                'fireIndexMaxTime',
                'precipIntensityMinTime',
                'convectiveInhibitionMaxTime',
                'kIndexMaxTime',
                'liftedIndexMinTime',
                'verticalVelocityMinTime',
            ] as const) {
                expect(d[key], key).to.equal(raw[key] * 1000);
            }
            // Intensitäten sind keine Zeitpunkte
            expect(d.rainIntensityMax).to.equal(raw.rainIntensityMax);
            expect(d.precipIntensityMin).to.equal(raw.precipIntensityMin);
            expect(d.kIndexMax).to.equal(31.2);
            expect(d.liftedIndexMin).to.equal(-3.4);
            expect(d.moonPhase).to.equal(85);
            expect(d.cloudCover).to.equal(42);
            expect(d.iconUrl).to.equal('/icons/possible-thunderstorm-night.svg');
        });

        it('adds astronomy data to daily entries', async () => {
            const days = (await transformWeatherData(loadFixture(), options())).daily.data;
            for (const d of days) {
                expect(d.civilDawn).to.be.a('number').and.be.below(d.sunriseTime);
                expect(d.civilDusk).to.be.a('number').and.be.above(d.sunsetTime);
                expect(d.solarNoon).to.be.within(d.sunriseTime, d.sunsetTime);
                expect(d.dayLengthFormatted).to.match(/^16:\d\d:\d\d$/);
                expect(d.lunarTransit).to.be.a('number');
                // Fixture-Sonnenzeiten (API) und berechnete Werte (suncalc) müssen zusammenpassen
                expect(d.dayLength).to.be.closeTo(d.sunsetTime - d.sunriseTime, 5 * 60_000);
            }
            expect(days[1].solarNoon! - days[0].solarNoon!).to.be.closeTo(86_400_000, 60_000);
        });

        it('scales all accumulations from cm to mm for units=ca', async () => {
            const data = await transformWeatherData(loadFixture(), options({ units: 'ca' }));
            expect(data.hourly.data[0].precipAccumulation).to.equal(4);
            expect(data.hourly.data[0].liquidAccumulation).to.equal(4);
            expect(data.day_night!.data[0].precipAccumulation).to.equal(2);
            expect(data.daily.data[0].precipAccumulation).to.equal(4);
            expect(data.daily.data[0].liquidAccumulation).to.equal(4);
            expect(data.currently.liquidAccumulation).to.equal(4);
            expect(data.daily.data[0].snowAccumulation).to.equal(0);
        });

        it('keeps accumulation for units other than ca', async () => {
            const data = await transformWeatherData(loadFixture(), options({ units: 'si' }));
            expect(data.daily.data[0].precipAccumulation).to.equal(0.4);
        });

        it('keeps the new version=2 fields of currently and hourly unchanged', async () => {
            const data = await transformWeatherData(loadFixture(), options());
            expect(data.currently.convectiveInhibition).to.equal(-15.2);
            expect(data.currently.kIndex).to.equal(28.4);
            expect(data.currently.liftedIndex).to.equal(-2.1);
            expect(data.currently.verticalVelocity).to.equal(-0.35);
            expect(data.currently.airQualityIndex).to.equal(18);
            expect(data.hourly.data[1].kIndex).to.equal(29.4);
        });

        it('converts minutely times to milliseconds and probability to percent', async () => {
            const raw = loadFixture();
            const m = (await transformWeatherData(loadFixture(), options({ minutes: true }))).minutely!.data;
            expect(m[0].time).to.equal(raw.minutely!.data[0].time * 1000);
            expect(m[1].time - m[0].time).to.equal(60_000);
            expect(m[1].precipProbability).to.equal(15);
        });

        describe('day_night', () => {
            it('converts times, percentages, wind and icons like hourly', async () => {
                const raw = loadFixture().day_night!.data;
                const dn = (await transformWeatherData(loadFixture(), options())).day_night!.data;
                expect(dn).to.have.length(4);
                expect(dn[0].time).to.equal(raw[0].time * 1000);
                // Tag beginnt 4:00 Ortszeit (CEST), Nacht 17:00
                expect(new Date(dn[0].time).toISOString()).to.equal('2025-06-21T02:00:00.000Z');
                expect(dn[1].time - dn[0].time).to.equal(13 * 3600_000);
                expect(dn[0].cloudCover).to.equal(38);
                expect(dn[0].humidity).to.equal(52);
                expect(dn[0].precipProbability).to.equal(32);
                expect(dn[0].windBearingText).to.equal('t(WSW)');
                expect(dn[1].iconUrl).to.equal('/icons/clear-night.svg');
                expect(dn[0].precipIntensityMax).to.equal(1.4);
                expect(dn[0].rainIntensityMax).to.equal(1.4);
                expect(dn[1].convectiveInhibition).to.equal(-110);
            });

            it('marks day and night periods', async () => {
                const dn = (await transformWeatherData(loadFixture(), options())).day_night!.data;
                expect(dn.map(e => e.isDay)).to.deep.equal([true, false, true, false]);
            });

            it('does not add daily-only fields or astronomy data', async () => {
                const dn = (await transformWeatherData(loadFixture(), options())).day_night!.data[0] as Record<
                    string,
                    unknown
                >;
                for (const key of ['moonPhase', 'sunriseTime', 'civilDawn', 'dayLength', 'moonrise', 'solarNoon']) {
                    expect(dn, key).to.not.have.property(key);
                }
            });

            it('works without day_night block', async () => {
                const raw = loadFixture();
                delete raw.day_night;
                const data = await transformWeatherData(raw, options());
                expect(data.day_night).to.equal(undefined);
                expect(data.daily.data[0].moonPhase).to.equal(85);
            });
        });

        describe('alerts', () => {
            it('converts alerts to count and data with times in milliseconds', async () => {
                const raw = loadFixture();
                const alerts = (await transformWeatherData(loadFixture(), options())).alerts;
                expect(alerts).to.deep.equal({
                    count: 2,
                    data: [
                        {
                            ...(raw.alerts as AlertData[])[0],
                            regions: 'Berlin, Potsdam',
                            time: 1750510800_000,
                            expires: 1750525200_000,
                        },
                        {
                            ...(raw.alerts as AlertData[])[1],
                            regions: 'Berlin',
                            time: 1750496400_000,
                            expires: null,
                        },
                    ],
                });
            });

            it('returns count 0 for an empty or missing alerts block', () => {
                expect(transformAlerts([])).to.deep.equal({ count: 0, data: [] });
                expect(transformAlerts(undefined)).to.deep.equal({ count: 0, data: [] });
            });
        });

        it('awaits asynchronous icon resolution', async () => {
            const data = await transformWeatherData(
                loadFixture(),
                options({ resolveIconUrl: icon => Promise.resolve(`async:${icon}`) }),
            );
            expect(data.currently.iconUrl).to.equal('async:partly-cloudy-day');
        });
    });

    describe('real API responses (test/fixtures/real-response-*.json)', () => {
        // Echte Antworten von Pirate Weather (version=2, icon=pirate), Position auf Berlin gesetzt
        const REAL = ['real-response-ca.json', 'real-response-us.json'];
        const loadReal = (file: string): PirateWeatherTestdata =>
            JSON.parse(fs.readFileSync(path.join(ROOT, 'test', 'fixtures', file), 'utf8'));
        const transformReal = (file: string): Promise<PirateWeatherTestdata> => {
            const raw = loadReal(file);
            return transformWeatherData(raw, {
                hours: 48,
                units: raw.flags!.units as TransformOptions['units'],
                minutes: true,
                latitude: raw.latitude,
                longitude: raw.longitude,
                translate: text => text,
                resolveIconUrl: icon => `/icons/${icon}.svg`,
            });
        };

        /**
         * Sammelt alle Felder, die geschrieben werden, als "<block>.<feld>" (Array-Einträge ohne Index).
         *
         * @param data aufbereitete Antwort
         */
        function writtenKeys(data: Record<string, any>): Set<string> {
            const keys = new Set<string>();
            for (const [key, value] of Object.entries(data)) {
                if (value && typeof value === 'object' && !Array.isArray(value)) {
                    for (const [k, v] of Object.entries(value)) {
                        if (k === 'data' && Array.isArray(v)) {
                            for (const item of v) {
                                Object.keys(item).forEach(f => keys.add(`${key}.${f}`));
                            }
                        } else {
                            keys.add(`${key}.${k}`);
                        }
                    }
                } else {
                    keys.add(key);
                }
            }
            return keys;
        }

        for (const file of REAL) {
            it(`${file}: has an object definition for every delivered field`, async () => {
                const data = await transformReal(file);
                const weather = genericStateObjects.weather as Record<string, any>;
                const missing = [...writtenKeys(data as Record<string, any>)].filter(key => {
                    const [block, field] = key.split('.');
                    return field === undefined ? !weather[block] : !weather[block]?.[field];
                });
                expect(missing).to.deep.equal([]);
            });

            it(`${file}: never converts -999 (not available)`, async () => {
                const data = await transformReal(file);
                const values: number[] = [];
                const walk = (v: unknown): void => {
                    if (typeof v === 'number') {
                        values.push(v);
                    } else if (v && typeof v === 'object') {
                        Object.values(v).forEach(walk);
                    }
                };
                walk(data);
                expect(values).to.include(MISSING_VALUE);
                for (const bad of [MISSING_VALUE * 1000, MISSING_VALUE * 100, MISSING_VALUE * 10]) {
                    expect(values, `found ${bad}`).not.to.include(bad);
                }
            });

            it(`${file}: converts all daily times to milliseconds`, async () => {
                const data = await transformReal(file);
                for (const day of data.daily.data as unknown as Record<string, unknown>[]) {
                    for (const [key, value] of Object.entries(day)) {
                        if (/Time$/.test(key) && value !== MISSING_VALUE && value !== undefined) {
                            expect(value, key).to.be.a('number').and.be.above(1e12);
                        }
                    }
                }
            });
        }

        it('real-response-us.json: minutely and day_night are processed', async () => {
            const raw = loadReal('real-response-us.json');
            const data = await transformReal('real-response-us.json');
            expect(data.minutely!.data).to.have.length(raw.minutely!.data.length);
            expect(data.minutely!.data[0].time).to.equal(raw.minutely!.data[0].time * 1000);
            expect(data.day_night!.data).to.have.length(16);
            expect(data.day_night!.data[0].time).to.equal(raw.day_night!.data[0].time * 1000);
            expect(data.day_night!.data[0].isDay).to.equal(true);
            expect(data.day_night!.data[1].isDay).to.equal(false);
            expect(data.day_night!.data[0].iconUrl).to.match(/^\/icons\//);
        });
    });
});
