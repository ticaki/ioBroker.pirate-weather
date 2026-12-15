import { expect } from 'chai';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PirateWeatherTestdata } from './definition';
import {
    getIconCandidates,
    getWindBearingText,
    resolveIconFile,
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
            ] as const) {
                expect(d[key], key).to.equal(raw[key] * 1000);
            }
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

        it('scales accumulation for units=ca (hourly only precipAccumulation)', async () => {
            const data = await transformWeatherData(loadFixture(), options({ units: 'ca' }));
            expect(data.hourly.data[0].precipAccumulation).to.equal(4);
            expect(data.hourly.data[0].liquidAccumulation).to.equal(0.4);
            expect(data.daily.data[0].precipAccumulation).to.equal(4);
            expect(data.daily.data[0].liquidAccumulation).to.equal(4);
            expect(data.currently.liquidAccumulation).to.equal(4);
            expect(data.daily.data[0].snowAccumulation).to.equal(0);
        });

        it('keeps accumulation for units other than ca', async () => {
            const data = await transformWeatherData(loadFixture(), options({ units: 'si' }));
            expect(data.daily.data[0].precipAccumulation).to.equal(0.4);
        });

        it('awaits asynchronous icon resolution', async () => {
            const data = await transformWeatherData(
                loadFixture(),
                options({ resolveIconUrl: icon => Promise.resolve(`async:${icon}`) }),
            );
            expect(data.currently.iconUrl).to.equal('async:partly-cloudy-day');
        });
    });
});
