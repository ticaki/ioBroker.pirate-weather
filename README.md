![Logo](admin/pirate-weather.png)

# ioBroker.pirate-weather

[![NPM version](https://img.shields.io/npm/v/iobroker.pirate-weather.svg)](https://www.npmjs.com/package/iobroker.pirate-weather)
[![Downloads](https://img.shields.io/npm/dm/iobroker.pirate-weather.svg)](https://www.npmjs.com/package/iobroker.pirate-weather)
![Number of Installations](https://iobroker.live/badges/pirate-weather-installed.svg)
![Current version in stable repository](https://iobroker.live/badges/pirate-weather-stable.svg)

[![NPM](https://nodei.co/npm/iobroker.pirate-weather.png?downloads=true)](https://nodei.co/npm/iobroker.pirate-weather/)

**Tests:** ![Test and Release](https://github.com/ticaki/ioBroker.pirate-weather/workflows/Test%20and%20Release/badge.svg)

## pirate-weather adapter for ioBroker

Retrieve data from Pirate-Weather.

You can get the required Api token here: https://docs.pirateweather.net/en/latest/ The rest should be self-explanatory.
The explanation of what the individual data points mean can be found here: https://docs.pirateweather.net/en/latest/API/

Icons: from icebear (free to use)

## Changelog

<!--
    Placeholder for the next version (at the beginning of the line):
    ### **WORK IN PROGRESS**
-->
### **WORK IN PROGRESS**
- (iobroker-bot) Adapter requires node.js >= 22 now
- (ticaki) Icon lookup now checks for existing icon files first, added possible-thunderstorm-day/night icons fixes #96
- (ticaki) Updated suncalc to 2.x: sun and moon times are now accurate to about a minute (moonrise/moonset were off by up to 20 minutes, lunar transit by up to hours)
- (ticaki) Astronomy data is calculated for the local day of the forecast location, independent of the time zone of the ioBroker host
- (ticaki) Astronomy values that do not occur on a day (e.g. astronomical twilight in summer, no moonrise) are now null instead of NaN or the value of the previous day
- (ticaki) Weather alerts are now written to weather.alerts.00 … with times in milliseconds and the number of active alerts in weather.alerts.count; alerts that are no longer delivered are removed (previously they ended up broken under weather.00)
- (ticaki) Added the new API fields convective inhibition, K-index, lifted index, vertical velocity and air quality index (incl. daily min/max and their times)
- (ticaki) day_night is now processed like hourly (times in milliseconds, percentages, wind direction, icon) with an additional isDay state; daily-only states were removed from its definition
- (ticaki) minutely: time is now in milliseconds and the precipitation probability in percent
- (ticaki) Fixed daily values: rainIntensityMax/snowIntensityMax/iceIntensityMax are no longer multiplied by 1000, dawnTime/duskTime/smokeMaxTime/fireIndexMaxTime are now in milliseconds
- (ticaki) units=ca: all accumulations are converted to mm; added missing units (smoke, us/uk units)
- (ticaki) State names are shorter and translated into all languages, with descriptions for less common values
- (ticaki) Values the API reports as not available (-999) no longer create states; a state that already had a real value gets null, states that only ever had -999 are removed
- (ticaki) Added missing fields from real API responses: minutely rain/snow/sleet intensity, day_night liquid/ice accumulation and fire index, daily air quality index with the times of min/max

### 0.8.0 (2025-11-19)
- (ticaki) added day_night
- (ticaki) added haze icon fixes #18

### 0.7.1 (2025-10-16)
- (ticaki) Improved error logging

### 0.7.0 (2025-09-30)
- (ticaki) Added comprehensive astronomy data to daily forecast: twilight times, day/night length, solar noon, moonrise/moonset, and lunar transit
- (ticaki) Added human-readable time formats (HH:MM:SS) for duration fields

### 0.6.2 (2025-09-27)
- (ticaki) more robust fetch usage

### 0.6.1 (2025-09-26)
- (ticaki) Use the default icons for mostly-

### 0.6.0 (2025-09-25)
- (ticaki) icons from icebear added

### 0.5.0 (2025-09-24)
- (ticaki) Code migration from axios to node:fetch
- (ticaki) Corrected roles for visualisation (lovelance) fixes #19

### 0.4.1 (2025-09-12)
- (ticaki) Humidity is now displayed correctly in percent.  fixes #15
- (ticaki) Wind direction text is now translated into the system iobroker language. fixes #16

### 0.4.0 (2025-08-28)
- (ticaki) In the CA system of units, precipAccumulation is now output in mm.
- (ticaki) Use api version 2

### 0.3.0 (2025-08-25)
- (ticaki) update deps - inital latest release
- (ticaki) increase delay by 1.5 seconds

### 0.2.0 (2025-08-16)
- (ticaki) Configuration option to enter an interval in minutes. In the event of an error, no accelerated reconnection is used here.
- (ticaki) Use system language for summaries.

### 0.1.4 (2025-08-15)
- (ticaki) Ignore ECONNABORTED error code
- (ticaki) In the event of an error, new connection attempt in 10 minutes
- (ticaki) missing % added
- (ticaki) Startup log message added.

### 0.1.3 (2025-08-12)
- (ticaki) BREAKING: cloudCover, precipProbability, humidity and moonPhase are now percentage values

### 0.1.2 (2025-08-10)
- (ticaki) update icon

### 0.1.1 (2025-08-10)
- (ticaki) First version for the iobroker repository

### 0.1.0 (2025-08-09)
- (ticaki) units (us, ca, uk) added
- (ticaki) beautiful states :)
- (ticaki) Zero minutes and seconds in the interval.
- (ticaki) fixed: Language undefined not exist!

### 0.0.7 (2025-08-09)
- (ticaki) data removed from enumeration names

[Older changelogs can be found there](CHANGELOG_OLD.md)

## License

MIT License

Copyright (c) 2025-2026 ticaki <github@renopoint.de>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
