import { calculateAstronomyData, getUtcOffsetMinutes } from './astronomy';
import { MISSING_VALUE, type AlertData, type PirateWeatherTestdata } from './definition';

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

/** daily-Felder mit einem Zeitpunkt in UNIX-Sekunden, die in Millisekunden umgerechnet werden */
const DAILY_TIME_KEYS = [
    'sunriseTime',
    'sunsetTime',
    'dawnTime',
    'duskTime',
    'apparentTemperatureMinTime',
    'apparentTemperatureMaxTime',
    'apparentTemperatureLowTime',
    'apparentTemperatureHighTime',
    'temperatureMinTime',
    'temperatureMaxTime',
    'temperatureLowTime',
    'temperatureHighTime',
    'windGustTime',
    'precipIntensityMaxTime',
    'precipIntensityMinTime',
    'uvIndexTime',
    'capeMaxTime',
    'solarMaxTime',
    'smokeMaxTime',
    'fireIndexMaxTime',
    'convectiveInhibitionMaxTime',
    'kIndexMaxTime',
    'liftedIndexMinTime',
    'verticalVelocityMinTime',
    'airQualityIndexMaxTime',
    'airQualityIndexMinTime',
] as const;

/** Mengenfelder, die bei units=ca von cm in mm umgerechnet werden */
const CA_ACCUMULATION_KEYS = [
    'precipAccumulation',
    'snowAccumulation',
    'iceAccumulation',
    'liquidAccumulation',
] as const;

/**
 * Sekunden in Millisekunden, fehlende Werte bleiben unverändert.
 *
 * @param value UNIX-Zeit in Sekunden
 */
function toMilliseconds<T>(value: T): T {
    return (typeof value === 'number' && value !== MISSING_VALUE ? value * 1000 : value) as T;
}

/**
 * Anteil (0–1) in Prozent, fehlende Werte bleiben unverändert.
 *
 * @param value Anteil zwischen 0 und 1
 */
function toPercent<T>(value: T): T {
    return (typeof value === 'number' && value !== MISSING_VALUE ? Math.round(value * 100) : value) as T;
}

/**
 * Bereitet die Warnungen auf: Zeiten in Millisekunden (expires -999 = kein Ablauf -> null), Regionen als Text.
 *
 * @param alerts alerts-Block der API
 */
export function transformAlerts(alerts: unknown): { count: number; data: AlertData[] } {
    const list = Array.isArray(alerts) ? (alerts as AlertData[]) : [];
    const data = list.map(alert => ({
        ...alert,
        regions: Array.isArray(alert.regions) ? alert.regions.join(', ') : alert.regions,
        time: toMilliseconds(alert.time),
        expires: typeof alert.expires === 'number' && alert.expires >= 0 ? alert.expires * 1000 : null,
    }));
    return { count: data.length, data };
}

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

    const blocks = [data.hourly?.data, data.daily?.data, data.day_night?.data, data.currently ? [data.currently] : []];
    for (const d of blocks) {
        if (!d || !d.length) {
            continue;
        }
        for (let a = 0; a < d.length; a++) {
            const entry = d[a];
            entry.windBearingText =
                entry.windBearing === MISSING_VALUE
                    ? (MISSING_VALUE as unknown as string)
                    : options.translate(getWindBearingText(entry.windBearing));
            entry.cloudCover = toPercent(entry.cloudCover);
            entry.precipProbability = toPercent(entry.precipProbability);
            entry.humidity = toPercent(entry.humidity);
            if (options.units === 'ca') {
                const values = entry as unknown as Record<string, unknown>;
                for (const key of CA_ACCUMULATION_KEYS) {
                    const value = values[key];
                    if (typeof value === 'number' && value && value !== MISSING_VALUE) {
                        values[key] = Math.round(value * 10);
                    }
                }
            }
            if (d === data.day_night?.data) {
                // Laut Doku abwechselnd Tag (4:00–16:59) und Nacht (17:00–3:59), beginnend mit dem heutigen Tag
                data.day_night.data[a].isDay = a % 2 === 0;
            }
            if (d === data.daily?.data) {
                const day = data.daily.data[a];
                day.moonPhase = toPercent(day.moonPhase);
                for (const key of DAILY_TIME_KEYS) {
                    day[key] = toMilliseconds(day[key]);
                }

                // API provides the start of the local day in seconds; use local noon to stay inside that day
                const dayDate = new Date(day.time * 1000 + 12 * 60 * 60 * 1000);
                // UTC offset of the forecast location for this day (incl. daylight saving time),
                // fallback: offset from the API response, then the time zone of the ioBroker host
                const utcOffset =
                    getUtcOffsetMinutes(data.timezone, dayDate) ??
                    (typeof data.offset === 'number' ? Math.round(data.offset * 60) : undefined);
                Object.assign(day, calculateAstronomyData(dayDate, options.latitude, options.longitude, utcOffset));
            }
            entry.iconUrl = await options.resolveIconUrl(entry.icon);
            entry.time = toMilliseconds(entry.time);
        }
    }
    if (!options.minutes) {
        // Remove minute-by-minute data if not configured
        delete data.minutely;
    } else if (data.minutely?.data) {
        for (const minute of data.minutely.data) {
            minute.time = toMilliseconds(minute.time);
            minute.precipProbability = toPercent(minute.precipProbability);
        }
    }
    data.alerts = transformAlerts(data.alerts);
    data.lastUpdate = options.now ?? Date.now();
    return data;
}
