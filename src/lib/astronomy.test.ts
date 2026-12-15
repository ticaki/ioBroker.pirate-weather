import { expect } from 'chai';
import { calculateAstronomyData, formatDuration, getUtcOffsetMinutes, type AstronomyData } from './astronomy';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
/** Referenzwerte sind auf ganze Minuten gerundet */
const TOLERANCE = 2 * MINUTE;

const BERLIN = { lat: 52.52, lon: 13.405 };
const TROMSO = { lat: 69.65, lon: 18.96 };

/**
 * Unabhängige Referenzwerte (UTC, abgerufen 2026-12-15):
 * - U.S. Naval Observatory: https://aa.usno.navy.mil/api/rstt/oneday?date=<Datum>&coords=<lat,lon>&tz=<offset>
 *   (bürgerliche Dämmerung, Sonnenhöchststand, Mondaufgang, Mondtransit, Monduntergang)
 * - timeanddate.com: https://www.timeanddate.com/sun/germany/berlin?month=<m>&year=2025
 *   (nautische und astronomische Dämmerung, Tageslänge; dort in Ortszeit, hier nach UTC umgerechnet)
 * null = Ereignis findet an diesem Tag nicht statt.
 */
type Reference = Partial<Record<keyof AstronomyData, string | null>> & { dayLengthExact?: string };

const BERLIN_UTC_DAYS: Record<string, Reference> = {
    // Sommersonnenwende: keine astronomische Nacht, Monduntergang vor Mondaufgang
    '2025-06-21': {
        astronomicalDawn: null,
        astronomicalDusk: null,
        nauticalDawn: '00:29',
        civilDawn: '01:53',
        solarNoon: '11:08',
        civilDusk: '20:24',
        nauticalDusk: '21:47',
        lunarTransit: '07:07',
        moonset: '15:00',
        moonrise: '23:54',
        dayLengthExact: '16:50:03',
    },
    // Wintersonnenwende: alle Dämmerungsphasen, Mondaufgang vor Monduntergang
    '2025-12-21': {
        astronomicalDawn: '05:07',
        nauticalDawn: '05:49',
        civilDawn: '06:33',
        solarNoon: '11:05',
        civilDusk: '15:36',
        nauticalDusk: '16:20',
        astronomicalDusk: '17:02',
        moonrise: '08:56',
        lunarTransit: '12:16',
        moonset: '15:42',
        dayLengthExact: '07:39:06',
    },
    // Tagundnachtgleiche: kein Mondaufgang an diesem Tag
    '2025-03-20': {
        astronomicalDawn: '03:12',
        nauticalDawn: '03:54',
        civilDawn: '04:35',
        solarNoon: '11:14',
        civilDusk: '17:54',
        nauticalDusk: '18:34',
        astronomicalDusk: '19:16',
        lunarTransit: '03:16',
        moonset: '06:45',
        moonrise: null,
        dayLengthExact: '12:11:09',
    },
};

function at(day: string, time: string): number {
    return new Date(`${day}T${time}:00Z`).getTime();
}

function durationMs(hms: string): number {
    const [h, m, s] = hms.split(':').map(Number);
    return (h * 3600 + m * 60 + (s || 0)) * 1000;
}

function noonUtc(day: string): Date {
    return new Date(`${day}T12:00:00Z`);
}

