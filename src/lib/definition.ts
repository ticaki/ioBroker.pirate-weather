export type ChangeTypeOfKeysForState<Obj, N> = Obj extends object
    ? customChannelType & { [K in keyof Obj]: ChangeTypeOfKeysForState<Obj[K], N> }
    : N;
export type customChannelType = {
    _channel?: ioBroker.ChannelObject | ioBroker.DeviceObject | ioBroker.FolderObject;
    _array?: ioBroker.ChannelObject | ioBroker.DeviceObject | ioBroker.FolderObject;
};

/**
 * Value the Pirate Weather API uses for "not available". A state with this value is not created;
 * if the state already exists (it had a real value before), null is written instead (see Library.writeFromJson).
 */
export const MISSING_VALUE = -999;

/*
 * Names (common.name) and descriptions (common.desc) are English texts. They are used as keys for
 * admin/i18n/<lang>/translations.json and translated into all languages when the objects are written.
 */

/**
 * State with a numeric value.
 *
 * @param name English name (translation key)
 * @param role ioBroker role
 * @param unit Unit
 * @param desc English description (translation key)
 */
function numberState(name: string, role = 'value', unit?: string, desc?: string): ioBroker.StateObject {
    return {
        _id: '',
        type: 'state',
        common: {
            name,
            type: 'number',
            role,
            read: true,
            write: false,
            ...(unit ? { unit } : {}),
            ...(desc ? { desc } : {}),
        },
        native: {},
    };
}

/**
 * State with a point in time in milliseconds.
 *
 * @param name English name (translation key)
 * @param role ioBroker role, default 'date'
 * @param desc English description (translation key)
 */
function dateState(name: string, role = 'date', desc?: string): ioBroker.StateObject {
    return numberState(name, role, undefined, desc);
}

/**
 * State with a text value.
 *
 * @param name English name (translation key)
 * @param role ioBroker role
 * @param desc English description (translation key)
 */
function textState(name: string, role = 'text', desc?: string): ioBroker.StateObject {
    return {
        _id: '',
        type: 'state',
        common: {
            name,
            type: 'string',
            role,
            read: true,
            write: false,
            ...(desc ? { desc } : {}),
        },
        native: {},
    };
}

/**
 * State with a boolean value.
 *
 * @param name English name (translation key)
 * @param role ioBroker role
 * @param desc English description (translation key)
 */
function booleanState(name: string, role = 'indicator', desc?: string): ioBroker.StateObject {
    return {
        _id: '',
        type: 'state',
        common: {
            name,
            type: 'boolean',
            role,
            read: true,
            write: false,
            ...(desc ? { desc } : {}),
        },
        native: {},
    };
}

/**
 * Folder.
 *
 * @param name English name (translation key)
 */
function folder(name: string): ioBroker.FolderObject {
    return {
        _id: '',
        type: 'folder',
        common: {
            name,
        },
        native: {},
    };
}

