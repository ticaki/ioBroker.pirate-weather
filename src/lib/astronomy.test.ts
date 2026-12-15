import { expect } from 'chai';
import * as SunCalc from 'suncalc';
import { calculateAstronomyData, formatDuration } from './astronomy';

const MINUTE = 60 * 1000;

/**
 * Referenzwerte unabhängig von suncalc (astronomische Tabellen, z. B. timeanddate.com):
 * Berlin (52.52 N, 13.405 E), 21.06.2025: Sonnenaufgang 04:43, Sonnenuntergang 21:33, Sonnenhöchststand 13:08,
 * Beginn bürgerliche Dämmerung 03:56 (jeweils MESZ = UTC+2), Tageslänge 16:50.
 */
const BERLIN = { lat: 52.52, lon: 13.405 };
const SOLSTICE_2025 = new Date(Date.UTC(2025, 5, 21, 10, 0, 0));

function utc(h: number, m: number): number {
    return Date.UTC(2025, 5, 21, h, m, 0);
}

describe('astronomy', () => {
    describe('formatDuration', () => {
        it('formats milliseconds as HH:MM:SS', () => {
            expect(formatDuration(0)).to.equal('00:00:00');
            expect(formatDuration(3_661_000)).to.equal('01:01:01');
            expect(formatDuration(16 * 3600_000 + 50 * MINUTE)).to.equal('16:50:00');
        });

        it('rounds to full seconds', () => {
            expect(formatDuration(59_500)).to.equal('00:01:00');
            expect(formatDuration(59_499)).to.equal('00:00:59');
        });
    });

    describe('calculateAstronomyData (Berlin, summer solstice 2025)', () => {
        let result: ReturnType<typeof calculateAstronomyData>;
        before(() => {
            result = calculateAstronomyData(SOLSTICE_2025, BERLIN.lat, BERLIN.lon);
        });
        const tolerance = 3 * MINUTE;

        it('returns civil twilight close to reference value and symmetric to solar noon', () => {
            expect(result.civilDawn).to.be.closeTo(utc(1, 56), tolerance);
            expect(result.solarNoon - result.civilDawn).to.be.closeTo(result.civilDusk - result.solarNoon, 2 * MINUTE);
        });

        it('returns solar noon close to reference value', () => {
            expect(result.solarNoon).to.be.closeTo(utc(11, 8), tolerance);
        });

        it('returns day length of about 16:50 h', () => {
            expect(result.dayLength).to.be.closeTo(16 * 3600_000 + 50 * MINUTE, tolerance);
            expect(result.dayLengthFormatted).to.match(/^16:(4[7-9]|5[0-3]):\d\d$/);
        });

        it('returns night length (sunset to next sunrise) of about 7:10 h', () => {
            expect(result.nightLength).to.be.closeTo(7 * 3600_000 + 10 * MINUTE, 5 * MINUTE);
            expect(result.nightLengthFormatted).to.match(/^07:\d\d:\d\d$/);
        });

        it('has no astronomical night at 52.5 N around the summer solstice', () => {
            // Die Sonne sinkt nicht unter -18°, suncalc liefert dann keinen gültigen Zeitpunkt
            expect(Number.isFinite(result.astronomicalDawn)).to.equal(false);
            expect(Number.isFinite(result.astronomicalDusk)).to.equal(false);
        });

        it('orders twilight phases correctly', () => {
            expect(result.nauticalDawn).to.be.below(result.civilDawn);
            expect(result.civilDawn).to.be.below(result.solarNoon);
            expect(result.solarNoon).to.be.below(result.civilDusk);
            expect(result.civilDusk).to.be.below(result.nauticalDusk);
        });

        it('returns consistent moon data', () => {
            for (const key of ['moonrise', 'moonset', 'moonVisibleDuration'] as const) {
                const value = result[key];
                expect(value === null || Number.isFinite(value), `${key}=${value}`).to.equal(true);
            }
            if (result.moonVisibleDuration !== null) {
                expect(result.moonVisibleDuration).to.be.within(0, 24 * 3600_000);
                expect(result.moonVisibleDurationFormatted).to.equal(formatDuration(result.moonVisibleDuration));
            } else {
                expect(result.moonVisibleDurationFormatted).to.equal(null);
            }
        });

        it('returns lunar transit at the local maximum of the moon altitude (±1 min)', () => {
            const altitude = (t: number): number =>
                SunCalc.getMoonPosition(new Date(t), BERLIN.lat, BERLIN.lon).altitude;
            const dayStart = new Date(SOLSTICE_2025);
            dayStart.setHours(0, 0, 0, 0);
            // Brute force über drei Tage: alle lokalen Maxima in 15-Sekunden-Schritten
            const maxima: number[] = [];
            const step = 15_000;
            for (let t = dayStart.getTime() - 86_400_000; t < dayStart.getTime() + 2 * 86_400_000; t += step) {
                const alt = altitude(t);
                if (alt > altitude(t - step) && alt >= altitude(t + step)) {
                    maxima.push(t);
                }
            }
            const nearest = maxima.reduce((x, y) =>
                Math.abs(y - result.lunarTransit) < Math.abs(x - result.lunarTransit) ? y : x,
            );
            expect(result.lunarTransit).to.be.closeTo(nearest, MINUTE);
            // Am 21.06.2025 kulminiert der Mond über Berlin gegen 07:21 UTC (falls das im lokalen Tag liegt)
            if (utc(7, 21) >= dayStart.getTime() && utc(7, 21) < dayStart.getTime() + 86_400_000) {
                expect(result.lunarTransit).to.be.closeTo(utc(7, 21), 2 * MINUTE);
            }
        });
    });

    describe('calculateAstronomyData (special locations)', () => {
        it('returns about 12 h day length at the equator', () => {
            const result = calculateAstronomyData(new Date(Date.UTC(2025, 2, 20, 12)), 0, 0);
            expect(result.dayLength).to.be.closeTo(12 * 3600_000 + 7 * MINUTE, 3 * MINUTE);
        });

        it('orders all twilight phases in winter', () => {
            const r = calculateAstronomyData(new Date(Date.UTC(2025, 11, 21, 12)), BERLIN.lat, BERLIN.lon);
            const order = [
                r.astronomicalDawn,
                r.nauticalDawn,
                r.civilDawn,
                r.solarNoon,
                r.civilDusk,
                r.nauticalDusk,
                r.astronomicalDusk,
            ];
            expect(order.every(Number.isFinite)).to.equal(true);
            expect([...order].sort((a, b) => a - b)).to.deep.equal(order);
            expect(r.dayLength).to.be.closeTo(7 * 3600_000 + 40 * MINUTE, 5 * MINUTE);
        });

        it('does not throw during polar day (no sunrise/sunset)', () => {
            // Tromsø, midnight sun
            expect(() => calculateAstronomyData(SOLSTICE_2025, 69.65, 18.96)).not.to.throw();
        });
    });
});
