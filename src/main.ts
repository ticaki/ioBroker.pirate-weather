/*
 * Created with @iobroker/create-adapter v2.6.5
 */

// The adapter-core module gives you access to the core ioBroker functions
// you need to create an adapter
import * as utils from '@iobroker/adapter-core';
import 'source-map-support/register';
import { Library } from './lib/library';
import { genericStateObjects, setUnits, type PirateWeatherTestdata } from './lib/definition';
import { calculateAstronomyData } from './lib/astronomy';

class PirateWeather extends utils.Adapter {
    library: Library;
    unload: boolean = false;
    online: boolean | null = null;
    getWeatherLoopTimeout: ioBroker.Timeout | undefined | null = null;
    lang: string = 'en';

    fetchs: Map<AbortController, ioBroker.Timeout | undefined> = new Map();
    iconExistsCache: Map<string, boolean> = new Map();
    public constructor(options: Partial<utils.AdapterOptions> = {}) {
        super({
            ...options,
            name: 'pirate-weather',
            useFormatDate: true, // Use formatDate from utils
        });
        this.on('ready', this.onReady.bind(this));
        // this.on('stateChange', this.onStateChange.bind(this));
        // this.on('objectChange', this.onObjectChange.bind(this));
        // this.on('message', this.onMessage.bind(this));
        this.on('unload', this.onUnload.bind(this));
        this.library = new Library(this, 'PirateWeather');
    }

    /**
     * Is called when databases are connected and adapter received configuration.
     */
    private async onReady(): Promise<void> {
        if (this.config.pollingInMinutes) {
            if (typeof this.config.pollIntervalMinutes !== 'number' || this.config.pollIntervalMinutes < 1) {
                this.log.warn(
                    `Invalid poll interval in minutes: ${this.config.pollIntervalMinutes}. Using safe value of 60 minutes.`,
                );
                this.config.pollIntervalMinutes = 60; // Default to
            }
            this.config.pollIntervalMinutes = Math.ceil(this.config.pollIntervalMinutes);
        } else {
            if (typeof this.config.pollInterval !== 'number' || this.config.pollInterval < 1) {
                this.log.warn(`Invalid poll interval: ${this.config.pollInterval}. Using default value of 1 hour.`);
                this.config.pollInterval = 1; // Default to 1 minute if invalid
            }
            this.config.pollInterval = Math.ceil(this.config.pollInterval);
        }
        if (!this.config.apiToken) {
            this.log.error('API token is not set in the adapter configuration. Please set it in the adapter settings.');
            return;
        }
        if (
            !this.config.position ||
            typeof this.config.position !== 'string' ||
            !this.config.position.split(',').every(coord => !isNaN(parseFloat(coord)))
        ) {
            this.log.error('Position is not set in the adapter configuration. Please set it in the adapter settings.');
            return;
        }
        if (this.config.hours < 0 || this.config.hours > 48) {
            this.log.warn(`Invalid hours to display: ${this.config.hours}. Using default value of 24 hours.`);
            this.config.hours = 24; // Default to 24 hours if invalid
        }
        if (this.config.dayNightEnabled !== true) {
            this.delObject('weather.day_night', { recursive: true });
        }
        this.lang = this.language ? this.language.split('-')[0] : 'en';
        setUnits(this.config.units);
        await this.library.init();
        const states = await this.getStatesAsync('*');
        await this.library.initStates(states);
        await this.delay(1000); // Wait for 1 second to ensure the library is fully initialized
        await this.getPirateWeatherLoop();
        this.log.info(
            `Pirate Weather adapter started with position: ${this.config.position} and poll interval: ${this.config.pollingInMinutes ? `${this.config.pollIntervalMinutes} minute(s)` : `${this.config.pollInterval} hour(s)`}.`,
        );
    }