const DESC = {
    apparentTemperature:
        'Felt temperature taking wind, humidity and solar radiation into account (Steadman method, calculated by Pirate Weather).',
    feelsLike: 'Felt temperature taken directly from the GFS/NBM weather models.',
    nearestStormDistance:
        'Approximate distance to the nearest storm (precipitation of at least 0.2 mm/h liquid water equivalent).',
    nearestStormBearing: 'Approximate direction in which the nearest storm is moving (0° = north).',
    ozone: 'Total amount of ozone in the atmospheric column in Dobson units.',
    smoke: 'Concentration of smoke near the ground (8 m).',
    solar: 'Downward short-wave radiation (global radiation).',
    cape: 'Convective available potential energy: energy available to rising air parcels. The higher the value, the stronger thunderstorms can become (about 1000 J/kg moderate, above 2500 J/kg high).',
    fireIndex:
        'Fosberg fire weather index (0–100) calculated from temperature, humidity and wind. It only considers the weather, not the vegetation.',
    precipIntensity: 'Always given as liquid water equivalent (5 cm of snow per hour corresponds to about 5 mm/h).',
    precipIntensityError: 'Standard deviation of the precipitation intensity in the ensemble forecast.',
    precipAccumulation: 'Total amount of precipitation expected for the period; snow is counted as snow depth.',
    convectiveInhibition:
        'Energy that prevents air parcels from rising (CIN). The values are zero or negative: the more negative, the harder it is for showers and thunderstorms to develop (from about -50 J/kg moderate, below -200 J/kg strong inhibition).',
    kIndex: 'Thunderstorm index from the temperature lapse rate and humidity between 850 and 500 hPa. Rough guide: below 20 thunderstorms unlikely, 20–30 isolated to scattered, 30–40 numerous, above 40 almost certain.',
    liftedIndex:
        'Temperature difference at 500 hPa between the surrounding air and an air parcel lifted from the ground. Negative values mean unstable air: 0 to -3 slightly, -3 to -6 moderately, below -6 very unstable.',
    verticalVelocity:
        'Vertical pressure velocity (omega). Negative values mean rising air (favours clouds and precipitation), positive values mean sinking air.',
    airQualityIndex:
        'The scale depends on the units setting: si = European CAQI, us = US EPA AQI, ca = Canadian AQHI, uk = UK DAQI.',
    moonPhase: 'Lunation: 0 = new moon, 25 = first quarter, 50 = full moon, 75 = last quarter.',
    temperatureHigh: 'Highest temperature during the day (6:00 to 18:00 local time).',
    temperatureLow: 'Lowest temperature overnight (18:00 to 6:00 local time).',
    temperatureMin: 'Lowest temperature of the calendar day (0:00 to 23:59 local time).',
    temperatureMax: 'Highest temperature of the calendar day (0:00 to 23:59 local time).',
    convectiveInhibitionMax: 'Weakest inhibition of the day, i.e. the value closest to zero.',
    verticalVelocityMin: 'Strongest upward motion of the day (most negative value).',
    dawnTimeApi: 'Sun 6° below the horizon in the morning, as delivered by Pirate Weather.',
    duskTimeApi: 'Sun 6° below the horizon in the evening, as delivered by Pirate Weather.',
    civilTwilight: 'Sun 6° below the horizon. Empty if it does not occur on this day.',
    nauticalTwilight: 'Sun 12° below the horizon. Empty if it does not occur on this day.',
    astronomicalTwilight: 'Sun 18° below the horizon. Empty if it does not occur on this day (e.g. in summer).',
    lunarTransit: 'Time at which the moon crosses the meridian and reaches its highest point.',
    nearestStation: 'Distance to the nearest DWD MOSMIX station; -999 if there is none.',
    dayNightTime:
        'Day periods last from 4:00 to 16:59, night periods from 17:00 to 3:59 local time. The entries alternate, starting with the day period of today.',
    dayNightIsDay: 'true = day period (4:00 to 16:59), false = night period (17:00 to 3:59).',
    alertSeverity: 'Extreme, Severe, Moderate, Minor or Unknown.',
    alertExpires: 'Empty if the alert has no expiry time.',
} as const;

const StormData: ChangeTypeOfKeysForState<StormData, ioBroker.StateObject> = {
    nearestStormDistance: numberState('Nearest storm distance', 'value.distance', 'km', DESC.nearestStormDistance),
    nearestStormBearing: numberState('Nearest storm bearing', 'value', '°', DESC.nearestStormBearing),
};

const TemperatureData: ChangeTypeOfKeysForState<TemperatureData, ioBroker.StateObject> = {
    temperature: numberState('Temperature', 'value.temperature', '°C'),
    apparentTemperature: numberState(
        'Apparent temperature',
        'value.temperature.feelslike',
        '°C',
        DESC.apparentTemperature,
    ),
    dewPoint: numberState('Dew point', 'value.temperature.dewpoint', '°C'),
    humidity: numberState('Relative humidity', 'value.humidity', '%'),
    feelsLike: numberState('Feels-like temperature (model)', 'value.temperature', '°C', DESC.feelsLike),
};
const WindData: ChangeTypeOfKeysForState<WindData, ioBroker.StateObject> = {
    windSpeed: numberState('Wind speed', 'value.speed.wind', 'm/s'),
    windGust: numberState('Wind gust', 'value.speed.wind.gust', 'm/s'),
    windBearing: numberState('Wind direction', 'value.direction.wind', '°'),
    windBearingText: textState('Wind direction (compass point)', 'weather.direction.wind'),
};
const PressureVisibilityOzoneData: ChangeTypeOfKeysForState<PressureVisibilityOzoneData, ioBroker.StateObject> = {
    pressure: numberState('Air pressure (sea level)', 'value.pressure', 'hPa'),
    visibility: numberState('Visibility', 'value.distance.visibility', 'km'),
    ozone: numberState('Ozone (total column)', 'value', 'DU', DESC.ozone),
    smoke: numberState('Smoke', 'value', 'µg/m³', DESC.smoke),
    solar: numberState('Solar radiation', 'value', 'W/m²', DESC.solar),
    cape: numberState('CAPE', 'value', 'J/kg', DESC.cape),
};
const CloudUvData: ChangeTypeOfKeysForState<CloudUvData, ioBroker.StateObject> = {
    cloudCover: numberState('Cloud cover', 'value.clouds', '%'),
    uvIndex: numberState('UV index', 'value.uv'),
    fireIndex: numberState('Fire weather index', 'value', undefined, DESC.fireIndex),
};
/** Fields of version=2 that are only delivered in currently, hourly and day_night */
const StabilityData: ChangeTypeOfKeysForState<StabilityData, ioBroker.StateObject> = {
    convectiveInhibition: numberState('Convective inhibition (CIN)', 'value', 'J/kg', DESC.convectiveInhibition),
    kIndex: numberState('K-index', 'value', '°C', DESC.kIndex),
    liftedIndex: numberState('Lifted index', 'value', '°C', DESC.liftedIndex),
    verticalVelocity: numberState('Vertical velocity', 'value', 'Pa/s', DESC.verticalVelocity),
    airQualityIndex: numberState('Air quality index', 'value', undefined, DESC.airQualityIndex),
};

