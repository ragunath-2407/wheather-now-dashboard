import {
  mapWmoCode,
  formatTemperatureParts,
  formatWindSpeed,
  formatPrecipitation,
  formatHumidity,
  parseLocalDateTime,
  formatHourLabel,
  extractUpcomingHours,
  extractDailyForecast,
  buildGeocodingUrl,
  buildWeatherForecastUrl,
  validateWeatherPayload,
  addCityToHistory,
  formatRegionSubtitle,
} from './weather-utils.js';

const STORAGE_KEYS = {
  HISTORY: 'weathernow_recent_cities',
  THEME: 'weathernow_theme',
  UNIT: 'weathernow_unit',
};

const DEFAULT_CITY = {
  name: 'London',
  admin1: 'England',
  country: 'United Kingdom',
  latitude: 51.5072,
  longitude: -0.1276,
};

const appState = {
  unit: 'C',
  theme: 'light',
  currentLocation: null,
  weatherData: null,
  recentSearches: [],
  suggestions: [],
  highlightedSuggestionIndex: -1,
  lastRetryAction: null,
  lastUpdatedAt: null,
  isLoading: false,
};

// Cached DOM References
const dom = {
  html: document.documentElement,
  body: document.body,
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('city-search-input'),
  searchSubmitBtn: document.getElementById('search-submit-btn'),
  suggestionsBox: document.getElementById('search-suggestions'),
  locationBtn: document.getElementById('location-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  unitCBtn: document.getElementById('unit-c-btn'),
  unitFBtn: document.getElementById('unit-f-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeToggleLabel: document.getElementById('theme-toggle-label'),
  themeIconSun: document.getElementById('theme-icon-sun'),
  themeIconMoon: document.getElementById('theme-icon-moon'),
  recentList: document.getElementById('recent-searches-list'),
  clearHistoryBtn: document.getElementById('clear-history-btn'),
  loadingBanner: document.getElementById('loading-banner'),
  loadingMessage: document.getElementById('loading-message'),
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  retryBtn: document.getElementById('retry-btn'),
  dismissErrorBtn: document.getElementById('dismiss-error-btn'),
  emptyStatePanel: document.getElementById('empty-state-panel'),
  dashboardContent: document.getElementById('dashboard-content'),
  heroCityName: document.getElementById('current-city-name'),
  heroCountryName: document.getElementById('current-country-name'),
  heroDateTime: document.getElementById('current-date-time'),
  lastUpdatedTime: document.getElementById('last-updated-time'),
  heroTemperature: document.getElementById('hero-temperature'),
  heroTempUnit: document.getElementById('hero-temp-unit'),
  heroConditionText: document.getElementById('hero-condition-text'),
  heroFeelsLikeValue: document.getElementById('hero-feels-like-value'),
  heroWeatherIcon: document.getElementById('hero-weather-icon'),
  heroDayNightCaption: document.getElementById('hero-day-night-caption'),
  weatherCardsGrid: document.getElementById('weather-cards-grid'),
  hourlyForecastList: document.getElementById('hourly-forecast-list'),
  hourlyPrevBtn: document.getElementById('hourly-prev-btn'),
  hourlyNextBtn: document.getElementById('hourly-next-btn'),
  dailyForecastList: document.getElementById('daily-forecast-list'),
};

let searchDebounceTimer = null;

/* ==========================================================================
   Safe SVG Icon Builder (DOM-only, zero innerHTML)
   ========================================================================== */

function createLucideSvg(paths, viewBox = '0 0 24 24') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  paths.forEach((shape) => {
    const el = document.createElementNS(ns, shape.tag);
    Object.entries(shape.attrs).forEach(([key, val]) => {
      el.setAttribute(key, String(val));
    });
    svg.appendChild(el);
  });

  return svg;
}

const CARD_ICONS = {
  thermometer: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z' } },
    ]),
  feelsLike: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z' } },
      { tag: 'path', attrs: { d: 'M19 6h2' } },
      { tag: 'path', attrs: { d: 'M19 10h3' } },
    ]),
  humidity: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z' } },
    ]),
  wind: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2' } },
      { tag: 'path', attrs: { d: 'M9.6 4.6A2 2 0 1 1 11 8H2' } },
      { tag: 'path', attrs: { d: 'M12.6 19.4A2 2 0 1 0 14 16H2' } },
    ]),
  precipitation: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242' } },
      { tag: 'path', attrs: { d: 'M8 19v2' } },
      { tag: 'path', attrs: { d: 'M8 13v2' } },
      { tag: 'path', attrs: { d: 'M16 19v2' } },
      { tag: 'path', attrs: { d: 'M16 13v2' } },
      { tag: 'path', attrs: { d: 'M12 21v2' } },
      { tag: 'path', attrs: { d: 'M12 15v2' } },
    ]),
  dayStatus: () =>
    createLucideSvg([
      { tag: 'circle', attrs: { cx: 12, cy: 12, r: 4 } },
      { tag: 'path', attrs: { d: 'M12 2v2' } },
      { tag: 'path', attrs: { d: 'M12 20v2' } },
      { tag: 'path', attrs: { d: 'm4.93 4.93 1.41 1.41' } },
      { tag: 'path', attrs: { d: 'm17.66 17.66 1.41 1.41' } },
      { tag: 'path', attrs: { d: 'M2 12h2' } },
      { tag: 'path', attrs: { d: 'M20 12h2' } },
    ]),
  nightStatus: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' } },
    ]),
  dropletMini: () =>
    createLucideSvg([
      { tag: 'path', attrs: { d: 'M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z' } },
    ]),
};

