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
  transformAlerts: () => transformAlerts,
  transformWeatherData: () => transformWeatherData
});
module.exports = __toCommonJS(weather_exports);
var import_astronomy = require("./astronomy");
var import_definition = require("./definition");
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
const DAILY_TIME_KEYS = [
  "sunriseTime",
  "sunsetTime",
  "dawnTime",
  "duskTime",
  "apparentTemperatureMinTime",
  "apparentTemperatureMaxTime",
  "apparentTemperatureLowTime",
  "apparentTemperatureHighTime",
  "temperatureMinTime",
  "temperatureMaxTime",
  "temperatureLowTime",
  "temperatureHighTime",
  "windGustTime",
  "precipIntensityMaxTime",
  "precipIntensityMinTime",
  "uvIndexTime",
  "capeMaxTime",
  "solarMaxTime",
  "smokeMaxTime",
  "fireIndexMaxTime",
  "convectiveInhibitionMaxTime",
  "kIndexMaxTime",
  "liftedIndexMinTime",
  "verticalVelocityMinTime",
  "airQualityIndexMaxTime",
  "airQualityIndexMinTime"
];
const CA_ACCUMULATION_KEYS = [
  "precipAccumulation",
  "snowAccumulation",
  "iceAccumulation",
  "liquidAccumulation"
];
function toMilliseconds(value) {
  return typeof value === "number" && value !== import_definition.MISSING_VALUE ? value * 1e3 : value;
}
function toPercent(value) {
  return typeof value === "number" && value !== import_definition.MISSING_VALUE ? Math.round(value * 100) : value;
}
function transformAlerts(alerts) {
  const list = Array.isArray(alerts) ? alerts : [];
  const data = list.map((alert) => ({
    ...alert,
    regions: Array.isArray(alert.regions) ? alert.regions.join(", ") : alert.regions,
    time: toMilliseconds(alert.time),
    expires: typeof alert.expires === "number" && alert.expires >= 0 ? alert.expires * 1e3 : null
  }));
  return { count: data.length, data };
}
async function transformWeatherData(data, options) {
  var _a, _b, _c, _d, _e, _f, _g, _h;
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
  const blocks = [(_a = data.hourly) == null ? void 0 : _a.data, (_b = data.daily) == null ? void 0 : _b.data, (_c = data.day_night) == null ? void 0 : _c.data, data.currently ? [data.currently] : []];
  for (const d of blocks) {
    if (!d || !d.length) {
      continue;
    }
    for (let a = 0; a < d.length; a++) {
      const entry = d[a];
      entry.windBearingText = entry.windBearing === import_definition.MISSING_VALUE ? import_definition.MISSING_VALUE : options.translate(getWindBearingText(entry.windBearing));
      entry.cloudCover = toPercent(entry.cloudCover);
      entry.precipProbability = toPercent(entry.precipProbability);
      entry.humidity = toPercent(entry.humidity);
      if (options.units === "ca") {
        const values = entry;
        for (const key of CA_ACCUMULATION_KEYS) {
          const value = values[key];
          if (typeof value === "number" && value && value !== import_definition.MISSING_VALUE) {
            values[key] = Math.round(value * 10);
          }
        }
      }
      if (d === ((_d = data.day_night) == null ? void 0 : _d.data)) {
        data.day_night.data[a].isDay = a % 2 === 0;
      }
      if (d === ((_e = data.daily) == null ? void 0 : _e.data)) {
        const day = data.daily.data[a];
        day.moonPhase = toPercent(day.moonPhase);
        for (const key of DAILY_TIME_KEYS) {
          day[key] = toMilliseconds(day[key]);
        }
        const dayDate = new Date(day.time * 1e3 + 12 * 60 * 60 * 1e3);
        const utcOffset = (_f = (0, import_astronomy.getUtcOffsetMinutes)(data.timezone, dayDate)) != null ? _f : typeof data.offset === "number" ? Math.round(data.offset * 60) : void 0;
        Object.assign(day, (0, import_astronomy.calculateAstronomyData)(dayDate, options.latitude, options.longitude, utcOffset));
      }
      entry.iconUrl = await options.resolveIconUrl(entry.icon);
      entry.time = toMilliseconds(entry.time);
    }
  }
  if (!options.minutes) {
    delete data.minutely;
  } else if ((_g = data.minutely) == null ? void 0 : _g.data) {
    for (const minute of data.minutely.data) {
      minute.time = toMilliseconds(minute.time);
      minute.precipProbability = toPercent(minute.precipProbability);
    }
  }
  data.alerts = transformAlerts(data.alerts);
  data.lastUpdate = (_h = options.now) != null ? _h : Date.now();
  return data;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ICON_ALIASES,
  ICON_FALLBACK,
  getIconCandidates,
  getWindBearingText,
  resolveIconFile,
  transformAlerts,
  transformWeatherData
});
//# sourceMappingURL=weather.js.map