const MetaData: ChangeTypeOfKeysForState<MetaData, ioBroker.StateObject> = {
    summary: textState('Summary', 'weather.title'),
    icon: textState('Icon', 'weather.icon.name'),
    iconUrl: textState('Icon URL', 'weather.icon'),
};
const PrecipitationData: ChangeTypeOfKeysForState<PrecipitationData, ioBroker.StateObject> = {
    precipIntensity: numberState('Precipitation intensity', 'value.precipitation', 'mm/h', DESC.precipIntensity),
    precipProbability: numberState('Precipitation probability', 'value', '%'),
    precipIntensityError: numberState('Precipitation intensity uncertainty', 'value', 'mm', DESC.precipIntensityError),
    precipAccumulation: numberState('Precipitation amount', 'value', 'cm', DESC.precipAccumulation),
    precipType: textState('Precipitation type'),
    liquidAccumulation: numberState('Liquid precipitation amount', 'value', 'cm'),
    snowAccumulation: numberState('Snowfall amount', 'value', 'cm'),
    iceAccumulation: numberState('Ice amount', 'value', 'cm'),
    rainIntensity: numberState('Rain intensity', 'value', 'mm/h'),
    snowIntensity: numberState('Snow intensity', 'value', 'mm/h'),
    iceIntensity: numberState('Ice intensity', 'value', 'mm/h'),
    rainIntensityMax: numberState('Rain intensity (max)', 'value', 'mm/h'),
    snowIntensityMax: numberState('Snow intensity (max)', 'value', 'mm/h'),
    iceIntensityMax: numberState('Ice intensity (max)', 'value', 'mm/h'),
};

/** Only delivered in minutely */
const SleetIntensity = numberState('Sleet intensity', 'value', 'mm/h');

export const defaultChannel: ioBroker.ChannelObject = {
    _id: '',
    type: 'channel',
    common: {
        name: 'Hey no description... ',
    },
    native: {},
};