    getPirateWeatherLoop = async (): Promise<void> => {
        let errorState = false;
        try {
            if (this.getWeatherLoopTimeout) {
                this.clearTimeout(this.getWeatherLoopTimeout);
            }
            await this.getData();
            await this.setState('info.connection', true, true);
            if (this.online !== true) {
                this.log.debug('Pirate Weather is online');
            }
            this.online = true;
        } catch (error: any) {
            if (error.name !== 'AbortError') {
                // Detailed error logging
                const errorDetails: string[] = [];
                errorDetails.push(`Error in getPirateWeatherLoop:`);

                if (error instanceof Error) {
                    errorDetails.push(`  Name: ${error.name}`);
                    errorDetails.push(`  Message: ${error.message}`);

                    // Nur Stack-Trace bei Code-Fehlern ausgeben, nicht bei HTTP-Fehlern
                    const isHttpError = error.message.includes('HTTP') || (error as any).status || (error as any).url;
                    if (error.stack && !isHttpError) {
                        errorDetails.push(`  Stack: ${error.stack}`);
                    }
                } else if (typeof error === 'object' && error !== null) {
                    errorDetails.push(`  Type: ${error.constructor?.name || 'Object'}`);
                    if (error.status) {
                        errorDetails.push(`  HTTP Status: ${error.status}`);
                    }
                    if (error.statusText) {
                        errorDetails.push(`  Status Text: ${error.statusText}`);
                    }
                    if (error.code) {
                        errorDetails.push(`  Error Code: ${error.code}`);
                    }
                    errorDetails.push(`  Full Error: ${JSON.stringify(error, null, 2)}`);
                } else {
                    errorDetails.push(`  Raw Error: ${String(error)}`);
                }

                this.log.error(errorDetails.join('\n'));
            }
            await this.setState('info.connection', false, true);
            if (this.online !== false) {
                this.log.warn('Pirate Weather is offline. Retrying in 10 minutes.');
            }
            this.online = false;
            errorState = true; // Set error to true to trigger the retry logic
        } finally {
            if (!this.unload) {
                let loopTime = 600000 + Date.now();
                if (this.config.pollingInMinutes) {
                    loopTime = new Date().setMinutes(new Date().getMinutes() + this.config.pollIntervalMinutes, 0);
                    if (new Date(loopTime).getHours() != new Date().getHours()) {
                        loopTime = new Date().setHours(new Date().getHours() + 1, 0, 0);
                    }
                } else if (!errorState) {
                    loopTime = new Date().setHours(new Date().getHours() + this.config.pollInterval, 0, 0);
                }
                loopTime += 2000 + Math.ceil(Math.random() * 3000); // Add a random delay of up to 3 second + 1,5 seconds
                this.log.debug(
                    `Next update scheduled for: ${new Date(loopTime).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' })}:${`00${Math.floor(loopTime / 1000) % 60}`.slice(-2)}:${`000${loopTime % 1000}`.slice(-3)}`,
                );
                // Schedule the next update

                this.getWeatherLoopTimeout = this.setTimeout(() => {
                    void this.getPirateWeatherLoop();
                }, loopTime - Date.now());
            }
        }
    };

