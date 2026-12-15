import * as SunCalc from 'suncalc';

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
 * Calculate astronomy data for a given date and location
 *
 * @param date The date for which to calculate astronomy data
 * @param latitude The latitude of the location
 * @param longitude The longitude of the location
 * @returns Object with astronomy data in milliseconds
 */
export function calculateAstronomyData(
    date: Date,
    latitude: number,
    longitude: number,
): {
    civilDawn: number;
    civilDusk: number;
    nauticalDawn: number;
    nauticalDusk: number;
    astronomicalDawn: number;
    astronomicalDusk: number;
    dayLength: number;
    dayLengthFormatted: string;
    nightLength: number;
    nightLengthFormatted: string;
    solarNoon: number;
    moonrise: number | null;
    moonset: number | null;
    moonVisibleDuration: number | null;
    moonVisibleDurationFormatted: string | null;
    lunarTransit: number;
} {
    // Get sun times for the day
    const sunTimes = SunCalc.getTimes(date, latitude, longitude);
    const moonTimes = SunCalc.getMoonTimes(date, latitude, longitude);

    // Calculate day length (from sunrise to sunset)
    const dayLength = sunTimes.sunset.getTime() - sunTimes.sunrise.getTime();

    // Calculate night length (from sunset to next sunrise)
    // We need to get the next day's sunrise
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    const nextSunTimes = SunCalc.getTimes(nextDay, latitude, longitude);
    const nightLength = nextSunTimes.sunrise.getTime() - sunTimes.sunset.getTime();

    // Calculate moon visible duration (from moonrise to moonset)
    let moonVisibleDuration: number | null = null;
    if (moonTimes.rise && moonTimes.set) {
        // Check if moonset is after moonrise
        if (moonTimes.set.getTime() > moonTimes.rise.getTime()) {
            moonVisibleDuration = moonTimes.set.getTime() - moonTimes.rise.getTime();
        } else {
            // Moonset is before moonrise, so moon is visible from moonrise to end of day
            // and from start of day to moonset - calculate total duration
            const endOfDay = new Date(date);
            endOfDay.setHours(23, 59, 59, 999);
            const startOfDay = new Date(date);
            startOfDay.setHours(0, 0, 0, 0);
            moonVisibleDuration =
                endOfDay.getTime() - moonTimes.rise.getTime() + (moonTimes.set.getTime() - startOfDay.getTime());
        }
    }

    // Calculate lunar transit (highest point of the moon)
    const lunarTransit = calculateLunarTransit(date, latitude, longitude);

    return {
        civilDawn: sunTimes.dawn.getTime(),
        civilDusk: sunTimes.dusk.getTime(),
        nauticalDawn: sunTimes.nauticalDawn.getTime(),
        nauticalDusk: sunTimes.nauticalDusk.getTime(),
        astronomicalDawn: sunTimes.nightEnd.getTime(),
        astronomicalDusk: sunTimes.night.getTime(),
        dayLength,
        dayLengthFormatted: formatDuration(dayLength),
        nightLength,
        nightLengthFormatted: formatDuration(nightLength),
        solarNoon: sunTimes.solarNoon.getTime(),
        moonrise: moonTimes.rise ? moonTimes.rise.getTime() : null,
        moonset: moonTimes.set ? moonTimes.set.getTime() : null,
        moonVisibleDuration,
        moonVisibleDurationFormatted: moonVisibleDuration !== null ? formatDuration(moonVisibleDuration) : null,
        lunarTransit,
    };
}

/**
 * Calculate lunar transit (moon highest point) of the given local day.
 * Coarse scan in 10-minute steps to find the local maximum of the moon altitude, then
 * golden-section search around it with 1-second precision. If there is no transit on
 * this day (it falls on the previous/next day), the higher day boundary is returned.
 *
 * @param date The date for which to calculate lunar transit
 * @param latitude The latitude of the location
 * @param longitude The longitude of the location
 * @returns Timestamp of lunar transit in milliseconds
 */
function calculateLunarTransit(date: Date, latitude: number, longitude: number): number {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    const start = dayStart.getTime();
    const end = dayEnd.getTime();

    const altitude = (timestamp: number): number =>
        SunCalc.getMoonPosition(new Date(timestamp), latitude, longitude).altitude;

    // Coarse scan: prefer a real local maximum (meridian transit) inside the day,
    // fall back to the highest boundary if the transit falls on the previous/next day
    const step = 10 * 60 * 1000;
    const times: number[] = [];
    for (let t = start; t < end; t += step) {
        times.push(t);
    }
    times.push(end);
    const alts = times.map(altitude);
    let bestIndex = -1;
    for (let i = 1; i < times.length - 1; i++) {
        if (alts[i] >= alts[i - 1] && alts[i] >= alts[i + 1] && (bestIndex < 0 || alts[i] > alts[bestIndex])) {
            bestIndex = i;
        }
    }
    if (bestIndex < 0) {
        return alts[0] >= alts[alts.length - 1] ? start : end;
    }
    const bestTime = times[bestIndex];
    const bestAltitude = alts[bestIndex];

    // Golden-section search in the bracket around the coarse maximum
    let a = Math.max(start, bestTime - step);
    let b = Math.min(end, bestTime + step);
    const tolerance = 1000; // 1 second
    const invPhi = (Math.sqrt(5) - 1) / 2;
    let c = b - invPhi * (b - a);
    let d = a + invPhi * (b - a);
    let fc = altitude(c);
    let fd = altitude(d);
    while (b - a > tolerance) {
        if (fc > fd) {
            b = d;
            d = c;
            fd = fc;
            c = b - invPhi * (b - a);
            fc = altitude(c);
        } else {
            a = c;
            c = d;
            fc = fd;
            d = a + invPhi * (b - a);
            fd = altitude(d);
        }
    }
    const result = Math.round((a + b) / 2);
    return altitude(result) >= bestAltitude ? result : bestTime;
}