export const genericStateObjects: {
    default: ioBroker.StateObject;
    customString: ioBroker.StateObject;
    weather: customChannelType & {
        hourly: customChannelType &
            ChangeTypeOfKeysForState<MetaData, ioBroker.StateObject> &
            ChangeTypeOfKeysForState<HourlyData, ioBroker.StateObject>;
        daily: customChannelType &
            ChangeTypeOfKeysForState<MetaData, ioBroker.StateObject> &
            ChangeTypeOfKeysForState<DailyData, ioBroker.StateObject>;
        day_night: customChannelType &
            ChangeTypeOfKeysForState<MetaData, ioBroker.StateObject> &
            ChangeTypeOfKeysForState<DayNightData, ioBroker.StateObject>;
        minutely: customChannelType &
            ChangeTypeOfKeysForState<MetaData, ioBroker.StateObject> &
            ChangeTypeOfKeysForState<MinutelyData, ioBroker.StateObject>;
        currently: customChannelType & ChangeTypeOfKeysForState<CurrentlyData, ioBroker.StateObject>;
        alerts: customChannelType &
            ChangeTypeOfKeysForState<AlertData, ioBroker.StateObject> & { count: ioBroker.StateObject };
        latitude: ioBroker.StateObject;
        lastUpdate: ioBroker.StateObject;
        longitude: ioBroker.StateObject;
        timezone: ioBroker.StateObject;
        offset: ioBroker.StateObject;
        elevation: ioBroker.StateObject;
        'nearest-station'?: ioBroker.StateObject;
        version: ioBroker.StateObject;
        units: ioBroker.StateObject;
    };
} = {
    default: {
        _id: 'No_definition',
        type: 'state',
        common: {
            name: 'StateObjects.state',
            type: 'string',
            role: 'text',
            read: true,
            write: false,
        },
        native: {},
    },

    customString: {
        _id: 'User_State',
        type: 'state',
        common: {
            name: 'StateObjects.customString',
            type: 'string',
            role: 'text',
            read: true,
            write: false,
        },
        native: {},
    },
    weather: {
        _channel: folder('Weather'),
        hourly: {
            ...PrecipitationData,
            ...MetaData,
            ...WindData,
            ...TemperatureData,
            ...PressureVisibilityOzoneData,
            ...CloudUvData,
            ...StormData,
            ...StabilityData,
            _channel: folder('Hourly'),
            _array: folder('Hourly'),
            time: dateState('Start of the hour'),
        },
        daily: {
            ...WindData,
            ...MetaData,
            ...PrecipitationData,
            _channel: folder('Daily'),
            _array: folder('Daily'),
            temperature: TemperatureData.temperature,
            apparentTemperature: TemperatureData.apparentTemperature,
            time: dateState('Start of the day'),
            sunriseTime: dateState('Sunrise', 'date.sunrise'),
            sunsetTime: dateState('Sunset', 'date.sunset'),
            moonPhase: numberState('Moon phase', 'value', '%', DESC.moonPhase),
            precipIntensity: PrecipitationData.precipIntensity,
            precipIntensityMax: numberState('Precipitation intensity (max)', 'value', 'mm/h'),
            precipIntensityMaxTime: dateState('Time of max. precipitation intensity'),
            precipIntensityMin: numberState('Precipitation intensity (min)', 'value', 'mm/h'),
            precipIntensityMinTime: dateState('Time of min. precipitation intensity'),
            precipProbability: PrecipitationData.precipProbability,
            precipAccumulation: PrecipitationData.precipAccumulation,
            precipType: PrecipitationData.precipType,
            temperatureHigh: numberState(
                'Temperature (daytime high)',
                'value.temperature.max',
                '°C',
                DESC.temperatureHigh,
            ),
            temperatureHighTime: dateState('Time of daytime high temperature'),
            temperatureLow: numberState(
                'Temperature (overnight low)',
                'value.temperature.min',
                '°C',
                DESC.temperatureLow,
            ),
            temperatureLowTime: dateState('Time of overnight low temperature'),
            apparentTemperatureHigh: numberState(
                'Apparent temperature (high)',
                'value.temperature.feelslike.max',
                '°C',
            ),
            apparentTemperatureHighTime: dateState('Time of high apparent temperature'),
            apparentTemperatureLow: numberState('Apparent temperature (low)', 'value.temperature.feelslike.min', '°C'),
            apparentTemperatureLowTime: dateState('Time of low apparent temperature'),
            dewPoint: TemperatureData.dewPoint,
            humidity: TemperatureData.humidity,
            pressure: PressureVisibilityOzoneData.pressure,
            windGustTime: dateState('Time of max. wind gust'),
            cloudCover: CloudUvData.cloudCover,
            uvIndex: CloudUvData.uvIndex,
            uvIndexTime: dateState('Time of max. UV index'),
            visibility: PressureVisibilityOzoneData.visibility,
            temperatureMin: numberState('Temperature (min)', 'value.temperature.min', '°C', DESC.temperatureMin),
            temperatureMinTime: dateState('Time of min. temperature'),
            temperatureMax: numberState('Temperature (max)', 'value.temperature.max', '°C', DESC.temperatureMax),
            temperatureMaxTime: dateState('Time of max. temperature'),
            apparentTemperatureMin: numberState('Apparent temperature (min)', 'value.temperature.feelslike.min', '°C'),
            apparentTemperatureMinTime: dateState('Time of min. apparent temperature'),
            apparentTemperatureMax: numberState('Apparent temperature (max)', 'value.temperature.feelslike.max', '°C'),
            apparentTemperatureMaxTime: dateState('Time of max. apparent temperature'),
            dawnTime: dateState('Dawn (API)', 'date', DESC.dawnTimeApi),
            duskTime: dateState('Dusk (API)', 'date', DESC.duskTimeApi),
            smokeMax: numberState('Smoke (max)', 'value', 'µg/m³', DESC.smoke),
            smokeMaxTime: dateState('Time of max. smoke'),
            liquidAccumulation: PrecipitationData.liquidAccumulation,
            snowAccumulation: PrecipitationData.snowAccumulation,
            iceAccumulation: PrecipitationData.iceAccumulation,
            fireIndexMax: numberState('Fire weather index (max)', 'value', undefined, DESC.fireIndex),
            fireIndexMaxTime: dateState('Time of max. fire weather index'),
            civilDawn: dateState('Civil dawn', 'date', DESC.civilTwilight),
            civilDusk: dateState('Civil dusk', 'date', DESC.civilTwilight),
            nauticalDawn: dateState('Nautical dawn', 'date', DESC.nauticalTwilight),
            nauticalDusk: dateState('Nautical dusk', 'date', DESC.nauticalTwilight),
            astronomicalDawn: dateState('Astronomical dawn', 'date', DESC.astronomicalTwilight),
            astronomicalDusk: dateState('Astronomical dusk', 'date', DESC.astronomicalTwilight),
            dayLength: numberState('Day length', 'value', 'ms'),
            dayLengthFormatted: textState('Day length (hh:mm:ss)'),
            solarNoon: dateState('Solar noon'),
            moonrise: dateState('Moonrise'),
            moonset: dateState('Moonset'),
            lunarTransit: dateState('Lunar transit', 'date', DESC.lunarTransit),
            nightLength: numberState('Night length', 'value', 'ms'),
            nightLengthFormatted: textState('Night length (hh:mm:ss)'),
            moonVisibleDuration: numberState('Moon visibility duration', 'value', 'ms'),
            moonVisibleDurationFormatted: textState('Moon visibility duration (hh:mm:ss)'),
            solar: PressureVisibilityOzoneData.solar,
            cape: PressureVisibilityOzoneData.cape,
            capeMaxTime: dateState('Time of max. CAPE'),
            capeMax: numberState('CAPE (max)', 'value', 'J/kg', DESC.cape),
            solarMax: numberState('Solar radiation (max)', 'value', 'W/m²', DESC.solar),
            solarMaxTime: dateState('Time of max. solar radiation'),
            convectiveInhibitionMax: numberState(
                'Convective inhibition (max)',
                'value',
                'J/kg',
                `${DESC.convectiveInhibitionMax} ${DESC.convectiveInhibition}`,
            ),
            convectiveInhibitionMaxTime: dateState('Time of max. convective inhibition'),
            kIndexMax: numberState('K-index (max)', 'value', '°C', DESC.kIndex),
            kIndexMaxTime: dateState('Time of max. K-index'),
            liftedIndexMin: numberState('Lifted index (min)', 'value', '°C', DESC.liftedIndex),
            liftedIndexMinTime: dateState('Time of min. lifted index'),
            verticalVelocityMin: numberState(
                'Vertical velocity (min)',
                'value',
                'Pa/s',
                `${DESC.verticalVelocityMin} ${DESC.verticalVelocity}`,
            ),
            verticalVelocityMinTime: dateState('Time of min. vertical velocity'),
            airQualityIndex: StabilityData.airQualityIndex,
            airQualityIndexMax: numberState('Air quality index (max)', 'value', undefined, DESC.airQualityIndex),
            airQualityIndexMaxTime: dateState('Time of max. air quality index'),
            airQualityIndexMin: numberState('Air quality index (min)', 'value', undefined, DESC.airQualityIndex),
            airQualityIndexMinTime: dateState('Time of min. air quality index'),
        },
        day_night: {
            ...MetaData,
            ...WindData,
            ...StormData,
            ...StabilityData,
            _channel: folder('Day/night forecast'),
            _array: folder('Day/night forecast'),
            time: dateState('Start of the period', 'date', DESC.dayNightTime),
            isDay: booleanState('Day period', 'indicator', DESC.dayNightIsDay),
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
            precipIntensityMax: numberState('Precipitation intensity (max)', 'value', 'mm/h'),
            liquidAccumulation: PrecipitationData.liquidAccumulation,
            iceAccumulation: PrecipitationData.iceAccumulation,
            fireIndex: CloudUvData.fireIndex,
        },
        minutely: {
            ...MetaData,
            _channel: folder('Minutely'),
            _array: folder('Minutely'),
            time: dateState('Start of the minute'),
            precipIntensity: PrecipitationData.precipIntensity,
            precipProbability: PrecipitationData.precipProbability,
            precipIntensityError: PrecipitationData.precipIntensityError,
            precipType: PrecipitationData.precipType,
            rainIntensity: PrecipitationData.rainIntensity,
            snowIntensity: PrecipitationData.snowIntensity,
            sleetIntensity: SleetIntensity,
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
            _channel: folder('Currently'),
            time: dateState('Time'),
            currentDayIce: numberState('Ice since midnight', 'value', 'cm'),
            currentDayLiquid: numberState('Liquid precipitation since midnight', 'value', 'cm'),
            currentDaySnow: numberState('Snowfall since midnight', 'value', 'cm'),
        },
        alerts: {
            _channel: folder('Weather alerts'),
            _array: folder('Weather alert'),
            count: numberState('Number of active alerts'),
            title: textState('Alert title', 'weather.title'),
            regions: textState('Affected regions'),
            severity: textState('Severity', 'text', DESC.alertSeverity),
            time: dateState('Effective from', 'date.start'),
            expires: dateState('Expires', 'date.end', DESC.alertExpires),
            description: textState('Alert description', 'weather.title.short'),
            uri: textState('Further information (URL)', 'url'),
        },
        latitude: numberState('Latitude', 'value.gps.latitude', '°'),
        lastUpdate: dateState('Last update'),
        longitude: numberState('Longitude', 'value.gps.longitude', '°'),
        timezone: textState('Time zone'),
        offset: numberState('UTC offset', 'value', 'h'),
        elevation: numberState('Elevation', 'value.elevation', 'm'),
        'nearest-station': numberState('Distance to nearest station', 'value.distance', 'km', DESC.nearestStation),
        version: textState('API version'),
        units: textState('Units'),
    },
};

