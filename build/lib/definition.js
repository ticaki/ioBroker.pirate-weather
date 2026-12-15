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
var definition_exports = {};
__export(definition_exports, {
  Defaults: () => Defaults,
  MISSING_VALUE: () => MISSING_VALUE,
  defaultChannel: () => defaultChannel,
  genericStateObjects: () => genericStateObjects,
  setUnits: () => setUnits
});
module.exports = __toCommonJS(definition_exports);
const MISSING_VALUE = -999;
function numberState(name, role = "value", unit, desc) {
  return {
    _id: "",
    type: "state",
    common: {
      name,
      type: "number",
      role,
      read: true,
      write: false,
      ...unit ? { unit } : {},
      ...desc ? { desc } : {}
    },
    native: {}
  };
}
function dateState(name, role = "date", desc) {
  return numberState(name, role, void 0, desc);
}
function textState(name, role = "text", desc) {
  return {
    _id: "",
    type: "state",
    common: {
      name,
      type: "string",
      role,
      read: true,
      write: false,
      ...desc ? { desc } : {}
    },
    native: {}
  };
}
function booleanState(name, role = "indicator", desc) {
  return {
    _id: "",
    type: "state",
    common: {
      name,
      type: "boolean",
      role,
      read: true,
      write: false,
      ...desc ? { desc } : {}
    },
    native: {}
  };
}
function folder(name) {
  return {
    _id: "",
    type: "folder",
    common: {
      name
    },
    native: {}
  };
}
const DESC = {
  apparentTemperature: "Felt temperature taking wind, humidity and solar radiation into account (Steadman method, calculated by Pirate Weather).",
  feelsLike: "Felt temperature taken directly from the GFS/NBM weather models.",
  nearestStormDistance: "Approximate distance to the nearest storm (precipitation of at least 0.2 mm/h liquid water equivalent).",
  nearestStormBearing: "Approximate direction in which the nearest storm is moving (0\xB0 = north).",
  ozone: "Total amount of ozone in the atmospheric column in Dobson units.",
  smoke: "Concentration of smoke near the ground (8 m).",
  solar: "Downward short-wave radiation (global radiation).",
  cape: "Convective available potential energy: energy available to rising air parcels. The higher the value, the stronger thunderstorms can become (about 1000 J/kg moderate, above 2500 J/kg high).",
  fireIndex: "Fosberg fire weather index (0\u2013100) calculated from temperature, humidity and wind. It only considers the weather, not the vegetation.",
  precipIntensity: "Always given as liquid water equivalent (5 cm of snow per hour corresponds to about 5 mm/h).",
  precipIntensityError: "Standard deviation of the precipitation intensity in the ensemble forecast.",
  precipAccumulation: "Total amount of precipitation expected for the period; snow is counted as snow depth.",
  convectiveInhibition: "Energy that prevents air parcels from rising (CIN). The values are zero or negative: the more negative, the harder it is for showers and thunderstorms to develop (from about -50 J/kg moderate, below -200 J/kg strong inhibition).",
  kIndex: "Thunderstorm index from the temperature lapse rate and humidity between 850 and 500 hPa. Rough guide: below 20 thunderstorms unlikely, 20\u201330 isolated to scattered, 30\u201340 numerous, above 40 almost certain.",
  liftedIndex: "Temperature difference at 500 hPa between the surrounding air and an air parcel lifted from the ground. Negative values mean unstable air: 0 to -3 slightly, -3 to -6 moderately, below -6 very unstable.",
  verticalVelocity: "Vertical pressure velocity (omega). Negative values mean rising air (favours clouds and precipitation), positive values mean sinking air.",
  airQualityIndex: "The scale depends on the units setting: si = European CAQI, us = US EPA AQI, ca = Canadian AQHI, uk = UK DAQI.",
  moonPhase: "Lunation: 0 = new moon, 25 = first quarter, 50 = full moon, 75 = last quarter.",
  temperatureHigh: "Highest temperature during the day (6:00 to 18:00 local time).",
  temperatureLow: "Lowest temperature overnight (18:00 to 6:00 local time).",
  temperatureMin: "Lowest temperature of the calendar day (0:00 to 23:59 local time).",
  temperatureMax: "Highest temperature of the calendar day (0:00 to 23:59 local time).",
  convectiveInhibitionMax: "Weakest inhibition of the day, i.e. the value closest to zero.",
  verticalVelocityMin: "Strongest upward motion of the day (most negative value).",
  dawnTimeApi: "Sun 6\xB0 below the horizon in the morning, as delivered by Pirate Weather.",
  duskTimeApi: "Sun 6\xB0 below the horizon in the evening, as delivered by Pirate Weather.",
  civilTwilight: "Sun 6\xB0 below the horizon. Empty if it does not occur on this day.",
  nauticalTwilight: "Sun 12\xB0 below the horizon. Empty if it does not occur on this day.",
  astronomicalTwilight: "Sun 18\xB0 below the horizon. Empty if it does not occur on this day (e.g. in summer).",
  lunarTransit: "Time at which the moon crosses the meridian and reaches its highest point.",
  nearestStation: "Distance to the nearest DWD MOSMIX station; -999 if there is none.",
  dayNightTime: "Day periods last from 4:00 to 16:59, night periods from 17:00 to 3:59 local time. The entries alternate, starting with the day period of today.",
  dayNightIsDay: "true = day period (4:00 to 16:59), false = night period (17:00 to 3:59).",
  alertSeverity: "Extreme, Severe, Moderate, Minor or Unknown.",
  alertExpires: "Empty if the alert has no expiry time."
};
const StormData = {
  nearestStormDistance: numberState("Nearest storm distance", "value.distance", "km", DESC.nearestStormDistance),
  nearestStormBearing: numberState("Nearest storm bearing", "value", "\xB0", DESC.nearestStormBearing)
};
const TemperatureData = {
  temperature: numberState("Temperature", "value.temperature", "\xB0C"),
  apparentTemperature: numberState(
    "Apparent temperature",
    "value.temperature.feelslike",
    "\xB0C",
    DESC.apparentTemperature
  ),
  dewPoint: numberState("Dew point", "value.temperature.dewpoint", "\xB0C"),
  humidity: numberState("Relative humidity", "value.humidity", "%"),
  feelsLike: numberState("Feels-like temperature (model)", "value.temperature", "\xB0C", DESC.feelsLike)
};
const WindData = {
  windSpeed: numberState("Wind speed", "value.speed.wind", "m/s"),
  windGust: numberState("Wind gust", "value.speed.wind.gust", "m/s"),
  windBearing: numberState("Wind direction", "value.direction.wind", "\xB0"),
  windBearingText: textState("Wind direction (compass point)", "weather.direction.wind")
};
const PressureVisibilityOzoneData = {
  pressure: numberState("Air pressure (sea level)", "value.pressure", "hPa"),
  visibility: numberState("Visibility", "value.distance.visibility", "km"),
  ozone: numberState("Ozone (total column)", "value", "DU", DESC.ozone),
  smoke: numberState("Smoke", "value", "\xB5g/m\xB3", DESC.smoke),
  solar: numberState("Solar radiation", "value", "W/m\xB2", DESC.solar),
  cape: numberState("CAPE", "value", "J/kg", DESC.cape)
};
const CloudUvData = {
  cloudCover: numberState("Cloud cover", "value.clouds", "%"),
  uvIndex: numberState("UV index", "value.uv"),
  fireIndex: numberState("Fire weather index", "value", void 0, DESC.fireIndex)
};
const StabilityData = {
  convectiveInhibition: numberState("Convective inhibition (CIN)", "value", "J/kg", DESC.convectiveInhibition),
  kIndex: numberState("K-index", "value", "\xB0C", DESC.kIndex),
  liftedIndex: numberState("Lifted index", "value", "\xB0C", DESC.liftedIndex),
  verticalVelocity: numberState("Vertical velocity", "value", "Pa/s", DESC.verticalVelocity),
  airQualityIndex: numberState("Air quality index", "value", void 0, DESC.airQualityIndex)
};
const MetaData = {
  summary: textState("Summary", "weather.title"),
  icon: textState("Icon", "weather.icon.name"),
  iconUrl: textState("Icon URL", "weather.icon")
};
const PrecipitationData = {
  precipIntensity: numberState("Precipitation intensity", "value.precipitation", "mm/h", DESC.precipIntensity),
  precipProbability: numberState("Precipitation probability", "value", "%"),
  precipIntensityError: numberState("Precipitation intensity uncertainty", "value", "mm", DESC.precipIntensityError),
  precipAccumulation: numberState("Precipitation amount", "value", "cm", DESC.precipAccumulation),
  precipType: textState("Precipitation type"),
  liquidAccumulation: numberState("Liquid precipitation amount", "value", "cm"),
  snowAccumulation: numberState("Snowfall amount", "value", "cm"),
  iceAccumulation: numberState("Ice amount", "value", "cm"),
  rainIntensity: numberState("Rain intensity", "value", "mm/h"),
  snowIntensity: numberState("Snow intensity", "value", "mm/h"),
  iceIntensity: numberState("Ice intensity", "value", "mm/h"),
  rainIntensityMax: numberState("Rain intensity (max)", "value", "mm/h"),
  snowIntensityMax: numberState("Snow intensity (max)", "value", "mm/h"),
  iceIntensityMax: numberState("Ice intensity (max)", "value", "mm/h")
};
const SleetIntensity = numberState("Sleet intensity", "value", "mm/h");
const defaultChannel = {
  _id: "",
  type: "channel",
  common: {
    name: "Hey no description... "
  },
  native: {}
};
const genericStateObjects = {
  default: {
    _id: "No_definition",
    type: "state",
    common: {
      name: "StateObjects.state",
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  customString: {
    _id: "User_State",
    type: "state",
    common: {
      name: "StateObjects.customString",
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  weather: {
    _channel: folder("Weather"),
    hourly: {
      ...PrecipitationData,
      ...MetaData,
      ...WindData,
      ...TemperatureData,
      ...PressureVisibilityOzoneData,
      ...CloudUvData,
      ...StormData,
      ...StabilityData,
      _channel: folder("Hourly"),
      _array: folder("Hourly"),
      time: dateState("Start of the hour")
    },
    daily: {
      ...WindData,
      ...MetaData,
      ...PrecipitationData,
      _channel: folder("Daily"),
      _array: folder("Daily"),
      temperature: TemperatureData.temperature,
      apparentTemperature: TemperatureData.apparentTemperature,
      time: dateState("Start of the day"),
      sunriseTime: dateState("Sunrise", "date.sunrise"),
      sunsetTime: dateState("Sunset", "date.sunset"),
      moonPhase: numberState("Moon phase", "value", "%", DESC.moonPhase),
      precipIntensity: PrecipitationData.precipIntensity,
      precipIntensityMax: numberState("Precipitation intensity (max)", "value", "mm/h"),
      precipIntensityMaxTime: dateState("Time of max. precipitation intensity"),
      precipIntensityMin: numberState("Precipitation intensity (min)", "value", "mm/h"),
      precipIntensityMinTime: dateState("Time of min. precipitation intensity"),
      precipProbability: PrecipitationData.precipProbability,
      precipAccumulation: PrecipitationData.precipAccumulation,
      precipType: PrecipitationData.precipType,
      temperatureHigh: numberState(
        "Temperature (daytime high)",
        "value.temperature.max",
        "\xB0C",
        DESC.temperatureHigh
      ),
      temperatureHighTime: dateState("Time of daytime high temperature"),
      temperatureLow: numberState(
        "Temperature (overnight low)",
        "value.temperature.min",
        "\xB0C",
        DESC.temperatureLow
      ),
      temperatureLowTime: dateState("Time of overnight low temperature"),
      apparentTemperatureHigh: numberState(
        "Apparent temperature (high)",
        "value.temperature.feelslike.max",
        "\xB0C"
      ),
      apparentTemperatureHighTime: dateState("Time of high apparent temperature"),
      apparentTemperatureLow: numberState("Apparent temperature (low)", "value.temperature.feelslike.min", "\xB0C"),
      apparentTemperatureLowTime: dateState("Time of low apparent temperature"),
      dewPoint: TemperatureData.dewPoint,
      humidity: TemperatureData.humidity,
      pressure: PressureVisibilityOzoneData.pressure,
      windGustTime: dateState("Time of max. wind gust"),
      cloudCover: CloudUvData.cloudCover,
      uvIndex: CloudUvData.uvIndex,
      uvIndexTime: dateState("Time of max. UV index"),
      visibility: PressureVisibilityOzoneData.visibility,
      temperatureMin: numberState("Temperature (min)", "value.temperature.min", "\xB0C", DESC.temperatureMin),
      temperatureMinTime: dateState("Time of min. temperature"),
      temperatureMax: numberState("Temperature (max)", "value.temperature.max", "\xB0C", DESC.temperatureMax),
      temperatureMaxTime: dateState("Time of max. temperature"),
      apparentTemperatureMin: numberState("Apparent temperature (min)", "value.temperature.feelslike.min", "\xB0C"),
      apparentTemperatureMinTime: dateState("Time of min. apparent temperature"),
      apparentTemperatureMax: numberState("Apparent temperature (max)", "value.temperature.feelslike.max", "\xB0C"),
      apparentTemperatureMaxTime: dateState("Time of max. apparent temperature"),
      dawnTime: dateState("Dawn (API)", "date", DESC.dawnTimeApi),
      duskTime: dateState("Dusk (API)", "date", DESC.duskTimeApi),
      smokeMax: numberState("Smoke (max)", "value", "\xB5g/m\xB3", DESC.smoke),
      smokeMaxTime: dateState("Time of max. smoke"),
      liquidAccumulation: PrecipitationData.liquidAccumulation,
      snowAccumulation: PrecipitationData.snowAccumulation,
      iceAccumulation: PrecipitationData.iceAccumulation,
      fireIndexMax: numberState("Fire weather index (max)", "value", void 0, DESC.fireIndex),
      fireIndexMaxTime: dateState("Time of max. fire weather index"),
      civilDawn: dateState("Civil dawn", "date", DESC.civilTwilight),
      civilDusk: dateState("Civil dusk", "date", DESC.civilTwilight),
      nauticalDawn: dateState("Nautical dawn", "date", DESC.nauticalTwilight),
      nauticalDusk: dateState("Nautical dusk", "date", DESC.nauticalTwilight),
      astronomicalDawn: dateState("Astronomical dawn", "date", DESC.astronomicalTwilight),
      astronomicalDusk: dateState("Astronomical dusk", "date", DESC.astronomicalTwilight),
      dayLength: numberState("Day length", "value", "ms"),
      dayLengthFormatted: textState("Day length (hh:mm:ss)"),
      solarNoon: dateState("Solar noon"),
      moonrise: dateState("Moonrise"),
      moonset: dateState("Moonset"),
      lunarTransit: dateState("Lunar transit", "date", DESC.lunarTransit),
      nightLength: numberState("Night length", "value", "ms"),
      nightLengthFormatted: textState("Night length (hh:mm:ss)"),
      moonVisibleDuration: numberState("Moon visibility duration", "value", "ms"),
      moonVisibleDurationFormatted: textState("Moon visibility duration (hh:mm:ss)"),
      solar: PressureVisibilityOzoneData.solar,
      cape: PressureVisibilityOzoneData.cape,
      capeMaxTime: dateState("Time of max. CAPE"),
      capeMax: numberState("CAPE (max)", "value", "J/kg", DESC.cape),
      solarMax: numberState("Solar radiation (max)", "value", "W/m\xB2", DESC.solar),
      solarMaxTime: dateState("Time of max. solar radiation"),
      convectiveInhibitionMax: numberState(
        "Convective inhibition (max)",
        "value",
        "J/kg",
        `${DESC.convectiveInhibitionMax} ${DESC.convectiveInhibition}`
      ),
      convectiveInhibitionMaxTime: dateState("Time of max. convective inhibition"),
      kIndexMax: numberState("K-index (max)", "value", "\xB0C", DESC.kIndex),
      kIndexMaxTime: dateState("Time of max. K-index"),
      liftedIndexMin: numberState("Lifted index (min)", "value", "\xB0C", DESC.liftedIndex),
      liftedIndexMinTime: dateState("Time of min. lifted index"),
      verticalVelocityMin: numberState(
        "Vertical velocity (min)",
        "value",
        "Pa/s",
        `${DESC.verticalVelocityMin} ${DESC.verticalVelocity}`
      ),
      verticalVelocityMinTime: dateState("Time of min. vertical velocity"),
      airQualityIndex: StabilityData.airQualityIndex,
      airQualityIndexMax: numberState("Air quality index (max)", "value", void 0, DESC.airQualityIndex),
      airQualityIndexMaxTime: dateState("Time of max. air quality index"),
      airQualityIndexMin: numberState("Air quality index (min)", "value", void 0, DESC.airQualityIndex),
      airQualityIndexMinTime: dateState("Time of min. air quality index")
    },
    day_night: {
      ...MetaData,
      ...WindData,
      ...StormData,
      ...StabilityData,
      _channel: folder("Day/night forecast"),
      _array: folder("Day/night forecast"),
      time: dateState("Start of the period", "date", DESC.dayNightTime),
      isDay: booleanState("Day period", "indicator", DESC.dayNightIsDay),
      temperature: TemperatureData.temperature,
      apparentTemperature: TemperatureData.apparentTemperature,
      feelsLike: TemperatureData.feelsLike,
      dewPoint: TemperatureData.dewPoint,
      humidity: TemperatureData.humidity,
      pressure: PressureVisibilityOzoneData.pressure,
      visibility: PressureVisibilityOzoneData.visibility,
      ozone: PressureVisibilityOzoneData.ozone,
      smoke: PressureVisibilityOzoneData.smoke,
      solar: PressureVisibilityOzoneData.solar,
      cape: PressureVisibilityOzoneData.cape,
      cloudCover: CloudUvData.cloudCover,
      uvIndex: CloudUvData.uvIndex,
      precipIntensity: PrecipitationData.precipIntensity,
      precipIntensityError: PrecipitationData.precipIntensityError,
      precipProbability: PrecipitationData.precipProbability,
      precipAccumulation: PrecipitationData.precipAccumulation,
      precipType: PrecipitationData.precipType,
      snowAccumulation: PrecipitationData.snowAccumulation,
      rainIntensity: PrecipitationData.rainIntensity,
      snowIntensity: PrecipitationData.snowIntensity,
      iceIntensity: PrecipitationData.iceIntensity,
      rainIntensityMax: PrecipitationData.rainIntensityMax,
      snowIntensityMax: PrecipitationData.snowIntensityMax,
      iceIntensityMax: PrecipitationData.iceIntensityMax,
      precipIntensityMax: numberState("Precipitation intensity (max)", "value", "mm/h"),
      liquidAccumulation: PrecipitationData.liquidAccumulation,
      iceAccumulation: PrecipitationData.iceAccumulation,
      fireIndex: CloudUvData.fireIndex
    },
    minutely: {
      ...MetaData,
      _channel: folder("Minutely"),
      _array: folder("Minutely"),
      time: dateState("Start of the minute"),
      precipIntensity: PrecipitationData.precipIntensity,
      precipProbability: PrecipitationData.precipProbability,
      precipIntensityError: PrecipitationData.precipIntensityError,
      precipType: PrecipitationData.precipType,
      rainIntensity: PrecipitationData.rainIntensity,
      snowIntensity: PrecipitationData.snowIntensity,
      sleetIntensity: SleetIntensity
    },
    currently: {
      ...WindData,
      ...PrecipitationData,
      ...TemperatureData,
      ...PressureVisibilityOzoneData,
      ...CloudUvData,
      ...MetaData,
      ...StormData,
      ...StabilityData,
      _channel: folder("Currently"),
      time: dateState("Time"),
      currentDayIce: numberState("Ice since midnight", "value", "cm"),
      currentDayLiquid: numberState("Liquid precipitation since midnight", "value", "cm"),
      currentDaySnow: numberState("Snowfall since midnight", "value", "cm")
    },
    alerts: {
      _channel: folder("Weather alerts"),
      _array: folder("Weather alert"),
      count: numberState("Number of active alerts"),
      title: textState("Alert title", "weather.title"),
      regions: textState("Affected regions"),
      severity: textState("Severity", "text", DESC.alertSeverity),
      time: dateState("Effective from", "date.start"),
      expires: dateState("Expires", "date.end", DESC.alertExpires),
      description: textState("Alert description", "weather.title.short"),
      uri: textState("Further information (URL)", "url")
    },
    latitude: numberState("Latitude", "value.gps.latitude", "\xB0"),
    lastUpdate: dateState("Last update"),
    longitude: numberState("Longitude", "value.gps.longitude", "\xB0"),
    timezone: textState("Time zone"),
    offset: numberState("UTC offset", "value", "h"),
    elevation: numberState("Elevation", "value.elevation", "m"),
    "nearest-station": numberState("Distance to nearest station", "value.distance", "km", DESC.nearestStation),
    version: textState("API version"),
    units: textState("Units")
  }
};
const Defaults = {
  state: {
    _id: "No_definition",
    type: "state",
    common: {
      name: "No definition",
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  }
};
function setUnits(u) {
  const daily = genericStateObjects.weather.daily;
  const dayNight = genericStateObjects.weather.day_night;
  const currently = genericStateObjects.weather.currently;
  switch (u) {
    default:
    case "si": {
      break;
    }
    case "us": {
      TemperatureData.apparentTemperature.common.unit = "\xB0F";
      TemperatureData.dewPoint.common.unit = "\xB0F";
      TemperatureData.temperature.common.unit = "\xB0F";
      TemperatureData.feelsLike.common.unit = "\xB0F";
      WindData.windSpeed.common.unit = "mph";
      WindData.windGust.common.unit = "mph";
      PressureVisibilityOzoneData.pressure.common.unit = "mbar";
      PressureVisibilityOzoneData.visibility.common.unit = "mi";
      PrecipitationData.precipIntensity.common.unit = "in/h";
      PrecipitationData.precipIntensityError.common.unit = "in";
      PrecipitationData.rainIntensity.common.unit = "in/h";
      PrecipitationData.snowIntensity.common.unit = "in/h";
      PrecipitationData.iceIntensity.common.unit = "in/h";
      PrecipitationData.rainIntensityMax.common.unit = "in/h";
      PrecipitationData.snowIntensityMax.common.unit = "in/h";
      PrecipitationData.iceIntensityMax.common.unit = "in/h";
      SleetIntensity.common.unit = "in/h";
      PrecipitationData.liquidAccumulation.common.unit = "in";
      PrecipitationData.snowAccumulation.common.unit = "in";
      PrecipitationData.iceAccumulation.common.unit = "in";
      PrecipitationData.precipAccumulation.common.unit = "in";
      daily.temperatureHigh.common.unit = "\xB0F";
      daily.temperatureLow.common.unit = "\xB0F";
      daily.apparentTemperatureHigh.common.unit = "\xB0F";
      daily.apparentTemperatureLow.common.unit = "\xB0F";
      daily.temperatureMin.common.unit = "\xB0F";
      daily.temperatureMax.common.unit = "\xB0F";
      daily.apparentTemperatureMin.common.unit = "\xB0F";
      daily.apparentTemperatureMax.common.unit = "\xB0F";
      daily.precipIntensityMax.common.unit = "in/h";
      daily.precipIntensityMin.common.unit = "in/h";
      dayNight.precipIntensityMax.common.unit = "in/h";
      currently.currentDayIce.common.unit = "in";
      currently.currentDayLiquid.common.unit = "in";
      currently.currentDaySnow.common.unit = "in";
      StormData.nearestStormDistance.common.unit = "mi";
      genericStateObjects.weather["nearest-station"].common.unit = "mi";
      genericStateObjects.weather.elevation.common.unit = "ft";
      break;
    }
    case "ca": {
      WindData.windSpeed.common.unit = "km/h";
      WindData.windGust.common.unit = "km/h";
      PrecipitationData.precipAccumulation.common.unit = "mm";
      PrecipitationData.liquidAccumulation.common.unit = "mm";
      PrecipitationData.snowAccumulation.common.unit = "mm";
      PrecipitationData.iceAccumulation.common.unit = "mm";
      break;
    }
    case "uk": {
      WindData.windSpeed.common.unit = "mph";
      WindData.windGust.common.unit = "mph";
      PressureVisibilityOzoneData.visibility.common.unit = "mi";
      StormData.nearestStormDistance.common.unit = "mi";
      genericStateObjects.weather["nearest-station"].common.unit = "mi";
      break;
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Defaults,
  MISSING_VALUE,
  defaultChannel,
  genericStateObjects,
  setUnits
});
//# sourceMappingURL=definition.js.map
