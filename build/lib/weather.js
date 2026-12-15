"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var weather_exports = {};
__export(weather_exports, {
  ICON_ALIASES: () => ICON_ALIASES,
  ICON_FALLBACK: () => ICON_FALLBACK,
  getIconCandidates: () => getIconCandidates,
  getWindBearingText: () => getWindBearingText,
  resolveIconFile: () => resolveIconFile,
  transformWeatherData: () => transformWeatherData
});
module.exports = __toCommonJS(weather_exports);
var import_astronomy = require("./astronomy");
const ICON_ALIASES = {
  "light-rain": "rain",
  "heavy-rain": "rain",
  "possible-precipitation-day": "rain",
  "possible-precipitation-night": "rain",
  precipitation: "rain",
  "mostly-clear-day": "clear-day",
  "mostly-clear-night": "clear-night",
  "mostly-cloudy-day": "cloudy",
  "mostly-cloudy-night": "cloudy",
  "very-light-sleet": "sleet",
  "light-sleet": "sleet",
  "heavy-sleet": "sleet",
  "light-snow": "snow",
  "heavy-snow": "snow",
  mixed: "rain",
  none: "not-available",
  "Not Available": "not-available"
};
const ICON_FALLBACK = "not-available";
function getIconCandidates(icon) {
  if (typeof icon !== "string" || !icon) {
    return [];
  }
  const candidates = [icon];
  if (icon in ICON_ALIASES) {
    candidates.push(ICON_ALIASES[icon]);
  }
  const base = icon.replace(/^(possible|mostly|very-light|light|heavy)-/, "").replace(/-(day|night)$/, "");
  candidates.push(base);
  if (base in ICON_ALIASES) {
    candidates.push(ICON_ALIASES[base]);
  }
  return [...new Set(candidates)];
}
async function resolveIconFile(icon, exists) {
  for (const candidate of getIconCandidates(icon)) {
    if (/^[a-zA-Z0-9-]+$/.test(candidate) && await exists(candidate)) {
      return candidate;
    }
  }
  return ICON_FALLBACK;
}
const WIND_DIRECTIONS = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW"
];
function getWindBearingText(windBearing) {
  if (windBearing === void 0) {
    return "";
  }
  const index = Math.round(windBearing % 360 / 22.5) % 16;
  return WIND_DIRECTIONS[index];
}
async function transformWeatherData(data, options) {
  var _a, _b;
  if (data.flags) {
    data.units = data.flags.units;
    data["nearest-station"] = data.flags["nearest-station"];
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
        if (options.units === "ca") {
          d[a].precipAccumulation = d[a].precipAccumulation ? Math.round(d[a].precipAccumulation * 10) : d[a].precipAccumulation;
          if (d !== data.hourly.data) {
            d[a].snowAccumulation = d[a].snowAccumulation ? Math.round(d[a].snowAccumulation * 10) : d[a].snowAccumulation;
            d[a].iceAccumulation = d[a].iceAccumulation ? Math.round(d[a].iceAccumulation * 10) : d[a].iceAccumulation;
            d[a].liquidAccumulation = d[a].liquidAccumulation ? Math.round(d[a].liquidAccumulation * 10) : d[a].liquidAccumulation;
          }
        }
        if (d === data.daily.data || d === ((_a = data.day_night) == null ? void 0 : _a.data)) {
          d[a].moonPhase = Math.round(d[a].moonPhase * 100);
          d[a].sunriseTime = d[a].sunriseTime * 1e3;
          d[a].sunsetTime = d[a].sunsetTime * 1e3;
          d[a].apparentTemperatureMinTime = d[a].apparentTemperatureMinTime * 1e3;
          d[a].apparentTemperatureMaxTime = d[a].apparentTemperatureMaxTime * 1e3;
          d[a].apparentTemperatureLowTime = d[a].apparentTemperatureLowTime * 1e3;
          d[a].apparentTemperatureHighTime = d[a].apparentTemperatureHighTime * 1e3;
          d[a].temperatureMinTime = d[a].temperatureMinTime * 1e3;
          d[a].temperatureMaxTime = d[a].temperatureMaxTime * 1e3;
          d[a].temperatureLowTime = d[a].temperatureLowTime * 1e3;
          d[a].temperatureHighTime = d[a].temperatureHighTime * 1e3;
          d[a].windGustTime = d[a].windGustTime * 1e3;
          d[a].precipIntensityMaxTime = d[a].precipIntensityMaxTime * 1e3;
          d[a].uvIndexTime = d[a].uvIndexTime * 1e3;
          d[a].rainIntensityMax = d[a].rainIntensityMax * 1e3;
          d[a].snowIntensityMax = d[a].snowIntensityMax * 1e3;
          d[a].iceIntensityMax = d[a].iceIntensityMax * 1e3;
          d[a].capeMaxTime = d[a].capeMaxTime * 1e3;
          d[a].solarMaxTime = d[a].solarMaxTime * 1e3;
          const dayDate = new Date(d[a].time * 1e3 + 12 * 60 * 60 * 1e3);
          const astronomy = (0, import_astronomy.calculateAstronomyData)(dayDate, options.latitude, options.longitude);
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
        d[a].time = d[a].time * 1e3;
      }
    }
  }
  if (!options.minutes) {
    delete data.minutely;
  }
  data.lastUpdate = (_b = options.now) != null ? _b : Date.now();
  return data;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ICON_ALIASES,
  ICON_FALLBACK,
  getIconCandidates,
  getWindBearingText,
  resolveIconFile,
  transformWeatherData
});
//# sourceMappingURL=weather.js.map