export const Defaults = {
    state: {
        _id: 'No_definition',
        type: 'state',
        common: {
            name: 'No definition',

            type: 'string',
            role: 'text',
            read: true,
            write: false,
        },
        native: {},
    },
};

// Gemeinsame Typen für Wetterdaten
export type WindData = {
    windSpeed: number;
    windGust: number;
    windBearing: number;
    windBearingText: string;
};

export type PrecipitationData = {
    precipIntensity: number;
    precipProbability: number;
    precipIntensityError: number;
    precipAccumulation: number;
    precipType: string;
    liquidAccumulation: number;
    snowAccumulation: number;
    iceAccumulation: number;
    rainIntensity: number;
    snowIntensity: number;
    iceIntensity: number;
    rainIntensityMax: number;
    snowIntensityMax: number;
    iceIntensityMax: number;
};

export type TemperatureData = {
    temperature: number;
    apparentTemperature: number;
    dewPoint: number;
    humidity: number;
    feelsLike: number;
};

export type StormData = {
    nearestStormDistance: number;
    nearestStormBearing: number;
};

export type PressureVisibilityOzoneData = {
    pressure: number;
    visibility: number;
    ozone: number;
    smoke: number;
    solar: number;
    cape: number;
};

export type CloudUvData = {
    cloudCover: number;
    uvIndex: number;
    fireIndex: number;
};

