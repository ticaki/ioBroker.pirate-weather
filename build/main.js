"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var utils = __toESM(require("@iobroker/adapter-core"));
var import_register = require("source-map-support/register");
var import_library = require("./lib/library");
var import_definition = require("./lib/definition");
var import_weather = require("./lib/weather");
class PirateWeather extends utils.Adapter {
  library;
  unload = false;
  online = null;
  getWeatherLoopTimeout = null;
  lang = "en";
  fetchs = /* @__PURE__ */ new Map();
  iconExistsCache = /* @__PURE__ */ new Map();
  constructor(options = {}) {
    super({
      ...options,
      name: "pirate-weather",
      useFormatDate: true
      // Use formatDate from utils
    });
    this.on("ready", this.onReady.bind(this));
    this.on("unload", this.onUnload.bind(this));
    this.library = new import_library.Library(this, "PirateWeather");
  }
  /**
   * Is called when databases are connected and adapter received configuration.
   */
  async onReady() {
    if (this.config.pollingInMinutes) {
      if (typeof this.config.pollIntervalMinutes !== "number" || this.config.pollIntervalMinutes < 1) {
        this.log.warn(
          `Invalid poll interval in minutes: ${this.config.pollIntervalMinutes}. Using safe value of 60 minutes.`
        );
        this.config.pollIntervalMinutes = 60;
      }
      this.config.pollIntervalMinutes = Math.ceil(this.config.pollIntervalMinutes);
    } else {
      if (typeof this.config.pollInterval !== "number" || this.config.pollInterval < 1) {
        this.log.warn(`Invalid poll interval: ${this.config.pollInterval}. Using default value of 1 hour.`);
        this.config.pollInterval = 1;
      }
      this.config.pollInterval = Math.ceil(this.config.pollInterval);
    }
    if (!this.config.apiToken) {
      this.log.error("API token is not set in the adapter configuration. Please set it in the adapter settings.");
      return;
    }
    if (!this.config.position || typeof this.config.position !== "string" || !this.config.position.split(",").every((coord) => !isNaN(parseFloat(coord)))) {
      this.log.error("Position is not set in the adapter configuration. Please set it in the adapter settings.");
      return;
    }
    if (this.config.hours < 0 || this.config.hours > 48) {
      this.log.warn(`Invalid hours to display: ${this.config.hours}. Using default value of 24 hours.`);
      this.config.hours = 24;
    }
    if (this.config.dayNightEnabled !== true) {
      this.delObject("weather.day_night", { recursive: true });
    }
    this.lang = this.language ? this.language.split("-")[0] : "en";
    (0, import_definition.setUnits)(this.config.units);
    await this.library.init();
    const states = await this.getStatesAsync("*");
    await this.library.initStates(states);
    await this.library.cleanUpArray("weather", 0);
    await this.delay(1e3);
    await this.getPirateWeatherLoop();
    this.log.info(
      `Pirate Weather adapter started with position: ${this.config.position} and poll interval: ${this.config.pollingInMinutes ? `${this.config.pollIntervalMinutes} minute(s)` : `${this.config.pollInterval} hour(s)`}.`
    );
  }
  getPirateWeatherLoop = async () => {
    var _a;
    let errorState = false;
    try {
      if (this.getWeatherLoopTimeout) {
        this.clearTimeout(this.getWeatherLoopTimeout);
      }
      await this.getData();
      await this.setState("info.connection", true, true);
      if (this.online !== true) {
        this.log.debug("Pirate Weather is online");
      }
      this.online = true;
    } catch (error) {
      if (error.name !== "AbortError") {
        const errorDetails = [];
        errorDetails.push(`Error in getPirateWeatherLoop:`);
        if (error instanceof Error) {
          errorDetails.push(`  Name: ${error.name}`);
          errorDetails.push(`  Message: ${error.message}`);
          const isHttpError = error.message.includes("HTTP") || error.status || error.url;
          if (error.stack && !isHttpError) {
            errorDetails.push(`  Stack: ${error.stack}`);
          }
        } else if (typeof error === "object" && error !== null) {
          errorDetails.push(`  Type: ${((_a = error.constructor) == null ? void 0 : _a.name) || "Object"}`);
          if (error.status) {
            errorDetails.push(`  HTTP Status: ${error.status}`);
          }
          if (error.statusText) {
            errorDetails.push(`  Status Text: ${error.statusText}`);
          }
          if (error.code) {
            errorDetails.push(`  Error Code: ${error.code}`);
          }
          errorDetails.push(`  Full Error: ${JSON.stringify(error, null, 2)}`);
        } else {
          errorDetails.push(`  Raw Error: ${String(error)}`);
        }
        this.log.error(errorDetails.join("\n"));
      }
      await this.setState("info.connection", false, true);
      if (this.online !== false) {
        this.log.warn("Pirate Weather is offline. Retrying in 10 minutes.");
      }
      this.online = false;
      errorState = true;
    } finally {
      if (!this.unload) {
        let loopTime = 6e5 + Date.now();
        if (this.config.pollingInMinutes) {
          loopTime = (/* @__PURE__ */ new Date()).setMinutes((/* @__PURE__ */ new Date()).getMinutes() + this.config.pollIntervalMinutes, 0);
          if (new Date(loopTime).getHours() != (/* @__PURE__ */ new Date()).getHours()) {
            loopTime = (/* @__PURE__ */ new Date()).setHours((/* @__PURE__ */ new Date()).getHours() + 1, 0, 0);
          }
        } else if (!errorState) {
          loopTime = (/* @__PURE__ */ new Date()).setHours((/* @__PURE__ */ new Date()).getHours() + this.config.pollInterval, 0, 0);
        }
        loopTime += 2e3 + Math.ceil(Math.random() * 3e3);
        this.log.debug(
          `Next update scheduled for: ${new Date(loopTime).toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" })}:${`00${Math.floor(loopTime / 1e3) % 60}`.slice(-2)}:${`000${loopTime % 1e3}`.slice(-3)}`
        );
        this.getWeatherLoopTimeout = this.setTimeout(() => {
          void this.getPirateWeatherLoop();
        }, loopTime - Date.now());
      }
    }
  };
  getData = async () => {
    const baseUrl = process.env.PIRATE_WEATHER_API_URL || "https://api.pirateweather.net";
    const url = `${baseUrl}/forecast/${this.config.apiToken}/${this.config.position}?units=${this.config.units || "si"}&icon=pirate&version=2&lang=${this.lang}${!this.config.minutes ? "&exclude=minutely" : ""}${this.config.dayNightEnabled ? `&include=day_night_forecast` : ``}`;
    const response = await this.fetch(url);
    if (this.unload) {
      return;
    }
    if (response) {
      this.iconExistsCache.clear();
      const data = response;
      this.log.debug(`Data fetched successfully: ${JSON.stringify(data)}`);
      const [latitude, longitude] = this.config.position.split(",").map(parseFloat);
      await (0, import_weather.transformWeatherData)(data, {
        hours: this.config.hours,
        units: this.config.units,
        minutes: !!this.config.minutes,
        latitude,
        longitude,
        translate: (text) => this.library.getTranslation(text),
        resolveIconUrl: (icon) => this.getIconUrl(icon)
      });
      await this.library.writeFromJson("weather", "weather", import_definition.genericStateObjects, data, true);
      const alerts = data.alerts && !Array.isArray(data.alerts) ? data.alerts.count : 0;
      await this.library.cleanUpArray("weather.alerts", alerts);
    } else {
      throw new Error("No data received from Pirate Weather API");
    }
  };
  /**
   * Ermittelt die URL des Icons: zuerst eine Datei mit exakt dem Icon-Namen, dann Alias bzw. vereinfachte
   * Basis-Variante, 'not-available' nur, wenn keine passende Datei existiert.
   *
   * @param icon Icon-Name aus der Pirate-Weather-API
   */
  async getIconUrl(icon) {
    const file = await (0, import_weather.resolveIconFile)(icon, (name) => this.iconFileExists(name));
    return `/adapter/${this.name}/icons/icebear/${file}.svg`;
  }
  async iconFileExists(name) {
    let exists = this.iconExistsCache.get(name);
    if (exists === void 0) {
      try {
        exists = await this.fileExistsAsync(`${this.name}.admin`, `icons/icebear/${name}.svg`);
      } catch {
        exists = false;
      }
      this.iconExistsCache.set(name, exists);
    }
    return exists;
  }
  onUnload(callback) {
    try {
      this.unload = true;
      void this.setState("info.connection", false, true);
      if (this.getWeatherLoopTimeout) {
        this.clearTimeout(this.getWeatherLoopTimeout);
      }
      for (const [controller, timeoutId] of this.fetchs.entries()) {
        try {
          if (timeoutId) {
            this.clearTimeout(timeoutId);
          }
          controller.abort();
        } catch {
        }
      }
      this.fetchs.clear();
      callback();
    } catch {
      callback();
    }
  }
  async fetch(url, init, timeout = 3e4) {
    var _a;
    const controller = new AbortController();
    const timeoutId = this.setTimeout(() => {
      try {
        controller.abort();
      } catch {
      }
      this.fetchs.delete(controller);
    }, timeout);
    this.fetchs.set(controller, timeoutId);
    try {
      const response = await fetch(url, {
        ...init,
        method: (_a = init == null ? void 0 : init.method) != null ? _a : "GET",
        signal: controller.signal
      });
      if (response.status === 200) {
        return await response.json();
      }
      const error = new Error(`HTTP ${response.status}: ${response.statusText || "Request failed"}`);
      error.status = response.status;
      error.statusText = response.statusText;
      error.url = url;
      throw error;
    } catch (error) {
      const id = this.fetchs.get(controller);
      if (typeof id !== "undefined") {
        this.clearTimeout(id);
      }
      this.fetchs.delete(controller);
      if (error.name === "AbortError") {
        throw error;
      }
      if (!error.url) {
        const enhancedError = new Error(
          `Fetch failed for ${url}: ${error.message || String(error)}`
        );
        enhancedError.originalError = error;
        enhancedError.url = url;
        throw enhancedError;
      }
      throw error;
    }
  }
}
if (require.main !== module) {
  module.exports = (options) => new PirateWeather(options);
} else {
  (() => new PirateWeather())();
}
//# sourceMappingURL=main.js.map
