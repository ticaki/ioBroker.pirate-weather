import * as SunCalc from 'suncalc';

const DAY = 24 * 60 * 60 * 1000;

/**
 * Convert milliseconds to human-readable format HH:MM:SS
 *
 * @param milliseconds Duration in milliseconds
 * @returns Formatted string in HH:MM:SS format
 */
export function formatDuration(milliseconds: number): string {
    const totalSeconds = Math.round(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * UTC offset in minutes (positive east of UTC) of an IANA time zone at a given instant.
 * Returns undefined if the time zone is unknown.
 *
 * @param timeZone IANA time zone, e.g. 'Europe/Berlin'
 * @param date Instant for which the offset applies (daylight saving time)
 */
export function getUtcOffsetMinutes(timeZone: string | undefined, date: Date): number | undefined {
    if (!timeZone) {
        return undefined;
    }
    try {
        const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
            .formatToParts(date)
            .find(p => p.type === 'timeZoneName')?.value;
        if (name === 'GMT') {
            return 0;
        }
        const m = name && /^GMT([+-])(\d{1,2})(?::(\d{2}))?$/.exec(name);
        if (!m) {
            return undefined;
        }
        return (m[1] === '-' ? -1 : 1) * (parseInt(m[2], 10) * 60 + parseInt(m[3] ?? '0', 10));
    } catch {
        return undefined;
    }
}

export type AstronomyData = {
    civilDawn: number | null;
    civilDusk: number | null;
    nauticalDawn: number | null;
    nauticalDusk: number | null;
    astronomicalDawn: number | null;
    astronomicalDusk: number | null;
    dayLength: number | null;
    dayLengthFormatted: string | null;
    nightLength: number | null;
    nightLengthFormatted: string | null;
    solarNoon: number;
    moonrise: number | null;
    moonset: number | null;
    moonVisibleDuration: number | null;
    moonVisibleDurationFormatted: string | null;
    lunarTransit: number | null;
};

const ms = (d: Date | null | undefined): number | null => (d ? d.getTime() : null);

/**
 * Calculate astronomy data for the local calendar day containing `date`.
 * Events that do not happen on that day (e.g. no astronomical night in summer, polar day,
 * no moonrise) are returned as null.
 *
 * @param date A point in time within the requested day (preferably around noon)
 * @param latitude The latitude of the location
 * @param longitude The longitude of the location
 * @param utcOffset UTC offset of the location in minutes (positive east of UTC). Default: runtime time zone
 * @returns Object with astronomy data in milliseconds
 */
export function calculateAstronomyData(
    date: Date,
    latitude: number,
    longitude: number,
    utcOffset: number = -date.getTimezoneOffset(),
): AstronomyData {
    const sunTimes = SunCalc.getTimes(date, latitude, longitude, 0, utcOffset);
    const nextSunTimes = SunCalc.getTimes(new Date(date.getTime() + DAY), latitude, longitude, 0, utcOffset);
    const moonTimes = SunCalc.getMoonTimes(date, latitude, longitude, utcOffset);

    // Start/end of the local calendar day
    const dayStart = Math.floor((date.getTime() + utcOffset * 60_000) / DAY) * DAY - utcOffset * 60_000;
    const dayEnd = dayStart + DAY;

    // Day length: sunrise to sunset; polar day = 24 h, polar night = 0
    let dayLength: number | null = null;
    if (sunTimes.sunrise && sunTimes.sunset) {
        dayLength = sunTimes.sunset.getTime() - sunTimes.sunrise.getTime();
    } else if (sunTimes.alwaysUp) {
        dayLength = DAY;
    } else if (sunTimes.alwaysDown) {
        dayLength = 0;
    }

    // Night length: sunset to next sunrise; polar day = 0, polar night = 24 h
    let nightLength: number | null = null;
    if (sunTimes.sunset && nextSunTimes.sunrise) {
        nightLength = nextSunTimes.sunrise.getTime() - sunTimes.sunset.getTime();
    } else if (sunTimes.alwaysUp) {
        nightLength = 0;
    } else if (sunTimes.alwaysDown) {
        nightLength = DAY;
    }

    // Time the moon is above the horizon during this day
    const rise = ms(moonTimes.rise);
    const set = ms(moonTimes.set);
    let moonVisibleDuration: number | null = null;
    if (moonTimes.alwaysUp) {
        moonVisibleDuration = DAY;
    } else if (moonTimes.alwaysDown) {
        moonVisibleDuration = 0;
    } else if (rise !== null && set !== null) {
        // set before rise: visible from start of day to moonset and from moonrise to end of day
        moonVisibleDuration = set > rise ? set - rise : set - dayStart + (dayEnd - rise);
    } else if (rise !== null) {
        moonVisibleDuration = dayEnd - rise;
    } else if (set !== null) {
        moonVisibleDuration = set - dayStart;
    }

    return {
        civilDawn: ms(sunTimes.dawn),
        civilDusk: ms(sunTimes.dusk),
        nauticalDawn: ms(sunTimes.nauticalDawn),
        nauticalDusk: ms(sunTimes.nauticalDusk),
        astronomicalDawn: ms(sunTimes.nightEnd),
        astronomicalDusk: ms(sunTimes.night),
        dayLength,
        dayLengthFormatted: dayLength !== null ? formatDuration(dayLength) : null,
        nightLength,
        nightLengthFormatted: nightLength !== null ? formatDuration(nightLength) : null,
        solarNoon: sunTimes.solarNoon.getTime(),
        moonrise: rise,
        moonset: set,
        moonVisibleDuration,
        moonVisibleDurationFormatted: moonVisibleDuration !== null ? formatDuration(moonVisibleDuration) : null,
        lunarTransit: ms(moonTimes.transit),
    };
}