    getData = async (): Promise<void> => {
        const url = `https://api.pirateweather.net/forecast/${this.config.apiToken}/${this.config.position}?units=${this.config.units || 'si'}&icon=pirate&version=2&lang=${this.lang}${
            !this.config.minutes ? '&exclude=minutely' : ''
        }${this.config.dayNightEnabled ? `&include=day_night_forecast` : ``}`;

        const response = await this.fetch(url);

        if (this.unload) {
            return;
        }

        if (response) {
            // Cache pro Abruf leeren, damit nachträglich hinzugefügte Icon-Dateien erkannt werden
            this.iconExistsCache.clear();
            const data = response as PirateWeatherTestdata;
            this.log.debug(`Data fetched successfully: ${JSON.stringify(data)}`);
            if (data.flags) {
                data.units = data.flags.units;
                data['nearest-station'] = data.flags['nearest-station'];
                data.version = data.flags.version;
                delete data.flags;
            }
            if (data.hourly && data.hourly.data) {
                if (this.config.hours > 0) {
                    data.hourly.data = data.hourly.data.slice(0, this.config.hours);
                } else {
                    data.hourly.data = [];
                }
            }

            for (const d of [data.hourly.data, data.daily.data, [data.currently]]) {
                if (d && d.length) {
                    for (let a = 0; a < d.length; a++) {
                        d[a].windBearingText = this.library.getTranslation(this.getWindBearingText(d[a].windBearing));
                        d[a].cloudCover = Math.round(d[a].cloudCover * 100);
                        d[a].precipProbability = Math.round(d[a].precipProbability * 100);
                        d[a].humidity = Math.round(d[a].humidity * 100);
                        if (this.config.units === 'ca') {
                            d[a].precipAccumulation = d[a].precipAccumulation
                                ? Math.round(d[a].precipAccumulation * 10)
                                : d[a].precipAccumulation;
                            if (d !== data.hourly.data) {
                                d[a].snowAccumulation = d[a].snowAccumulation
                                    ? Math.round(d[a].snowAccumulation * 10)
                                    : d[a].snowAccumulation;
                                d[a].iceAccumulation = d[a].iceAccumulation
                                    ? Math.round(d[a].iceAccumulation * 10)
                                    : d[a].iceAccumulation;
                                d[a].liquidAccumulation = d[a].liquidAccumulation
                                    ? Math.round(d[a].liquidAccumulation * 10)
                                    : d[a].liquidAccumulation;
                            }
                        }
                        if (d === data.daily.data || d === data.day_night?.data) {
                            d[a].moonPhase = Math.round(d[a].moonPhase * 100);
                            d[a].sunriseTime = d[a].sunriseTime * 1000; // Convert to milliseconds
                            d[a].sunsetTime = d[a].sunsetTime * 1000; // Convert to milliseconds
                            d[a].apparentTemperatureMinTime = d[a].apparentTemperatureMinTime * 1000; // Convert to milliseconds
                            d[a].apparentTemperatureMaxTime = d[a].apparentTemperatureMaxTime * 1000; // Convert to milliseconds
                            d[a].apparentTemperatureLowTime = d[a].apparentTemperatureLowTime * 1000;
                            d[a].apparentTemperatureHighTime = d[a].apparentTemperatureHighTime * 1000; // Convert to milliseconds
                            d[a].temperatureMinTime = d[a].temperatureMinTime * 1000; // Convert to milliseconds
                            d[a].temperatureMaxTime = d[a].temperatureMaxTime * 1000; // Convert to milliseconds
                            d[a].temperatureLowTime = d[a].temperatureLowTime * 1000; // Convert to milliseconds
                            d[a].temperatureHighTime = d[a].temperatureHighTime * 1000; // Convert to milliseconds
                            d[a].windGustTime = d[a].windGustTime * 1000; // Convert to milliseconds
                            d[a].precipIntensityMaxTime = d[a].precipIntensityMaxTime * 1000; // Convert to milliseconds
                            d[a].uvIndexTime = d[a].uvIndexTime * 1000;
                            d[a].rainIntensityMax = d[a].rainIntensityMax * 1000;
                            d[a].snowIntensityMax = d[a].snowIntensityMax * 1000;
                            d[a].iceIntensityMax = d[a].iceIntensityMax * 1000;
                            d[a].capeMaxTime = d[a].capeMaxTime * 1000;
                            d[a].solarMaxTime = d[a].solarMaxTime * 1000;

                            // Calculate astronomy data using suncalc
                            const [lat, lon] = this.config.position.split(',').map(parseFloat);
                            // API provides time in seconds at midnight UTC
                            // Convert to milliseconds and use noon UTC to avoid any timezone boundary issues
                            const dayDate = new Date(d[a].time * 1000 + 12 * 60 * 60 * 1000);
                            const astronomy = calculateAstronomyData(dayDate, lat, lon);

                            d[a].civilDawn = astronomy.civilDawn;
                            d[a].civilDusk = astronomy.civilDusk;
                            d[a].nauticalDawn = astronomy.nauticalDawn;
                            d[a].nauticalDusk = astronomy.nauticalDusk;
                            d[a].astronomicalDawn = astronomy.astronomicalDawn;
                            d[a].astronomicalDusk = astronomy.astronomicalDusk;
                            d[a].dayLength = astronomy.dayLength;
                            d[a].dayLengthFormatted = astronomy.dayLengthFormatted;
                            d[a].nightLength = astronomy.nightLength;
                            d[a].nightLengthFormatted = astronomy.nightLengthFormatted;
                            d[a].solarNoon = astronomy.solarNoon;
                            if (astronomy.moonrise !== null) {
                                d[a].moonrise = astronomy.moonrise;
                            }
                            if (astronomy.moonset !== null) {
                                d[a].moonset = astronomy.moonset;
                            }
                            if (astronomy.moonVisibleDuration !== null) {
                                d[a].moonVisibleDuration = astronomy.moonVisibleDuration;
                            }
                            if (astronomy.moonVisibleDurationFormatted !== null) {
                                d[a].moonVisibleDurationFormatted = astronomy.moonVisibleDurationFormatted;
                            }
                            d[a].lunarTransit = astronomy.lunarTransit;
                        }
                        d[a].iconUrl = await this.getIconUrl(d[a].icon);
                        d[a].time = d[a].time * 1000; // Convert to milliseconds
                    }
                }
            }
            if (!this.config.minutes) {
                // Remove minute-by-minute data if not configured
                delete data.minutely;
            }
            data.lastUpdate = Date.now();
            await this.library.writeFromJson('weather', 'weather', genericStateObjects, data, true);
        } else {
            throw new Error('No data received from Pirate Weather API');
        }
    };

