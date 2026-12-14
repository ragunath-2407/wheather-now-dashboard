/**
 * Pure utility functions for WeatherNow dashboard.
 * Kept modular and framework-free so both script.js and automated unit tests can import them.
 */

export const OPEN_METEO_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * WMO Weather interpretation codes mapped to descriptions, SVG icon paths, and background themes.
 * @param {number|null|undefined} code
 * @param {number|boolean|null|undefined} isDay
 * @returns {{ description: string, iconPath: string, weatherTheme: string, code: number|null }}
 */
export function mapWmoCode(code, isDay = 1) {
  const daytime = isDay === 1 || isDay === true;
  if (code === null || code === undefined || Number.isNaN(Number(code))) {
    return {
      description: 'Unavailable',
      iconPath: daytime ? '/assets/icons/partly-cloudy-day.svg' : '/assets/icons/partly-cloudy-night.svg',
      weatherTheme: daytime ? 'cloudy' : 'night',
      code: null,
    };
  }

  const numericCode = Number(code);

  const table = {
    0: {
      description: 'Clear sky',
      dayIcon: '/assets/icons/clear-day.svg',
      nightIcon: '/assets/icons/clear-night.svg',
      theme: daytime ? 'sunny' : 'night',
    },
    1: {
      description: 'Mainly clear',
      dayIcon: '/assets/icons/clear-day.svg',
      nightIcon: '/assets/icons/clear-night.svg',
      theme: daytime ? 'sunny' : 'night',
    },
    2: {
      description: 'Partly cloudy',
      dayIcon: '/assets/icons/partly-cloudy-day.svg',
      nightIcon: '/assets/icons/partly-cloudy-night.svg',
      theme: daytime ? 'cloudy' : 'night',
    },
    3: {
      description: 'Overcast',
      dayIcon: '/assets/icons/cloudy.svg',
      nightIcon: '/assets/icons/cloudy.svg',
      theme: daytime ? 'cloudy' : 'night',
    },
    45: {
      description: 'Foggy',
      dayIcon: '/assets/icons/fog.svg',
      nightIcon: '/assets/icons/fog.svg',
      theme: daytime ? 'cloudy' : 'night',
    },
    48: {
      description: 'Depositing rime fog',
      dayIcon: '/assets/icons/fog.svg',
      nightIcon: '/assets/icons/fog.svg',
      theme: daytime ? 'cloudy' : 'night',
    },
    51: {
      description: 'Light drizzle',
      dayIcon: '/assets/icons/drizzle.svg',
      nightIcon: '/assets/icons/drizzle.svg',
      theme: 'rainy',
    },
    53: {
      description: 'Moderate drizzle',
      dayIcon: '/assets/icons/drizzle.svg',
      nightIcon: '/assets/icons/drizzle.svg',
      theme: 'rainy',
    },
    55: {
      description: 'Dense drizzle',
      dayIcon: '/assets/icons/drizzle.svg',
      nightIcon: '/assets/icons/drizzle.svg',
      theme: 'rainy',
    },
    56: {
      description: 'Freezing drizzle',
      dayIcon: '/assets/icons/drizzle.svg',
      nightIcon: '/assets/icons/drizzle.svg',
      theme: 'rainy',
    },
    57: {
      description: 'Heavy freezing drizzle',
      dayIcon: '/assets/icons/drizzle.svg',
      nightIcon: '/assets/icons/drizzle.svg',
      theme: 'rainy',
    },
    61: {
      description: 'Slight rain',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    63: {
      description: 'Moderate rain',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    65: {
      description: 'Heavy rain',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    66: {
      description: 'Light freezing rain',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    67: {
      description: 'Heavy freezing rain',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    71: {
      description: 'Slight snow fall',
      dayIcon: '/assets/icons/snow.svg',
      nightIcon: '/assets/icons/snow.svg',
      theme: 'snow',
    },
    73: {
      description: 'Moderate snow fall',
      dayIcon: '/assets/icons/snow.svg',
      nightIcon: '/assets/icons/snow.svg',
      theme: 'snow',
    },
    75: {
      description: 'Heavy snow fall',
      dayIcon: '/assets/icons/snow.svg',
      nightIcon: '/assets/icons/snow.svg',
      theme: 'snow',
    },
    77: {
      description: 'Snow grains',
      dayIcon: '/assets/icons/snow.svg',
      nightIcon: '/assets/icons/snow.svg',
      theme: 'snow',
    },
    80: {
      description: 'Slight rain showers',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    81: {
      description: 'Moderate rain showers',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    82: {
      description: 'Violent rain showers',
      dayIcon: '/assets/icons/rain.svg',
      nightIcon: '/assets/icons/rain.svg',
      theme: 'rainy',
    },
    85: {
      description: 'Slight snow showers',
      dayIcon: '/assets/icons/snow.svg',
      nightIcon: '/assets/icons/snow.svg',
      theme: 'snow',
    },
    86: {
      description: 'Heavy snow showers',
      dayIcon: '/assets/icons/snow.svg',
      nightIcon: '/assets/icons/snow.svg',
      theme: 'snow',
    },
    95: {
      description: 'Thunderstorm',
      dayIcon: '/assets/icons/thunderstorm.svg',
      nightIcon: '/assets/icons/thunderstorm.svg',
      theme: 'storm',
    },
    96: {
      description: 'Thunderstorm with hail',
      dayIcon: '/assets/icons/thunderstorm.svg',
      nightIcon: '/assets/icons/thunderstorm.svg',
      theme: 'storm',
    },
    99: {
      description: 'Severe thunderstorm',
      dayIcon: '/assets/icons/thunderstorm.svg',
      nightIcon: '/assets/icons/thunderstorm.svg',
      theme: 'storm',
    },
  };

  const entry = table[numericCode];
  if (!entry) {
    return {
      description: 'Mixed conditions',
      iconPath: daytime ? '/assets/icons/partly-cloudy-day.svg' : '/assets/icons/partly-cloudy-night.svg',
      weatherTheme: daytime ? 'cloudy' : 'night',
      code: numericCode,
    };
  }

  return {
    description: entry.description,
    iconPath: daytime ? entry.dayIcon : entry.nightIcon,
    weatherTheme: entry.theme,
    code: numericCode,
  };
}

/**
 * Converts Celsius temperature to target unit ('C' or 'F').
 * @param {number|null|undefined} celsius
 * @param {'C'|'F'} unit
 * @returns {number|null}
 */
export function convertTemperature(celsius, unit = 'C') {
  if (celsius === null || celsius === undefined || Number.isNaN(Number(celsius))) {
    return null;
  }
  const value = Number(celsius);
  if (unit === 'F') {
    return (value * 9) / 5 + 32;
  }
  return value;
}

/**
 * Formats temperature value with unit symbol.
 * @param {number|null|undefined} celsius
 * @param {'C'|'F'} unit
 * @param {boolean} includeUnitLetter
 * @returns {{ valueText: string, unitText: string, fullText: string }}
 */
export function formatTemperatureParts(celsius, unit = 'C', includeUnitLetter = true) {
  const converted = convertTemperature(celsius, unit);
  const unitText = includeUnitLetter ? `°${unit}` : '°';
  if (converted === null) {
    return {
      valueText: '--',
      unitText,
      fullText: `--${unitText}`,
    };
  }
  const rounded = Math.round(converted);
  return {
    valueText: String(rounded),
    unitText,
    fullText: `${rounded}${unitText}`,
  };
}

/**
 * Converts wind speed from km/h to km/h (metric 'C') or mph (imperial 'F').
 * @param {number|null|undefined} kmh
 * @param {'C'|'F'} unit
 * @returns {{ valueText: string, unitText: string }}
 */
export function formatWindSpeed(kmh, unit = 'C') {
  const unitText = unit === 'F' ? 'mph' : 'km/h';
  if (kmh === null || kmh === undefined || Number.isNaN(Number(kmh))) {
    return { valueText: '--', unitText };
  }
  const num = Number(kmh);
  const converted = unit === 'F' ? num * 0.621371 : num;
  return {
    valueText: String(Math.round(converted)),
    unitText,
  };
}

/**
 * Safely formats precipitation value in millimeters.
 * @param {number|null|undefined} mm
 * @returns {{ valueText: string, unitText: string }}
 */
export function formatPrecipitation(mm) {
  if (mm === null || mm === undefined || Number.isNaN(Number(mm))) {
    return { valueText: '--', unitText: 'mm' };
  }
  const num = Number(mm);
  const formatted = num === 0 ? '0.0' : num.toFixed(1);
  return { valueText: formatted, unitText: 'mm' };
}

/**
 * Safely formats humidity percentage.
 * @param {number|null|undefined} humidity
 * @returns {{ valueText: string, unitText: string }}
 */
export function formatHumidity(humidity) {
  if (humidity === null || humidity === undefined || Number.isNaN(Number(humidity))) {
    return { valueText: '--', unitText: '%' };
  }
  return { valueText: String(Math.round(Number(humidity))), unitText: '%' };
}

/**
 * Parses an Open-Meteo ISO local timestamp (YYYY-MM-DDTHH:MM) without shifting by browser timezone.
 * @param {string|null|undefined} isoStr
 * @returns {{ dateText: string, shortDateText: string, timeText: string, time24Text: string, weekday: string } | null}
 */
export function parseLocalDateTime(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') {
    return null;
  }
  const match = isoStr.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAYS_SHORT[utcDate.getUTCDay()];
  const monthName = MONTHS_SHORT[month - 1] || '';

  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const minutePadded = String(minute).padStart(2, '0');

  return {
    weekday,
    dateText: `${weekday}, ${monthName} ${day}`,
    shortDateText: `${monthName} ${day}`,
    timeText: `${hour12}:${minutePadded} ${period}`,
    time24Text: `${String(hour).padStart(2, '0')}:${minutePadded}`,
  };
}

/**
 * Formats an hourly timestamp string into a concise hour label.
 * @param {string} isoStr
 * @param {boolean} isNow
 * @returns {string}
 */
export function formatHourLabel(isoStr, isNow = false) {
  if (isNow) return 'Now';
  const parsed = parseLocalDateTime(isoStr);
  if (!parsed) return '--';
  const match = isoStr.match(/T(\d{2}):/);
  if (!match) return parsed.timeText;
  const hour = Number(match[1]);
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12} ${period}`;
}

/**
 * Extracts up to `count` upcoming hourly forecast slots starting at or after `currentIsoTime`.
 * @param {object} hourly
 * @param {string} currentIsoTime
 * @param {number} count
 * @returns {Array<{ time: string, isNow: boolean, tempC: number|null, code: number|null, precipProb: number|null, isDay: number }>}
 */
export function extractUpcomingHours(hourly, currentIsoTime, count = 24) {
  if (!hourly || !Array.isArray(hourly.time) || hourly.time.length === 0) {
    return [];
  }

  const currentHourPrefix =
    typeof currentIsoTime === 'string' && currentIsoTime.length >= 13
      ? `${currentIsoTime.slice(0, 13)}:00`
      : null;

  let startIndex = 0;
  if (currentHourPrefix) {
    const exactIndex = hourly.time.findIndex((t) => t >= currentHourPrefix);
    if (exactIndex !== -1) {
      startIndex = exactIndex;
    }
  }

  const endIndex = Math.min(startIndex + count, hourly.time.length);
  const result = [];

  for (let i = startIndex; i < endIndex; i++) {
    result.push({
      time: hourly.time[i],
      isNow: i === startIndex,
      tempC: Array.isArray(hourly.temperature_2m) ? hourly.temperature_2m[i] ?? null : null,
      code: Array.isArray(hourly.weather_code) ? hourly.weather_code[i] ?? null : null,
      precipProb: Array.isArray(hourly.precipitation_probability)
        ? hourly.precipitation_probability[i] ?? null
        : null,
      isDay: Array.isArray(hourly.is_day) ? hourly.is_day[i] ?? 1 : 1,
    });
  }

  return result;
}

/**
 * Validates and normalizes daily forecast entries from Open-Meteo `daily` response.
 * @param {object} daily
 * @param {number} maxDays
 */
export function extractDailyForecast(daily, maxDays = 5) {
  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    return [];
  }

  const count = Math.min(maxDays, daily.time.length);
  const items = [];

  for (let i = 0; i < count; i++) {
    const dateStr = daily.time[i];
    const parsed = parseLocalDateTime(dateStr);
    const sunriseParsed = parseLocalDateTime(Array.isArray(daily.sunrise) ? daily.sunrise[i] : null);
    const sunsetParsed = parseLocalDateTime(Array.isArray(daily.sunset) ? daily.sunset[i] : null);

    items.push({
      date: dateStr,
      dayLabel: i === 0 ? 'Today' : parsed ? parsed.weekday : '--',
      dateLabel: parsed ? parsed.shortDateText : dateStr,
      code: Array.isArray(daily.weather_code) ? daily.weather_code[i] ?? null : null,
      tempMaxC: Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[i] ?? null : null,
      tempMinC: Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[i] ?? null : null,
      sunrise: sunriseParsed ? sunriseParsed.time24Text : '--:--',
      sunset: sunsetParsed ? sunsetParsed.time24Text : '--:--',
    });
  }

  return items;
}

/**
 * Validates search input and builds Open-Meteo Geocoding URL.
 * @param {string} rawQuery
 * @returns {string}
 */
export function buildGeocodingUrl(rawQuery) {
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  if (!query) {
    throw new Error('Please enter a city name before searching.');
  }
  const params = new URLSearchParams({
    name: query,
    count: '6',
    language: 'en',
    format: 'json',
  });
  return `${OPEN_METEO_GEOCODING_URL}?${params.toString()}`;
}

/**
 * Builds Open-Meteo Forecast URL for combined current, hourly, and 5-day daily weather.
 * @param {number} latitude
 * @param {number} longitude
 * @returns {string}
 */
export function buildWeatherForecastUrl(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    throw new Error('Invalid geographic coordinates provided.');
  }
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '5',
  });
  return `${OPEN_METEO_FORECAST_URL}?${params.toString()}`;
}

/**
 * Validates that an Open-Meteo forecast JSON payload has expected structures.
 * @param {any} data
 */
export function validateWeatherPayload(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Weather API returned an invalid response.');
  }
  if (data.error) {
    throw new Error(data.reason || 'Weather API returned an error.');
  }
  if (!data.current || typeof data.current !== 'object') {
    throw new Error('Current weather data is missing from the API response.');
  }
  return data;
}

/**
 * Deduplicates and prepends a city entry to the recent searches list.
 * @param {Array<{ name: string, admin1?: string, country?: string, latitude: number, longitude: number }>} history
 * @param {{ name: string, admin1?: string, country?: string, latitude: number, longitude: number }} city
 * @param {number} maxItems
 * @returns {Array<{ name: string, admin1: string, country: string, latitude: number, longitude: number }>}
 */
export function addCityToHistory(history, city, maxItems = 6) {
  if (!city || !city.name || city.latitude === undefined || city.longitude === undefined) {
    return Array.isArray(history) ? history : [];
  }

  const normalized = {
    name: String(city.name).trim(),
    admin1: city.admin1 ? String(city.admin1).trim() : '',
    country: city.country ? String(city.country).trim() : '',
    latitude: Number(city.latitude),
    longitude: Number(city.longitude),
  };

  const existing = Array.isArray(history) ? history : [];
  const filtered = existing.filter((item) => {
    const sameCoords =
      Math.abs(Number(item.latitude) - normalized.latitude) < 0.05 &&
      Math.abs(Number(item.longitude) - normalized.longitude) < 0.05;
    const sameName =
      item.name?.toLowerCase() === normalized.name.toLowerCase() &&
      (item.country || '').toLowerCase() === normalized.country.toLowerCase();
    return !(sameCoords || sameName);
  });

  return [normalized, ...filtered].slice(0, maxItems);
}

/**
 * Formats secondary region/country string cleanly without pill badges.
 * @param {object} loc
 * @returns {string}
 */
export function formatRegionSubtitle(loc) {
  if (!loc) return '';
  const parts = [];
  if (loc.admin1 && loc.admin1 !== loc.name) {
    parts.push(loc.admin1);
  }
  if (loc.country) {
    parts.push(loc.country);
  }
  return parts.join(' · ');
}