/* ==========================================================================
   Core Network & Asynchronous API Functions
   ========================================================================== */

/**
 * Performs a fetch request with JSON parsing and comprehensive HTTP/network error handling.
 * @param {string} url
 * @returns {Promise<any>}
 */
async function fetchJsonSafe(url) {
  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch (networkErr) {
    throw new Error(
      'Unable to reach the weather service. Please check your internet connection and try again.'
    );
  }

  if (response.status === 429) {
    throw new Error('Weather API rate limit reached. Please wait a moment and retry.');
  }

  if (!response.ok) {
    throw new Error(`Weather service responded with an error (HTTP ${response.status}).`);
  }

  try {
    return await response.json();
  } catch (parseErr) {
    throw new Error('Received an invalid JSON response from the weather service.');
  }
}

/**
 * Fetches matching geographic coordinates for a city name via Open-Meteo Geocoding API.
 * @param {string} cityName
 * @returns {Promise<Array<object>>}
 */
export async function getCoordinates(cityName) {
  const url = buildGeocodingUrl(cityName);
  const data = await fetchJsonSafe(url);

  if (!data || typeof data !== 'object') {
    throw new Error('Geocoding service returned an unexpected response.');
  }

  if (!Array.isArray(data.results) || data.results.length === 0) {
    return [];
  }

  return data.results.map((item) => ({
    name: item.name,
    admin1: item.admin1 || '',
    country: item.country || item.country_code || '',
    latitude: item.latitude,
    longitude: item.longitude,
  }));
}

/**
 * Fetches current weather, hourly forecast, and 5-day forecast for coordinates.
 * @param {number} latitude
 * @param {number} longitude
 * @returns {Promise<object>}
 */
export async function fetchWeather(latitude, longitude) {
  const url = buildWeatherForecastUrl(latitude, longitude);
  const data = await fetchJsonSafe(url);
  return validateWeatherPayload(data);
}

/**
 * Fetches hourly and 5-day daily forecast data for coordinates.
 * @param {number} latitude
 * @param {number} longitude
 * @returns {Promise<{ hourly: object, daily: object }>}
 */
export async function fetchForecast(latitude, longitude) {
  const payload = await fetchWeather(latitude, longitude);
  return {
    hourly: payload.hourly || {},
    daily: payload.daily || {},
  };
}

/**
 * Searches matching cities for a query and updates the suggestions dropdown or selects top match.
 * @param {string} query
 * @param {boolean} autoSelectFirst
 */
export async function searchCity(query, autoSelectFirst = false) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  if (!trimmed) {
    hideSuggestions();
    showError('Please enter a city name to search.', { showRetry: false });
    dom.searchInput.focus();
    return;
  }

  clearError();

  if (autoSelectFirst) {
    showLoading(true, `Searching for "${trimmed}"...`);
  }

  try {
    const matches = await getCoordinates(trimmed);
    appState.suggestions = matches;
    appState.highlightedSuggestionIndex = -1;

    if (matches.length === 0) {
      renderEmptySuggestions(trimmed);
      if (autoSelectFirst) {
        showError(
          `No matching cities found for "${trimmed}". Check the spelling or try a nearby major city.`,
          { showRetry: false }
        );
      }
      return;
    }

    if (autoSelectFirst) {
      hideSuggestions();
      await loadWeatherForLocation(matches[0], { saveToHistory: true });
    } else {
      renderSuggestions(matches);
    }
  } catch (err) {
    hideSuggestions();
    showError(err.message || 'Unable to search for that city right now.', {
      showRetry: autoSelectFirst,
      retryFn: () => searchCity(trimmed, autoSelectFirst),
    });
  } finally {
    if (autoSelectFirst) {
      showLoading(false);
    }
  }
}

