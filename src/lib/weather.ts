import { calculateAstronomyData } from './astronomy';
import type { PirateWeatherTestdata } from './definition';

/**
 * Mapping von API-Icon-Namen auf vorhandene Icon-Dateien, falls es keine eigene Datei gibt.
 */
export const ICON_ALIASES: Readonly<Record<string, string>> = {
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

export const ICON_FALLBACK = 'not-available';

/**
 * Liefert die Icon-Dateinamen (ohne .svg) in der Reihenfolge, in der nach einer vorhandenen Datei gesucht wird:
 * exakter Name, Alias, vereinfachter Basisname (z. B. 'possible-thunderstorm-day' -> 'thunderstorm'), dessen Alias.
 * Der Fallback 'not-available' ist nicht enthalten.
 *
 * @param icon Icon-Name aus der Pirate-Weather-API
 */
export function getIconCandidates(icon: unknown): string[] {
    if (typeof icon !== 'string' || !icon) {
        return [];
    }
    const candidates: string[] = [icon];
    if (icon in ICON_ALIASES) {
        candidates.push(ICON_ALIASES[icon]);
    }
    const base = icon.replace(/^(possible|mostly|very-light|light|heavy)-/, '').replace(/-(day|night)$/, '');
    candidates.push(base);
    if (base in ICON_ALIASES) {
        candidates.push(ICON_ALIASES[base]);
    }
    return [...new Set(candidates)];
}

/**
 * Sucht den ersten Kandidaten, für den eine Icon-Datei existiert.
 *
 * @param icon Icon-Name aus der Pirate-Weather-API
 * @param exists Prüft, ob eine Icon-Datei mit diesem Namen existiert
 */
export async function resolveIconFile(
    icon: unknown,
    exists: (name: string) => boolean | Promise<boolean>,
): Promise<string> {
    for (const candidate of getIconCandidates(icon)) {
        if (/^[a-zA-Z0-9-]+$/.test(candidate) && (await exists(candidate))) {
            return candidate;
        }
    }
    return ICON_FALLBACK;
}

const WIND_DIRECTIONS = [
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

/**
 * Windrichtung in Grad als Himmelsrichtung (16er-Rose, nicht übersetzt).
 *
 * @param windBearing Windrichtung in Grad
 */
export function getWindBearingText(windBearing: number | undefined): string {
    if (windBearing === undefined) {
        return '';
    }
    const index = Math.round((windBearing % 360) / 22.5) % 16;
    return WIND_DIRECTIONS[index];
}

export type TransformOptions = {
    /** Anzahl der Stunden, die aus hourly übernommen werden (0 = keine) */
    hours: number;
    units: 'si' | 'us' | 'ca' | 'uk';
    /** Minutenwerte behalten */
    minutes: boolean;
    latitude: number;
    longitude: number;
    /** Übersetzung der Windrichtung */
    translate: (text: string) => string;
    /** Liefert die iconUrl für einen Icon-Namen */
    resolveIconUrl: (icon: string) => string | Promise<string>;
    /** Zeitstempel für lastUpdate (Standard: Date.now()) */
    now?: number;
};

/**
 * Bereitet eine Antwort der Pirate-Weather-API für die States auf. Verändert und liefert das übergebene Objekt.
 *
 * @param data Antwort der API
 * @param options Einstellungen
 */
export async function transformWeatherData(
    data: PirateWeatherTestdata,
    options: TransformOptions,
): Promise<PirateWeatherTestdata> {
    if (data.flags) {
        data.units = data.flags.units;
        data['nearest-station'] = data.flags['nearest-station'];
        data.version = data.flags.version;
        delete data.flags;
    }
    if (data.hourly && data.hourly.data) {
        if (options.hours > 0) {
            data.hourly.data = data.hourly.data.slice(0, options.hours);
        } else {
            data.hourly.data = [];
        }
    }

    for (const d of [data.hourly.data, data.daily.data, [data.currently]]) {
        if (d && d.length) {
            for (let a = 0; a < d.length; a++) {
                d[a].windBearingText = options.translate(getWindBearingText(d[a].windBearing));
                d[a].cloudCover = Math.round(d[a].cloudCover * 100);
                d[a].precipProbability = Math.round(d[a].precipProbability * 100);
                d[a].humidity = Math.round(d[a].humidity * 100);
                if (options.units === 'ca') {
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
                    d[a].sunsetTime = d[a].sunsetTime * 1000;
                    d[a].apparentTemperatureMinTime = d[a].apparentTemperatureMinTime * 1000;
                    d[a].apparentTemperatureMaxTime = d[a].apparentTemperatureMaxTime * 1000;
                    d[a].apparentTemperatureLowTime = d[a].apparentTemperatureLowTime * 1000;
                    d[a].apparentTemperatureHighTime = d[a].apparentTemperatureHighTime * 1000;
                    d[a].temperatureMinTime = d[a].temperatureMinTime * 1000;
                    d[a].temperatureMaxTime = d[a].temperatureMaxTime * 1000;
                    d[a].temperatureLowTime = d[a].temperatureLowTime * 1000;
                    d[a].temperatureHighTime = d[a].temperatureHighTime * 1000;
                    d[a].windGustTime = d[a].windGustTime * 1000;
                    d[a].precipIntensityMaxTime = d[a].precipIntensityMaxTime * 1000;
                    d[a].uvIndexTime = d[a].uvIndexTime * 1000;
                    d[a].rainIntensityMax = d[a].rainIntensityMax * 1000;
                    d[a].snowIntensityMax = d[a].snowIntensityMax * 1000;
                    d[a].iceIntensityMax = d[a].iceIntensityMax * 1000;
                    d[a].capeMaxTime = d[a].capeMaxTime * 1000;
                    d[a].solarMaxTime = d[a].solarMaxTime * 1000;

                    // API provides time in seconds at midnight UTC
                    // Convert to milliseconds and use noon UTC to avoid any timezone boundary issues
                    const dayDate = new Date(d[a].time * 1000 + 12 * 60 * 60 * 1000);
                    const astronomy = calculateAstronomyData(dayDate, options.latitude, options.longitude);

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
                d[a].iconUrl = await options.resolveIconUrl(d[a].icon);
                d[a].time = d[a].time * 1000; // Convert to milliseconds
            }
        }
    }
    if (!options.minutes) {
        // Remove minute-by-minute data if not configured
        delete data.minutely;
    }
    data.lastUpdate = options.now ?? Date.now();
    return data;
}
