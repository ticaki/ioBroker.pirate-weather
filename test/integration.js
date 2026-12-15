const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { expect } = require('chai');
const { tests } = require('@iobroker/testing');

const FIXTURE = fs.readFileSync(path.join(__dirname, 'fixtures', 'forecast-berlin.json'), 'utf8');
// gleiche Antwort ohne Warnungen (zweiter Abruf)
const FIXTURE_NO_ALERTS = JSON.stringify({ ...JSON.parse(FIXTURE), alerts: [] });
const TOKEN = 'integration-test-token';
const POSITION = '52.52,13.405';

// Run integration tests - See https://github.com/ioBroker/testing for a detailed explanation and further options
tests.integration(path.join(__dirname, '..'), {
    defineAdditionalTests({ suite }) {
        suite('With a mocked Pirate Weather API', getHarness => {
            /** @type {import('@iobroker/testing').IntegrationTestHarness} */
            let harness;
            /** @type {http.Server} */
            let server;
            /** @type {string[]} */
            const requests = [];

            before(async () => {
                server = http.createServer((req, res) => {
                    requests.push(req.url || '');
                    if (!req.url || !req.url.startsWith(`/forecast/${TOKEN}/${POSITION}?`)) {
                        res.writeHead(401, { 'Content-Type': 'application/json' });
                        res.end('{"message":"Unauthorized"}');
                        return;
                    }
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(FIXTURE);
                });
                await new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(undefined)));
            });

            after(async () => {
                await new Promise(resolve => server.close(() => resolve(undefined)));
            });

            beforeEach(() => {
                harness = getHarness();
            });

            /**
             * @param {string} id State-ID ohne Namespace
             */
            async function getValue(id) {
                const state = await harness.states.getStateAsync(`pirate-weather.0.${id}`);
                return state ? state.val : undefined;
            }

            /**
             * @param {string} id Objekt-ID ohne Namespace
             */
            async function getObject(id) {
                return harness.objects.getObjectAsync(`pirate-weather.0.${id}`);
            }

            /** Wartet, bis lastUpdate geschrieben wurde (wird zuletzt gesetzt) */
            async function waitForUpdate() {
                const deadline = Date.now() + 30_000;
                while ((await getValue('weather.lastUpdate')) == null && Date.now() < deadline) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }

            it('fetches the forecast and writes the weather states', async function () {
                this.timeout(60_000);
                const address = /** @type {import('node:net').AddressInfo} */ (server.address());

                await harness.changeAdapterConfig('pirate-weather', {
                    native: {
                        apiToken: TOKEN,
                        position: POSITION,
                        units: 'si',
                        hours: 2,
                        minutes: false,
                        dayNightEnabled: true,
                        pollingInMinutes: false,
                        pollInterval: 1,
                    },
                });
                // Altlast bis 0.8.0: Warnungen landeten unter weather.00 …
                await harness.objects.setObjectAsync('pirate-weather.0.weather.00.title', {
                    type: 'state',
                    common: { name: 'title', type: 'string', role: 'text', read: true, write: false },
                    native: {},
                });
                await harness.startAdapterAndWait(true, {
                    PIRATE_WEATHER_API_URL: `http://127.0.0.1:${address.port}`,
                });

                // Warten, bis die Daten geschrieben sind (lastUpdate wird zuletzt gesetzt)
                await waitForUpdate();

                expect(requests, 'requests to mock API').to.have.length.of.at.least(1);
                expect(requests[0]).to.include('units=si');
                expect(requests[0]).to.include('exclude=minutely');
                expect(requests[0]).to.include('include=day_night_forecast');

                expect(await getValue('info.connection')).to.equal(true);
                expect(await getValue('weather.lastUpdate')).to.be.a('number');
                expect(await getValue('weather.units')).to.equal('si');

                // currently
                expect(await getValue('weather.currently.temperature')).to.equal(21.5);
                expect(await getValue('weather.currently.humidity')).to.equal(57);
                expect(await getValue('weather.currently.time')).to.equal(1750500000 * 1000);
                expect(await getValue('weather.currently.iconUrl')).to.equal(
                    '/adapter/pirate-weather/icons/icebear/partly-cloudy-day.svg',
                );

                // hourly: auf 2 Stunden begrenzt
                expect(await getValue('weather.hourly.00.time')).to.equal(1750500000 * 1000);
                expect(await getValue('weather.hourly.01.temperature')).to.equal(22.5);
                const hourly02 = await harness.objects.getObjectAsync('pirate-weather.0.weather.hourly.02');
                expect(hourly02, 'hourly.02 must not exist').to.equal(null);

                // daily inkl. berechneter Astronomie-Daten
                expect(await getValue('weather.daily.00.moonPhase')).to.equal(85);
                expect(await getValue('weather.daily.00.sunriseTime')).to.equal((1750456800 + 16980) * 1000);
                expect(await getValue('weather.daily.00.dayLengthFormatted')).to.match(/^16:\d\d:\d\d$/);
                // Berlin am 21.06.: keine astronomische Nacht -> null statt NaN
                expect(await getValue('weather.daily.00.astronomicalDawn')).to.equal(null);
                expect(await getValue('weather.daily.00.civilDawn')).to.be.a('number');
                // USNO: Mondtransit 21.06.2025 07:07 UTC (Ortstag Berlin)
                expect(await getValue('weather.daily.00.lunarTransit')).to.be.closeTo(
                    Date.UTC(2025, 5, 21, 7, 7),
                    2 * 60_000,
                );
                expect(await getValue('weather.daily.00.iconUrl')).to.equal(
                    '/adapter/pirate-weather/icons/icebear/possible-thunderstorm-night.svg',
                );

                // neue Felder (version=2) mit Einheit, übersetztem Namen und Beschreibung
                expect(await getValue('weather.currently.kIndex')).to.equal(28.4);
                const kIndex = await getObject('weather.currently.kIndex');
                expect(kIndex.common.unit).to.equal('°C');
                expect(kIndex.common.name).to.include({ en: 'K-index', de: 'K-Index' });
                expect(kIndex.common.desc.en).to.match(/^Thunderstorm index/);
                const cin = await getObject('weather.hourly.00.convectiveInhibition');
                expect(cin.common.unit).to.equal('J/kg');
                expect(cin.common.name.de).to.equal('Konvektionshemmung (CIN)');
                expect((await getObject('weather.currently.verticalVelocity')).common.unit).to.equal('Pa/s');
                expect(await getValue('weather.daily.00.liftedIndexMin')).to.equal(-3.4);
                expect(await getValue('weather.daily.00.liftedIndexMinTime')).to.equal((1750456800 + 16 * 3600) * 1000);
                expect((await getObject('weather.daily.00.liftedIndexMinTime')).common.role).to.equal('date');
                // bisher ×1000 gerechnet, ist aber eine Intensität
                expect(await getValue('weather.daily.00.rainIntensityMax')).to.equal(1.5);
                expect((await getObject('weather.daily.00.dawnTime')).common.name.en).to.equal('Dawn (API)');
                expect(await getValue('weather.daily.00.dawnTime')).to.equal(1750470960 * 1000);

                // day_night
                expect(await getValue('weather.day_night.00.time')).to.equal((1750456800 + 4 * 3600) * 1000);
                expect(await getValue('weather.day_night.01.time')).to.equal((1750456800 + 17 * 3600) * 1000);
                expect(await getValue('weather.day_night.00.cloudCover')).to.equal(38);
                expect(await getValue('weather.day_night.00.precipProbability')).to.equal(32);
                expect(await getValue('weather.day_night.00.isDay')).to.equal(true);
                expect(await getValue('weather.day_night.01.isDay')).to.equal(false);
                expect(await getValue('weather.day_night.00.iconUrl')).to.equal(
                    '/adapter/pirate-weather/icons/icebear/partly-cloudy-day.svg',
                );
                expect(await getObject('weather.day_night.00.moonPhase'), 'no daily fields').to.equal(null);
                expect(await getObject('weather.day_night.00.sunriseTime'), 'no daily fields').to.equal(null);

                // Warnungen
                expect(await getValue('weather.alerts.count')).to.equal(2);
                expect(await getValue('weather.alerts.00.title')).to.equal(
                    'Amtliche UNWETTERWARNUNG vor SCHWEREM GEWITTER',
                );
                expect(await getValue('weather.alerts.00.regions')).to.equal('Berlin, Potsdam');
                expect(await getValue('weather.alerts.00.severity')).to.equal('Severe');
                expect(await getValue('weather.alerts.00.time')).to.equal(1750510800 * 1000);
                expect(await getValue('weather.alerts.00.expires')).to.equal(1750525200 * 1000);
                expect(await getValue('weather.alerts.01.expires')).to.equal(null);
                expect((await getObject('weather.alerts.00.expires')).common.role).to.equal('date.end');
                expect(await getObject('weather.00'), 'no alerts under weather.00').to.equal(null);
                expect(await getObject('weather.00.title'), 'old alert state removed').to.equal(null);

                // minutely ist abgeschaltet
                const minutely = await harness.objects.getObjectAsync('pirate-weather.0.weather.minutely');
                expect(minutely, 'minutely must not exist').to.equal(null);
            });
        });

        suite('With alerts from a previous run that are no longer delivered', getHarness => {
            /** @type {import('@iobroker/testing').IntegrationTestHarness} */
            let harness;
            /** @type {http.Server} */
            let server;

            before(async () => {
                server = http.createServer((req, res) => {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(FIXTURE_NO_ALERTS);
                });
                await new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(undefined)));
            });

            after(async () => {
                await new Promise(resolve => server.close(() => resolve(undefined)));
            });

            beforeEach(() => {
                harness = getHarness();
            });

            it('removes the old alert objects and sets the count to 0', async function () {
                this.timeout(60_000);
                const address = /** @type {import('node:net').AddressInfo} */ (server.address());
                // Stand eines früheren Abrufs mit zwei Warnungen
                for (const id of ['weather.alerts.00', 'weather.alerts.01']) {
                    await harness.objects.setObjectAsync(`pirate-weather.0.${id}`, {
                        type: 'folder',
                        common: { name: id },
                        native: {},
                    });
                    await harness.objects.setObjectAsync(`pirate-weather.0.${id}.title`, {
                        type: 'state',
                        common: { name: 'Alert title', type: 'string', role: 'text', read: true, write: false },
                        native: {},
                    });
                    await harness.states.setStateAsync(`pirate-weather.0.${id}.title`, { val: 'old', ack: true });
                }

                await harness.changeAdapterConfig('pirate-weather', {
                    native: {
                        apiToken: TOKEN,
                        position: POSITION,
                        units: 'si',
                        hours: 1,
                        minutes: false,
                        dayNightEnabled: false,
                        pollingInMinutes: false,
                        pollInterval: 1,
                    },
                });
                await harness.startAdapterAndWait(true, {
                    PIRATE_WEATHER_API_URL: `http://127.0.0.1:${address.port}`,
                });
                const deadline = Date.now() + 30_000;
                while (
                    (await harness.states.getStateAsync('pirate-weather.0.weather.lastUpdate')) == null &&
                    Date.now() < deadline
                ) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }

                const count = await harness.states.getStateAsync('pirate-weather.0.weather.alerts.count');
                expect(count && count.val).to.equal(0);
                for (const id of ['weather.alerts.00', 'weather.alerts.00.title', 'weather.alerts.01.title']) {
                    expect(await harness.objects.getObjectAsync(`pirate-weather.0.${id}`), id).to.equal(null);
                }
                // übrige Daten wurden geschrieben
                const temperature = await harness.states.getStateAsync(
                    'pirate-weather.0.weather.currently.temperature',
                );
                expect(temperature && temperature.val).to.equal(21.5);
            });
        });
    },
});
