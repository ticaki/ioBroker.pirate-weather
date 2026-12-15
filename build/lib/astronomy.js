"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var astronomy_exports = {};
__export(astronomy_exports, {
  calculateAstronomyData: () => calculateAstronomyData,
  formatDuration: () => formatDuration
});
module.exports = __toCommonJS(astronomy_exports);
var SunCalc = __toESM(require("suncalc"));
function formatDuration(milliseconds) {
  const totalSeconds = Math.round(milliseconds / 1e3);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds % 3600 / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
function calculateAstronomyData(date, latitude, longitude) {
  const sunTimes = SunCalc.getTimes(date, latitude, longitude);
  const moonTimes = SunCalc.getMoonTimes(date, latitude, longitude);
  const dayLength = sunTimes.sunset.getTime() - sunTimes.sunrise.getTime();
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  const nextSunTimes = SunCalc.getTimes(nextDay, latitude, longitude);
  const nightLength = nextSunTimes.sunrise.getTime() - sunTimes.sunset.getTime();
  let moonVisibleDuration = null;
  if (moonTimes.rise && moonTimes.set) {
    if (moonTimes.set.getTime() > moonTimes.rise.getTime()) {
      moonVisibleDuration = moonTimes.set.getTime() - moonTimes.rise.getTime();
    } else {
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      moonVisibleDuration = endOfDay.getTime() - moonTimes.rise.getTime() + (moonTimes.set.getTime() - startOfDay.getTime());
    }
  }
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
    lunarTransit
  };
}
function calculateLunarTransit(date, latitude, longitude) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);
  const start = dayStart.getTime();
  const end = dayEnd.getTime();
  const altitude = (timestamp) => SunCalc.getMoonPosition(new Date(timestamp), latitude, longitude).altitude;
  const step = 10 * 60 * 1e3;
  const times = [];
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
  let a = Math.max(start, bestTime - step);
  let b = Math.min(end, bestTime + step);
  const tolerance = 1e3;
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  calculateAstronomyData,
  formatDuration
});
//# sourceMappingURL=astronomy.js.map