describe('astronomy', () => {
    describe('formatDuration', () => {
        it('formats milliseconds as HH:MM:SS', () => {
            expect(formatDuration(0)).to.equal('00:00:00');
            expect(formatDuration(3_661_000)).to.equal('01:01:01');
            expect(formatDuration(24 * HOUR)).to.equal('24:00:00');
        });

        it('rounds to full seconds', () => {
            expect(formatDuration(59_500)).to.equal('00:01:00');
            expect(formatDuration(59_499)).to.equal('00:00:59');
        });
    });

    describe('getUtcOffsetMinutes', () => {
        it('returns the offset including daylight saving time', () => {
            expect(getUtcOffsetMinutes('Europe/Berlin', new Date('2025-06-21T12:00:00Z'))).to.equal(120);
            expect(getUtcOffsetMinutes('Europe/Berlin', new Date('2025-12-21T12:00:00Z'))).to.equal(60);
            expect(getUtcOffsetMinutes('America/New_York', new Date('2025-12-21T12:00:00Z'))).to.equal(-300);
        });

        it('handles non-full-hour offsets and UTC', () => {
            expect(getUtcOffsetMinutes('Asia/Kolkata', new Date('2025-06-21T12:00:00Z'))).to.equal(330);
            expect(getUtcOffsetMinutes('America/St_Johns', new Date('2025-12-21T12:00:00Z'))).to.equal(-210);
            expect(getUtcOffsetMinutes('UTC', new Date('2025-06-21T12:00:00Z'))).to.equal(0);
        });

        it('returns undefined for unknown or missing time zones', () => {
            expect(getUtcOffsetMinutes('Not/AZone', new Date())).to.equal(undefined);
            expect(getUtcOffsetMinutes(undefined, new Date())).to.equal(undefined);
        });
    });

    for (const [day, ref] of Object.entries(BERLIN_UTC_DAYS)) {
        describe(`calculateAstronomyData: Berlin ${day} (UTC day) against USNO/timeanddate`, () => {
            let result: AstronomyData;
            before(() => {
                result = calculateAstronomyData(noonUtc(day), BERLIN.lat, BERLIN.lon, 0);
            });

            for (const [key, expected] of Object.entries(ref)) {
                if (key === 'dayLengthExact') {
                    continue;
                }
                it(`${key} = ${expected === null ? 'null' : `${expected} UTC`}`, () => {
                    const actual = result[key as keyof AstronomyData];
                    if (expected === null) {
                        expect(actual).to.equal(null);
                    } else {
                        expect(actual).to.be.a('number');
                        expect(actual).to.be.closeTo(at(day, expected), TOLERANCE);
                    }
                });
            }

            it(`dayLength = ${ref.dayLengthExact}`, () => {
                expect(result.dayLength).to.be.closeTo(durationMs(ref.dayLengthExact!), MINUTE);
                expect(result.dayLengthFormatted).to.equal(formatDuration(result.dayLength!));
            });

            it('nightLength = sunset until next sunrise', () => {
                expect(result.nightLength).to.be.closeTo(24 * HOUR - result.dayLength!, 10 * MINUTE);
                expect(result.nightLengthFormatted).to.equal(formatDuration(result.nightLength!));
            });
        });
    }

    describe('calculateAstronomyData: moon visible duration', () => {
        it('moonrise before moonset: rise until set (Berlin 2025-12-21)', () => {
            const r = calculateAstronomyData(noonUtc('2025-12-21'), BERLIN.lat, BERLIN.lon, 0);
            // 08:56 - 15:42
            expect(r.moonVisibleDuration).to.be.closeTo(6 * HOUR + 46 * MINUTE, TOLERANCE);
            expect(r.moonVisibleDurationFormatted).to.equal(formatDuration(r.moonVisibleDuration!));
        });

        it('moonset before moonrise: start of day until set plus rise until end of day (Berlin 2025-06-21)', () => {
            const r = calculateAstronomyData(noonUtc('2025-06-21'), BERLIN.lat, BERLIN.lon, 0);
            // 00:00 - 15:00 and 23:54 - 24:00
            expect(r.moonVisibleDuration).to.be.closeTo(15 * HOUR + 6 * MINUTE, TOLERANCE);
        });

        it('only moonset: start of day until set (Berlin 2025-03-20)', () => {
            const r = calculateAstronomyData(noonUtc('2025-03-20'), BERLIN.lat, BERLIN.lon, 0);
            // 00:00 - 06:45
            expect(r.moonVisibleDuration).to.be.closeTo(6 * HOUR + 45 * MINUTE, TOLERANCE);
        });
    });

    describe('calculateAstronomyData: local calendar day', () => {
        // USNO mit tz=2: Berlin 21.06.2025 (MESZ) Mondaufgang 01:37, Transit 09:07, Untergang 17:00 Ortszeit
        it('uses the local day of the given UTC offset (Berlin, CEST)', () => {
            const r = calculateAstronomyData(new Date('2025-06-21T10:00:00Z'), BERLIN.lat, BERLIN.lon, 120);
            expect(r.moonrise).to.be.closeTo(at('2025-06-20', '23:37'), TOLERANCE);
            expect(r.lunarTransit).to.be.closeTo(at('2025-06-21', '07:07'), TOLERANCE);
            expect(r.moonset).to.be.closeTo(at('2025-06-21', '15:00'), TOLERANCE);
            expect(r.civilDawn).to.be.closeTo(at('2025-06-21', '01:53'), TOLERANCE);
            // 01:37 - 17:00 Ortszeit
            expect(r.moonVisibleDuration).to.be.closeTo(15 * HOUR + 23 * MINUTE, TOLERANCE);
        });

        it('does not depend on the time zone of the ioBroker host when an offset is given', () => {
            const original = process.env.TZ;
            const results: AstronomyData[] = [];
            try {
                for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
                    process.env.TZ = tz;
                    results.push(calculateAstronomyData(new Date('2025-06-21T10:00:00Z'), BERLIN.lat, BERLIN.lon, 120));
                }
            } finally {
                if (original === undefined) {
                    delete process.env.TZ;
                } else {
                    process.env.TZ = original;
                }
            }
            expect(results[1]).to.deep.equal(results[0]);
            expect(results[2]).to.deep.equal(results[0]);
        });
    });

    describe('calculateAstronomyData: polar regions (Tromsø)', () => {
        it('polar day: 24 h day, no night, no twilight (2025-06-21)', () => {
            const r = calculateAstronomyData(noonUtc('2025-06-21'), TROMSO.lat, TROMSO.lon, 0);
            expect(r.dayLength).to.equal(24 * HOUR);
            expect(r.dayLengthFormatted).to.equal('24:00:00');
            expect(r.nightLength).to.equal(0);
            expect(r.civilDawn).to.equal(null);
            expect(r.civilDusk).to.equal(null);
            // USNO: Monduntergang 17:08, Mondaufgang 20:49 UTC
            expect(r.moonset).to.be.closeTo(at('2025-06-21', '17:08'), TOLERANCE);
            expect(r.moonrise).to.be.closeTo(at('2025-06-21', '20:49'), TOLERANCE);
            expect(r.lunarTransit).to.be.closeTo(at('2025-06-21', '06:43'), TOLERANCE);
        });

        it('polar night: no day, 24 h night (2025-12-21)', () => {
            const r = calculateAstronomyData(noonUtc('2025-12-21'), TROMSO.lat, TROMSO.lon, 0);
            expect(r.dayLength).to.equal(0);
            expect(r.nightLength).to.equal(24 * HOUR);
        });
    });
});