    /**
     * Ermittelt die URL des Icons. Es wird zuerst geprüft, ob eine Datei mit exakt dem Icon-Namen existiert.
     * Erst wenn das nicht der Fall ist, wird über Aliase bzw. eine vereinfachte Basis-Variante
     * (z. B. 'possible-thunderstorm-day' -> 'thunderstorm') gesucht. 'not-available' nur, wenn nichts gefunden wurde.
     *
     * @param icon Icon-Name aus der Pirate-Weather-API
     */
    private async getIconUrl(icon: string): Promise<string> {
        // Mapping für Aliase auf vorhandene Icons
        const aliasMap: Record<string, string> = {
            'light-rain': 'rain',
            'heavy-rain': 'rain',
            'possible-precipitation-day': 'rain',
            'possible-precipitation-night': 'rain',
            precipitation: 'rain',
            'mostly-clear-day': 'clear-day',
            'mostly-clear-night': 'clear-night',
            'mostly-cloudy-day': 'cloudy',
            'mostly-cloudy-night': 'cloudy',
            'very-light-sleet': 'sleet',
            'light-sleet': 'sleet',
            'heavy-sleet': 'sleet',
            'light-snow': 'snow',
            'heavy-snow': 'snow',
            mixed: 'rain',
            none: 'not-available',
            'Not Available': 'not-available',
        };
        const candidates: string[] = [];
        if (typeof icon === 'string' && icon) {
            const base = icon.replace(/^(possible|mostly|very-light|light|heavy)-/, '').replace(/-(day|night)$/, '');
            candidates.push(icon);
            if (icon in aliasMap) {
                candidates.push(aliasMap[icon]);
            }
            candidates.push(base);
            if (base in aliasMap) {
                candidates.push(aliasMap[base]);
            }
        }
        let file = 'not-available';
        for (const candidate of candidates) {
            if (await this.iconFileExists(candidate)) {
                file = candidate;
                break;
            }
        }
        return `/adapter/${this.name}/icons/icebear/${file}.svg`;
    }

    private async iconFileExists(name: string): Promise<boolean> {
        if (!/^[a-zA-Z0-9-]+$/.test(name)) {
            return false;
        }
        let exists = this.iconExistsCache.get(name);
        if (exists === undefined) {
            try {
                exists = await this.fileExistsAsync(`${this.name}.admin`, `icons/icebear/${name}.svg`);
            } catch {
                exists = false;
            }
            this.iconExistsCache.set(name, exists);
        }
        return exists;
    }

    private onUnload(callback: () => void): void {
        try {
            this.unload = true;
            void this.setState('info.connection', false, true);
            if (this.getWeatherLoopTimeout) {
                this.clearTimeout(this.getWeatherLoopTimeout);
            }
            for (const [controller, timeoutId] of this.fetchs.entries()) {
                try {
                    if (timeoutId) {
                        this.clearTimeout(timeoutId);
                    }
                    controller.abort();
                } catch {
                    // ignore errors during abort/clear
                }
            }
            this.fetchs.clear();

            callback();
        } catch {
            callback();
        }
    }
    private getWindBearingText(windBearing: number | undefined): string {
        if (windBearing === undefined) {
            return '';
        }
        const directions = [
            'N',
            'NNE',
            'NE',
            'ENE',
            'E',
            'ESE',
            'SE',
            'SSE',
            'S',
            'SSW',
            'SW',
            'WSW',
            'W',
            'WNW',
            'NW',
            'NNW',
        ];
        const index = Math.round((windBearing % 360) / 22.5) % 16;
        return directions[index];
    }
    async fetch(url: string, init?: RequestInit, timeout = 30_000): Promise<unknown> {
        const controller = new AbortController();

        // 30 seconds timeout
        const timeoutId = this.setTimeout(() => {
            // Abort and remove entry to avoid leak
            try {
                controller.abort();
            } catch {
                // ignore
            }
            this.fetchs.delete(controller);
        }, timeout);

        this.fetchs.set(controller, timeoutId);

        try {
            const response = await fetch(url, {
                ...init,
                method: init?.method ?? 'GET',
                signal: controller.signal,
            });
            if (response.status === 200) {
                return await response.json();
            }
            const error = new Error(`HTTP ${response.status}: ${response.statusText || 'Request failed'}`) as Error & {
                status: number;
                statusText: string;
                url: string;
            };
            error.status = response.status;
            error.statusText = response.statusText;
            error.url = url;
            throw error;
        } catch (error: any) {
            // always clear timeout and remove the controller
            const id = this.fetchs.get(controller);
            if (typeof id !== 'undefined') {
                this.clearTimeout(id);
            }
            this.fetchs.delete(controller);

            // Re-throw with more context if it's not already enhanced
            if (error.name === 'AbortError') {
                throw error;
            }
            if (!error.url) {
                const enhancedError = new Error(
                    `Fetch failed for ${url}: ${error.message || String(error)}`,
                ) as Error & {
                    originalError: any;
                    url: string;
                };
                enhancedError.originalError = error;
                enhancedError.url = url;
                throw enhancedError;
            }
            throw error;
        }
    }
}

if (require.main !== module) {
    // Export the constructor in compact mode
    module.exports = (options: Partial<utils.AdapterOptions> | undefined) => new PirateWeather(options);
} else {
    // otherwise start the instance directly
    (() => new PirateWeather())();
}