/**
 * Loads weather and forecast for a selected location object and updates the dashboard.
 * @param {object} locationMeta
 * @param {{ saveToHistory?: boolean }} options
 */
async function loadWeatherForLocation(locationMeta, options = { saveToHistory: true }) {
  const { saveToHistory = true } = options;
  appState.lastRetryAction = () => loadWeatherForLocation(locationMeta, options);
  clearError();
  showLoading(true, `Loading weather for ${locationMeta.name}...`);

  try {
    const weatherPayload = await fetchWeather(locationMeta.latitude, locationMeta.longitude);
    appState.currentLocation = locationMeta;
    appState.weatherData = weatherPayload;
    appState.lastUpdatedAt = new Date();

    if (saveToHistory && locationMeta.name !== 'Current Location') {
      appState.recentSearches = addCityToHistory(appState.recentSearches, locationMeta);
      saveRecentSearchesToStorage();
      renderRecentSearches();
    }

    updateDashboard(weatherPayload, locationMeta);
  } catch (err) {
    showError(err.message || 'Failed to retrieve weather data.', {
      showRetry: true,
      retryFn: () => loadWeatherForLocation(locationMeta, options),
    });
    if (!appState.weatherData) {
      dom.dashboardContent.hidden = true;
      dom.emptyStatePanel.hidden = false;
    }
  } finally {
    showLoading(false);
  }
}

/**
 * Resolves a human-readable city label from coordinates when using browser Geolocation.
 * Uses Nominatim reverse lookup with graceful fallback to Open-Meteo timezone city name.
 * @param {number} latitude
 * @param {number} longitude
 */