/** Atmospheric stability and air quality (version=2), only on currently, hourly and day_night */
export type StabilityData = {
    convectiveInhibition: number;
    kIndex: number;
    liftedIndex: number;
    verticalVelocity: number;
    airQualityIndex: number;
};

export type CurrentlyData = WindData &
    PrecipitationData &
    TemperatureData &
    PressureVisibilityOzoneData &
    MetaData &
    StormData &
    CloudUvData &
    StabilityData & {
        time: number;
        summary: string;
        icon: string;
        currentDayIce: number;
        currentDayLiquid: number;
        currentDaySnow: number;
    };

export type MinutelyData = {
    time: number;
    precipIntensity: number;
    precipProbability: number;
    precipIntensityError: number;
    precipType: string;
    rainIntensity?: number;
    snowIntensity?: number;
    sleetIntensity?: number;
};

export type HourlyData = WindData &
    PrecipitationData &
    TemperatureData &
    PressureVisibilityOzoneData &
    CloudUvData &
    StormData &
    StabilityData &
    MetaData & {
        time: number;
    };

/** Entry of the day_night block: hourly fields plus some maxima, no daily-only fields */
export type DayNightData = WindData &
    MetaData &
    StormData &
    StabilityData &
    Pick<TemperatureData, 'temperature' | 'apparentTemperature' | 'feelsLike' | 'dewPoint' | 'humidity'> &
    Pick<PressureVisibilityOzoneData, 'pressure' | 'visibility' | 'ozone' | 'smoke' | 'solar' | 'cape'> &
    Pick<CloudUvData, 'cloudCover' | 'uvIndex'> &
    Pick<
        PrecipitationData,
        | 'precipIntensity'
        | 'precipIntensityError'
        | 'precipProbability'
        | 'precipAccumulation'
        | 'precipType'
        | 'snowAccumulation'
        | 'rainIntensity'
        | 'snowIntensity'
        | 'iceIntensity'
        | 'rainIntensityMax'
        | 'snowIntensityMax'
        | 'iceIntensityMax'
        | 'liquidAccumulation'
        | 'iceAccumulation'
    > &
    Pick<CloudUvData, 'fireIndex'> & {
        time: number;
        /** Calculated by the adapter: true for day periods (even index) */
        isDay?: boolean;
        precipIntensityMax: number;
    };

