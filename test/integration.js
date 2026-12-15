const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { expect } = require('chai');
const { tests } = require('@iobroker/testing');

const FIXTURE = fs.readFileSync(path.join(__dirname, 'fixtures', 'forecast-berlin.json'), 'utf8');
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
                        dayNightEnabled: false,
                        pollingInMinutes: false,
                        pollInterval: 1,
                    },
                });
                await harness.startAdapterAndWait(true, {
                    PIRATE_WEATHER_API_URL: `http://127.0.0.1:${address.port}`,
                });

                // Warten, bis die Daten geschrieben sind (lastUpdate wird zuletzt gesetzt)
                const deadline = Date.now() + 30_000;
                while ((await getValue('weather.lastUpdate')) == null && Date.now() < deadline) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }

                expect(requests, 'requests to mock API').to.have.length.of.at.least(1);
                expect(requests[0]).to.include('units=si');
                expect(requests[0]).to.include('exclude=minutely');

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

                // minutely ist abgeschaltet
                const minutely = await harness.objects.getObjectAsync('pirate-weather.0.weather.minutely');
                expect(minutely, 'minutely must not exist').to.equal(null);
            });
        });
    },
});