async function resolveLocationLabel(latitude, longitude) {
  try {
    const reverseUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}`;
    const response = await fetch(reverseUrl, {
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      const data = await response.json();
      const addr = data?.address || {};
      const city = addr.city || addr.town || addr.village || addr.municipality || addr.county;
      if (city) {
        return {
          name: city,
          admin1: addr.state || addr.region || '',
          country: addr.country || '',
          latitude,
          longitude,
        };
      }
    }
  } catch {
    // Graceful fallback handled below
  }

  return {
    name: 'Current Location',
    admin1: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    country: 'GPS Coordinates',
    latitude,
    longitude,
  };
}

/**
 * Requests user geolocation on explicit button click and fetches local weather.
 */
export async function getCurrentLocation() {
  if (!('geolocation' in navigator)) {
    showError('Geolocation is not supported by your browser. Please search for a city instead.', {
      showRetry: false,
    });
    return;
  }

  clearError();
  hideSuggestions();
  showLoading(true, 'Detecting your current location...');

  try {
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      });
    });

    const { latitude, longitude } = position.coords;
    const locationMeta = await resolveLocationLabel(latitude, longitude);
    await loadWeatherForLocation(locationMeta, {
      saveToHistory: locationMeta.name !== 'Current Location',
    });
  } catch (geoErr) {
    let message = 'Unable to retrieve your current location.';
    if (geoErr && typeof geoErr.code === 'number') {
      if (geoErr.code === 1) {
        message =
          'Location permission was denied. Please allow location access or search for your city above.';
      } else if (geoErr.code === 2) {
        message = 'Your current location is unavailable right now. Please try searching by city name.';
      } else if (geoErr.code === 3) {
        message = 'Location request timed out. Please retry or search for your city manually.';
      }
    }
    showError(message, {
      showRetry: true,
      retryFn: getCurrentLocation,
    });
    showLoading(false);
  }
}

/* ==========================================================================
   Dashboard Rendering & Safe DOM Manipulation
   ========================================================================== */

/**
 * Coordinates updating all dashboard sections from verified weather data.
 * @param {object} weatherData
 * @param {object} locationMeta
 */
export function updateDashboard(weatherData, locationMeta) {
  dom.emptyStatePanel.hidden = true;
  dom.dashboardContent.hidden = false;

  displayWeather(weatherData, locationMeta);
  displayForecast(weatherData.hourly, weatherData.daily);
}

/**
 * Updates Hero overview, dynamic weather background, and the 7 advanced weather metric cards.
 * @param {object} weatherData
 * @param {object} locationMeta
 */
export function displayWeather(weatherData, locationMeta) {
  const current = weatherData.current || {};
  const isDay = current.is_day ?? 1;
  const wmo = mapWmoCode(current.weather_code, isDay);

  // Update dynamic weather background attributes
  dom.body.setAttribute('data-weather', wmo.weatherTheme);
  dom.body.setAttribute('data-day', isDay === 1 ? 'day' : 'night');

  // Location & Timestamps
  dom.heroCityName.textContent = locationMeta.name || 'Selected Location';
  const regionLabel = formatRegionSubtitle(locationMeta);
  dom.heroCountryName.textContent = regionLabel || locationMeta.country || '';

  const localParsed = parseLocalDateTime(current.time);
  dom.heroDateTime.textContent = localParsed
    ? `${localParsed.dateText} · ${localParsed.timeText}`
    : 'Local time unavailable';

  if (appState.lastUpdatedAt) {
    const updatedStr = appState.lastUpdatedAt.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    dom.lastUpdatedTime.textContent = `Updated ${updatedStr}`;
  }

  // Hero Temperature & Condition
  const tempParts = formatTemperatureParts(current.temperature_2m, appState.unit, true);
  dom.heroTemperature.textContent = tempParts.valueText;
  dom.heroTempUnit.textContent = tempParts.unitText;

  const feelsParts = formatTemperatureParts(current.apparent_temperature, appState.unit, true);
  dom.heroFeelsLikeValue.textContent = feelsParts.fullText;
  dom.heroConditionText.textContent = wmo.description;

  dom.heroWeatherIcon.src = wmo.iconPath;
  dom.heroWeatherIcon.alt = `${wmo.description} icon`;
  dom.heroDayNightCaption.textContent = isDay === 1 ? 'Daytime atmosphere' : 'Nighttime atmosphere';

  // Render the 7 required Weather Information Cards
  const humidity = formatHumidity(current.relative_humidity_2m);
  const wind = formatWindSpeed(current.wind_speed_10m, appState.unit);
  const precip = formatPrecipitation(current.precipitation);
  const dayNightText = isDay === 1 ? 'Daytime' : 'Nighttime';

  const cardSpecs = [
    {
      title: 'Current Temperature',
      value: tempParts.valueText,
      unit: tempParts.unitText,
      note: 'Air temperature at 2m height',
      iconNode: CARD_ICONS.thermometer(),
    },
    {
      title: 'Feels Like',
      value: feelsParts.valueText,
      unit: feelsParts.unitText,
      note: 'Apparent temperature index',
      iconNode: CARD_ICONS.feelsLike(),
    },
    {
      title: 'Humidity',
      value: humidity.valueText,
      unit: humidity.unitText,
      note: 'Relative atmospheric moisture',
      iconNode: CARD_ICONS.humidity(),
    },
    {
      title: 'Wind Speed',
      value: wind.valueText,
      unit: wind.unitText,
      note: 'Measured at 10m altitude',
      iconNode: CARD_ICONS.wind(),
    },
    {
      title: 'Precipitation',
      value: precip.valueText,
      unit: precip.unitText,
      note: 'Current rain or snow volume',
      iconNode: CARD_ICONS.precipitation(),
    },
    {
      title: 'Weather Condition',
      value: wmo.description,
      unit: wmo.code !== null ? `WMO ${wmo.code}` : '',
      note: 'Live sky interpretation',
      isTextValue: true,
      isWide: true,
      imgSrc: wmo.iconPath,
      imgAlt: wmo.description,
    },
    {
      title: 'Day / Night Status',
      value: dayNightText,
      unit: localParsed ? localParsed.timeText : '',
      note: isDay === 1 ? 'Solar daylight period' : 'Nocturnal period',
      isTextValue: true,
      iconNode: isDay === 1 ? CARD_ICONS.dayStatus() : CARD_ICONS.nightStatus(),
    },
  ];

  const fragment = document.createDocumentFragment();

  cardSpecs.forEach((spec) => {
    const card = document.createElement('article');
    card.className = spec.isWide ? 'metric-card metric-card--wide glass-surface' : 'metric-card glass-surface';

    const topRow = document.createElement('div');
    topRow.className = 'metric-card-top';

    const titleEl = document.createElement('h3');
    titleEl.className = 'metric-title';
    titleEl.textContent = spec.title;

    const iconBox = document.createElement('div');
    iconBox.className = 'metric-icon-box';
    if (spec.imgSrc) {
      const img = document.createElement('img');
      img.src = spec.imgSrc;
      img.alt = spec.imgAlt || '';
      img.className = 'metric-icon-img';
      img.width = 24;
      img.height = 24;
      iconBox.appendChild(img);
    } else if (spec.iconNode) {
      iconBox.appendChild(spec.iconNode);
    }

    topRow.appendChild(titleEl);
    topRow.appendChild(iconBox);

    const valueRow = document.createElement('div');
    valueRow.className = 'metric-value-row';

    const valSpan = document.createElement('span');
    valSpan.className = spec.isTextValue
      ? 'metric-value metric-value--text'
      : 'metric-value tabular-nums';
    valSpan.textContent = spec.value;
    valueRow.appendChild(valSpan);

    if (spec.unit) {
      const unitSpan = document.createElement('span');
      unitSpan.className = 'metric-unit';
      unitSpan.textContent = spec.unit;
      valueRow.appendChild(unitSpan);
    }

    const noteEl = document.createElement('p');
    noteEl.className = 'metric-note';
    noteEl.textContent = spec.note;

    card.appendChild(topRow);
    card.appendChild(valueRow);
    card.appendChild(noteEl);
    fragment.appendChild(card);
  });

  dom.weatherCardsGrid.replaceChildren(fragment);
}

/**
 * Renders both the 24-hour scrollable forecast and the 5-day forecast grid.
 * @param {object} hourlyData
 * @param {object} dailyData
 */
export function displayForecast(hourlyData, dailyData) {
  const currentIsoTime = appState.weatherData?.current?.time || '';
  const hours = extractUpcomingHours(hourlyData, currentIsoTime, 24);
  const hourlyFragment = document.createDocumentFragment();

  if (hours.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'metric-note';
    emptyMsg.textContent = 'Hourly forecast data is currently unavailable for this location.';
    hourlyFragment.appendChild(emptyMsg);
  } else {
    hours.forEach((slot) => {
      const wmo = mapWmoCode(slot.code, slot.isDay);
      const temp = formatTemperatureParts(slot.tempC, appState.unit, false);

      const card = document.createElement('article');
      card.className = slot.isNow ? 'hourly-card is-now' : 'hourly-card';

      const timeEl = document.createElement('span');
      timeEl.className = 'hourly-time';
      timeEl.textContent = formatHourLabel(slot.time, slot.isNow);

      const img = document.createElement('img');
      img.src = wmo.iconPath;
      img.alt = wmo.description;
      img.className = 'hourly-icon';
      img.width = 40;
      img.height = 40;

      const tempEl = document.createElement('span');
      tempEl.className = 'hourly-temp tabular-nums';
      tempEl.textContent = temp.fullText;

      const condEl = document.createElement('span');
      condEl.className = 'hourly-condition';
      condEl.textContent = wmo.description;

      const precipEl = document.createElement('span');
      precipEl.className = 'hourly-precip tabular-nums';
      precipEl.appendChild(CARD_ICONS.dropletMini());
      const precipText = document.createElement('span');
      precipText.textContent =
        slot.precipProb !== null && slot.precipProb !== undefined
          ? `${Math.round(slot.precipProb)}%`
          : '--%';
      precipEl.appendChild(precipText);

      card.appendChild(timeEl);
      card.appendChild(img);
      card.appendChild(tempEl);
      card.appendChild(condEl);
      card.appendChild(precipEl);
      hourlyFragment.appendChild(card);
    });
  }

  dom.hourlyForecastList.replaceChildren(hourlyFragment);

  // 5-Day Forecast
  const days = extractDailyForecast(dailyData, 5);
  const dailyFragment = document.createDocumentFragment();

  if (days.length === 0) {
    const emptyDaily = document.createElement('p');
    emptyDaily.className = 'metric-note';
    emptyDaily.textContent = '5-day forecast data is currently unavailable.';
    dailyFragment.appendChild(emptyDaily);
  } else {
    days.forEach((day) => {
      const wmo = mapWmoCode(day.code, 1);
      const maxTemp = formatTemperatureParts(day.tempMaxC, appState.unit, true);
      const minTemp = formatTemperatureParts(day.tempMinC, appState.unit, true);

      const card = document.createElement('article');
      card.className = 'daily-card glass-surface';

      const dateRow = document.createElement('div');
      dateRow.className = 'daily-date-row';

      const dayName = document.createElement('span');
      dayName.className = 'daily-day';
      dayName.textContent = day.dayLabel;

      const dateText = document.createElement('span');
      dateText.className = 'daily-date';
      dateText.textContent = day.dateLabel;

      dateRow.appendChild(dayName);
      dateRow.appendChild(dateText);

      const iconRow = document.createElement('div');
      iconRow.className = 'daily-icon-row';

      const img = document.createElement('img');
      img.src = wmo.iconPath;
      img.alt = wmo.description;
      img.className = 'daily-icon';
      img.width = 48;
      img.height = 48;

      const condText = document.createElement('span');
      condText.className = 'daily-condition';
      condText.textContent = wmo.description;

      iconRow.appendChild(img);
      iconRow.appendChild(condText);

      const tempsRow = document.createElement('div');
      tempsRow.className = 'daily-temps';

      const highEl = document.createElement('span');
      highEl.className = 'daily-temp-high tabular-nums';
      highEl.textContent = `H: ${maxTemp.fullText}`;

      const lowEl = document.createElement('span');
      lowEl.className = 'daily-temp-low tabular-nums';
      lowEl.textContent = `L: ${minTemp.fullText}`;

      tempsRow.appendChild(highEl);
      tempsRow.appendChild(lowEl);

      const sunRow = document.createElement('div');
      sunRow.className = 'daily-sun-times';

      const sunriseBox = document.createElement('div');
      sunriseBox.className = 'sun-item';
      const srLabel = document.createElement('span');
      srLabel.className = 'sun-label';
      srLabel.textContent = 'Sunrise';
      const srVal = document.createElement('span');
      srVal.className = 'sun-val tabular-nums';
      srVal.textContent = day.sunrise;
      sunriseBox.appendChild(srLabel);
      sunriseBox.appendChild(srVal);

      const sunsetBox = document.createElement('div');
      sunsetBox.className = 'sun-item';
      const ssLabel = document.createElement('span');
      ssLabel.className = 'sun-label';
      ssLabel.textContent = 'Sunset';
      const ssVal = document.createElement('span');
      ssVal.className = 'sun-val tabular-nums';
      ssVal.textContent = day.sunset;
      sunsetBox.appendChild(ssLabel);
      sunsetBox.appendChild(ssVal);

      sunRow.appendChild(sunriseBox);
      sunRow.appendChild(sunsetBox);

      card.appendChild(dateRow);
      card.appendChild(iconRow);
      card.appendChild(tempsRow);
      card.appendChild(sunRow);
      dailyFragment.appendChild(card);
    });
  }

  dom.dailyForecastList.replaceChildren(dailyFragment);
}

/* ==========================================================================
   Search Suggestions Dropdown Rendering
   ========================================================================== */

function renderSuggestions(matches) {
  const fragment = document.createDocumentFragment();

  matches.forEach((city, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suggestion-item';
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', 'false');
    btn.dataset.index = String(idx);

    const mainCol = document.createElement('span');
    mainCol.className = 'suggestion-main';

    const cityName = document.createElement('span');
    cityName.className = 'suggestion-city';
    cityName.textContent = city.name;

    const region = document.createElement('span');
    region.className = 'suggestion-region';
    region.textContent = formatRegionSubtitle(city) || 'Global';

    mainCol.appendChild(cityName);
    mainCol.appendChild(region);

    const coords = document.createElement('span');
    coords.className = 'suggestion-coords';
    coords.textContent = `${Number(city.latitude).toFixed(2)}, ${Number(city.longitude).toFixed(2)}`;

    btn.appendChild(mainCol);
    btn.appendChild(coords);

    btn.addEventListener('click', () => {
      selectSuggestion(city);
    });

    fragment.appendChild(btn);
  });

  dom.suggestionsBox.replaceChildren(fragment);
  dom.suggestionsBox.hidden = false;
  dom.searchInput.setAttribute('aria-expanded', 'true');
}

function renderEmptySuggestions(query) {
  const msg = document.createElement('div');
  msg.className = 'suggestions-empty';
  msg.textContent = `No matching cities found for "${query}". Try another spelling.`;
  dom.suggestionsBox.replaceChildren(msg);
  dom.suggestionsBox.hidden = false;
  dom.searchInput.setAttribute('aria-expanded', 'true');
}

function hideSuggestions() {
  dom.suggestionsBox.hidden = true;
  dom.suggestionsBox.replaceChildren();
  dom.searchInput.setAttribute('aria-expanded', 'false');
  appState.highlightedSuggestionIndex = -1;
}

function selectSuggestion(city) {
  dom.searchInput.value = city.name;
  hideSuggestions();
  loadWeatherForLocation(city, { saveToHistory: true });
}

function updateHighlightedSuggestion() {
  const items = dom.suggestionsBox.querySelectorAll('.suggestion-item');
  items.forEach((el, idx) => {
    const isSelected = idx === appState.highlightedSuggestionIndex;
    el.classList.toggle('is-highlighted', isSelected);
    el.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    if (isSelected) {
      el.scrollIntoView({ block: 'nearest' });
    }
  });
}

/* ==========================================================================
   Loading & Error Notification Helpers
   ========================================================================== */

/**
 * Toggles non-blocking loading indicator and button states.
 * @param {boolean} isLoading
 * @param {string} message
 */
export function showLoading(isLoading, message = 'Fetching real-time weather data...') {
  appState.isLoading = isLoading;
  dom.loadingMessage.textContent = message;
  dom.loadingBanner.hidden = !isLoading;
  dom.refreshBtn.disabled = isLoading;
  dom.refreshBtn.classList.toggle('is-spinning', isLoading);
  dom.locationBtn.disabled = isLoading;
}

/**
 * Displays a friendly error banner with optional Retry action.
 * @param {string} message
 * @param {{ showRetry?: boolean, retryFn?: Function|null }} options
 */
export function showError(message, options = {}) {
  const { showRetry = true, retryFn = null } = options;
  dom.errorMessage.textContent = message;
  dom.errorBanner.hidden = false;

  if (!showRetry) {
    appState.lastRetryAction = null;
  } else if (retryFn) {
    appState.lastRetryAction = retryFn;
  }

  dom.retryBtn.hidden = !(showRetry && typeof appState.lastRetryAction === 'function');
}

function clearError() {
  dom.errorBanner.hidden = true;
  dom.errorMessage.textContent = '';
}

/* ==========================================================================
   LocalStorage: Recent Searches, Units & Theme
   ========================================================================== */

function loadPreferencesFromStorage() {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      appState.theme = savedTheme;
    }

    const savedUnit = localStorage.getItem(STORAGE_KEYS.UNIT);
    if (savedUnit === 'C' || savedUnit === 'F') {
      appState.unit = savedUnit;
    }

    const rawHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (rawHistory) {
      const parsed = JSON.parse(rawHistory);
      if (Array.isArray(parsed)) {
        appState.recentSearches = parsed;
      }
    }
  } catch {
    // Ignore storage read issues in restricted browser contexts
  }
}

function saveRecentSearchesToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(appState.recentSearches));
  } catch {
    // Ignore storage quota errors
  }
}

function applyTheme(theme) {
  appState.theme = theme;
  dom.html.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';

  dom.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
  dom.themeToggleBtn.setAttribute(
    'aria-label',
    isDark ? 'Switch to light mode' : 'Switch to dark mode'
  );
  dom.themeToggleLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  dom.themeIconSun.hidden = !isDark;
  dom.themeIconMoon.hidden = isDark;

  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage error
  }
}

function applyTemperatureUnit(unit) {
  appState.unit = unit;
  const isCelsius = unit === 'C';

  dom.unitCBtn.classList.toggle('is-active', isCelsius);
  dom.unitFBtn.classList.toggle('is-active', !isCelsius);
  dom.unitCBtn.setAttribute('aria-pressed', String(isCelsius));
  dom.unitFBtn.setAttribute('aria-pressed', String(!isCelsius));

  try {
    localStorage.setItem(STORAGE_KEYS.UNIT, unit);
  } catch {
    // Ignore storage error
  }

  if (appState.weatherData && appState.currentLocation) {
    updateDashboard(appState.weatherData, appState.currentLocation);
  }
}

function renderRecentSearches() {
  const fragment = document.createDocumentFragment();
  const list = appState.recentSearches;

  if (!list || list.length === 0) {
    const emptyText = document.createElement('p');
    emptyText.className = 'recent-empty';
    emptyText.textContent = 'Search a city to build your quick-access list.';
    fragment.appendChild(emptyText);
    dom.clearHistoryBtn.hidden = true;
  } else {
    dom.clearHistoryBtn.hidden = false;
    list.forEach((city) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recent-city-btn';
      btn.setAttribute(
        'aria-label',
        `Load weather for ${city.name}${city.country ? `, ${city.country}` : ''}`
      );

      const citySpan = document.createElement('span');
      citySpan.textContent = city.name;
      btn.appendChild(citySpan);

      if (city.country) {
        const countrySpan = document.createElement('span');
        countrySpan.className = 'recent-city-country';
        countrySpan.textContent = city.country;
        btn.appendChild(countrySpan);
      }

      btn.addEventListener('click', () => {
        loadWeatherForLocation(city, { saveToHistory: true });
      });

      fragment.appendChild(btn);
    });
  }

  dom.recentList.replaceChildren(fragment);
}

/* ==========================================================================
   Event Listeners & Initialization
   ========================================================================== */

function bindEvents() {
  // Form Submit (Enter or Search button)
  dom.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (
      !dom.suggestionsBox.hidden &&
      appState.highlightedSuggestionIndex >= 0 &&
      appState.suggestions[appState.highlightedSuggestionIndex]
    ) {
      selectSuggestion(appState.suggestions[appState.highlightedSuggestionIndex]);
      return;
    }
    searchCity(dom.searchInput.value, true);
  });

  // Live Autocomplete Suggestions on Input
  dom.searchInput.addEventListener('input', () => {
    const val = dom.searchInput.value.trim();
    clearTimeout(searchDebounceTimer);

    if (val.length < 2) {
      hideSuggestions();
      return;
    }

    searchDebounceTimer = setTimeout(() => {
      searchCity(val, false);
    }, 300);
  });

  // Keyboard Navigation for Suggestions Dropdown
  dom.searchInput.addEventListener('keydown', (event) => {
    if (dom.suggestionsBox.hidden || appState.suggestions.length === 0) {
      if (event.key === 'Escape') {
        hideSuggestions();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      appState.highlightedSuggestionIndex =
        (appState.highlightedSuggestionIndex + 1) % appState.suggestions.length;
      updateHighlightedSuggestion();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      appState.highlightedSuggestionIndex =
        appState.highlightedSuggestionIndex <= 0
          ? appState.suggestions.length - 1
          : appState.highlightedSuggestionIndex - 1;
      updateHighlightedSuggestion();
    } else if (event.key === 'Escape') {
      hideSuggestions();
    }
  });

  // Dismiss suggestions when clicking outside
  document.addEventListener('click', (event) => {
    if (!dom.searchForm.contains(event.target)) {
      hideSuggestions();
    }
  });

  // Current Location Button
  dom.locationBtn.addEventListener('click', () => {
    getCurrentLocation();
  });

  // Refresh Weather Button
  dom.refreshBtn.addEventListener('click', () => {
    if (appState.currentLocation) {
      loadWeatherForLocation(appState.currentLocation, { saveToHistory: false });
    } else {
      loadWeatherForLocation(DEFAULT_CITY, { saveToHistory: false });
    }
  });

  // Temperature Unit Toggles
  dom.unitCBtn.addEventListener('click', () => applyTemperatureUnit('C'));
  dom.unitFBtn.addEventListener('click', () => applyTemperatureUnit('F'));

  // Theme Toggle
  dom.themeToggleBtn.addEventListener('click', () => {
    const nextTheme = appState.theme === 'light' ? 'dark' : 'light';
    applyTheme(nextTheme);
  });

  // Clear Search History
  dom.clearHistoryBtn.addEventListener('click', () => {
    appState.recentSearches = [];
    saveRecentSearchesToStorage();
    renderRecentSearches();
  });

  // Error Banner Actions
  dom.retryBtn.addEventListener('click', () => {
    if (typeof appState.lastRetryAction === 'function') {
      appState.lastRetryAction();
    }
  });

  dom.dismissErrorBtn.addEventListener('click', () => {
    clearError();
  });

  // Hourly Scroll Buttons
  dom.hourlyPrevBtn.addEventListener('click', () => {
    dom.hourlyForecastList.scrollBy({ left: -340, behavior: 'smooth' });
  });

  dom.hourlyNextBtn.addEventListener('click', () => {
    dom.hourlyForecastList.scrollBy({ left: 340, behavior: 'smooth' });
  });
}

function initWeatherNow() {
  loadPreferencesFromStorage();
  applyTheme(appState.theme);
  applyTemperatureUnit(appState.unit);
  renderRecentSearches();
  bindEvents();

  const initialLocation =
    appState.recentSearches.length > 0 ? appState.recentSearches[0] : DEFAULT_CITY;
  loadWeatherForLocation(initialLocation, { saveToHistory: false });
}

initWeatherNow();