export type DailyData = WindData &
    MetaData & {
        time: number;
        temperature: number;
        apparentTemperature: number;
        sunriseTime: number;
        sunsetTime: number;
        moonPhase: number;
        precipIntensity: number;
        iceIntensity: number;
        rainIntensity: number;
        snowIntensity: number;
        precipIntensityMax: number;
        iceIntensityMax: number;
        rainIntensityMax: number;
        snowIntensityMax: number;
        precipIntensityMaxTime: number;
        precipIntensityMin: number;
        precipIntensityMinTime: number;
        precipProbability: number;
        precipIntensityError: number;
        precipAccumulation: number;
        precipType: string;
        temperatureHigh: number;
        temperatureHighTime: number;
        temperatureLow: number;
        temperatureLowTime: number;
        apparentTemperatureHigh: number;
        apparentTemperatureHighTime: number;
        apparentTemperatureLow: number;
        apparentTemperatureLowTime: number;
        dewPoint: number;
        humidity: number;
        pressure: number;
        windGustTime: number;
        cloudCover: number;
        uvIndex: number;
        uvIndexTime: number;
        visibility: number;
        temperatureMin: number;
        temperatureMinTime: number;
        temperatureMax: number;
        temperatureMaxTime: number;
        apparentTemperatureMin: number;
        apparentTemperatureMinTime: number;
        apparentTemperatureMax: number;
        apparentTemperatureMaxTime: number;
        dawnTime: number;
        duskTime: number;
        smokeMax: number;
        smokeMaxTime: number;
        liquidAccumulation: number;
        snowAccumulation: number;
        iceAccumulation: number;
        fireIndexMax: number;
        fireIndexMaxTime: number;
        // Astronomy data calculated with suncalc
        civilDawn?: number | null;
        civilDusk?: number | null;
        nauticalDawn?: number | null;
        nauticalDusk?: number | null;
        astronomicalDawn?: number | null;
        astronomicalDusk?: number | null;
        dayLength?: number | null;
        dayLengthFormatted?: string | null;
        nightLength?: number | null;
        nightLengthFormatted?: string | null;
        solarNoon?: number;
        moonrise?: number | null;
        moonset?: number | null;
        moonVisibleDuration?: number | null;
        moonVisibleDurationFormatted?: string | null;
        lunarTransit?: number | null;
        solar: number;
        cape: number;
        capeMaxTime: number;
        capeMax: number;
        solarMax: number;
        solarMaxTime: number;
        convectiveInhibitionMax: number;
        convectiveInhibitionMaxTime: number;
        kIndexMax: number;
        kIndexMaxTime: number;
        liftedIndexMin: number;
        liftedIndexMinTime: number;
        verticalVelocityMin: number;
        verticalVelocityMinTime: number;
        airQualityIndex: number;
        airQualityIndexMax: number;
        airQualityIndexMaxTime: number;
        airQualityIndexMin: number;
        airQualityIndexMinTime: number;
    };
type MetaData = {
    summary: string;
    icon: string;
    iconUrl?: string;
};

/** Weather alert as delivered by the API (regions: string[], times: UNIX seconds, expires -999 = no expiry) */
export type AlertData = {
    title: string;
    /** API: list of regions, adapter: comma separated text */
    regions: string[] | string;
    severity: string;
    /** API: UNIX seconds, adapter: milliseconds */
    time: number;
    /** API: UNIX seconds or -999, adapter: milliseconds or null */
    expires: number | null;
    description: string;
    uri: string;
};

/** alerts after transformWeatherData: written as weather.alerts.count and weather.alerts.00 … */
export type AlertsBlock = {
    count: number;
    data: AlertData[];
};

// Haupttyp
export type PirateWeatherTestdata = {
    lastUpdate?: number;
    latitude: number;
    longitude: number;
    timezone: string;
    offset: number;
    elevation: number;
    units?: string;
    'nearest-station'?: number;
    version?: string;
    currently: CurrentlyData;
    minutely?: MetaData & {
        data: MinutelyData[];
    };
    hourly: MetaData & {
        data: HourlyData[];
    };
    daily: MetaData & {
        data: DailyData[];
    };
    day_night?: MetaData & {
        data: DayNightData[];
    };
    alerts?: AlertData[] | AlertsBlock;
    flags?: {
        sources: string[];
        sourceTimes: { [key: string]: string };
        'nearest-station': number;
        units: string;
        version: string;
    };
};

/**
 * Sets the units of the state definitions according to the units requested from the API.
 * Must be called only once, before the states are written.
 *
 * @param u units parameter of the API request
 */
export function setUnits(u: 'si' | 'us' | 'ca' | 'uk'): void {
    const daily = genericStateObjects.weather.daily;
    const dayNight = genericStateObjects.weather.day_night;
    const currently = genericStateObjects.weather.currently;
    switch (u) {
        default:
        case 'si': {
            break;
        }
        case 'us': {
            TemperatureData.apparentTemperature.common.unit = '°F';
            TemperatureData.dewPoint.common.unit = '°F';
            TemperatureData.temperature.common.unit = '°F';
            TemperatureData.feelsLike.common.unit = '°F';
            WindData.windSpeed.common.unit = 'mph';
            WindData.windGust.common.unit = 'mph';
            PressureVisibilityOzoneData.pressure.common.unit = 'mbar';
            PressureVisibilityOzoneData.visibility.common.unit = 'mi';
            PrecipitationData.precipIntensity.common.unit = 'in/h';
            PrecipitationData.precipIntensityError.common.unit = 'in';
            PrecipitationData.rainIntensity.common.unit = 'in/h';
            PrecipitationData.snowIntensity.common.unit = 'in/h';
            PrecipitationData.iceIntensity.common.unit = 'in/h';
            PrecipitationData.rainIntensityMax.common.unit = 'in/h';
            PrecipitationData.snowIntensityMax.common.unit = 'in/h';
            PrecipitationData.iceIntensityMax.common.unit = 'in/h';
            SleetIntensity.common.unit = 'in/h';
            PrecipitationData.liquidAccumulation.common.unit = 'in';
            PrecipitationData.snowAccumulation.common.unit = 'in';
            PrecipitationData.iceAccumulation.common.unit = 'in';
            PrecipitationData.precipAccumulation.common.unit = 'in';
            daily.temperatureHigh.common.unit = '°F';
            daily.temperatureLow.common.unit = '°F';
            daily.apparentTemperatureHigh.common.unit = '°F';
            daily.apparentTemperatureLow.common.unit = '°F';
            daily.temperatureMin.common.unit = '°F';
            daily.temperatureMax.common.unit = '°F';
            daily.apparentTemperatureMin.common.unit = '°F';
            daily.apparentTemperatureMax.common.unit = '°F';
            daily.precipIntensityMax.common.unit = 'in/h';
            daily.precipIntensityMin.common.unit = 'in/h';
            dayNight.precipIntensityMax.common.unit = 'in/h';
            currently.currentDayIce.common.unit = 'in';
            currently.currentDayLiquid.common.unit = 'in';
            currently.currentDaySnow.common.unit = 'in';
            StormData.nearestStormDistance.common.unit = 'mi';
            genericStateObjects.weather['nearest-station']!.common.unit = 'mi';
            genericStateObjects.weather.elevation.common.unit = 'ft';
            break;
        }
        case 'ca': {
            // accumulations are converted from cm to mm in transformWeatherData
            WindData.windSpeed.common.unit = 'km/h';
            WindData.windGust.common.unit = 'km/h';
            PrecipitationData.precipAccumulation.common.unit = 'mm';
            PrecipitationData.liquidAccumulation.common.unit = 'mm';
            PrecipitationData.snowAccumulation.common.unit = 'mm';
            PrecipitationData.iceAccumulation.common.unit = 'mm';
            break;
        }
        case 'uk': {
            WindData.windSpeed.common.unit = 'mph';
            WindData.windGust.common.unit = 'mph';
            PressureVisibilityOzoneData.visibility.common.unit = 'mi';
            StormData.nearestStormDistance.common.unit = 'mi';
            genericStateObjects.weather['nearest-station']!.common.unit = 'mi';
            break;
        }
    }
}
