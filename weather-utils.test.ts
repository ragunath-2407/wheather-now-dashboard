import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapWmoCode,
  convertTemperature,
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

test('mapWmoCode maps day/night clear, rain, storm, snow, and missing codes safely', () => {
  const sunny = mapWmoCode(0, 1);
  assert.equal(sunny.description, 'Clear sky');
  assert.equal(sunny.weatherTheme, 'sunny');
  assert.equal(sunny.iconPath, '/assets/icons/clear-day.svg');

  const clearNight = mapWmoCode(0, 0);
  assert.equal(clearNight.weatherTheme, 'night');
  assert.equal(clearNight.iconPath, '/assets/icons/clear-night.svg');

  const rain = mapWmoCode(63, 1);
  assert.equal(rain.description, 'Moderate rain');
  assert.equal(rain.weatherTheme, 'rainy');

  const storm = mapWmoCode(95, 1);
  assert.equal(storm.weatherTheme, 'storm');

  const snow = mapWmoCode(73, 1);
  assert.equal(snow.weatherTheme, 'snow');

  const missing = mapWmoCode(null, 1);
  assert.equal(missing.description, 'Unavailable');
  assert.equal(missing.code, null);
});

test('temperature and wind speed unit conversions calculate accurately and handle missing values', () => {
  assert.equal(convertTemperature(0, 'C'), 0);
  assert.equal(convertTemperature(0, 'F'), 32);
  assert.equal(convertTemperature(25, 'F'), 77);
  assert.equal(convertTemperature(null, 'F'), null);

  assert.deepEqual(formatTemperatureParts(20.4, 'C'), {
    valueText: '20',
    unitText: '°C',
    fullText: '20°C',
  });
  assert.deepEqual(formatTemperatureParts(20, 'F'), {
    valueText: '68',
    unitText: '°F',
    fullText: '68°F',
  });
  assert.deepEqual(formatTemperatureParts(undefined, 'C'), {
    valueText: '--',
    unitText: '°C',
    fullText: '--°C',
  });

  assert.deepEqual(formatWindSpeed(10, 'C'), { valueText: '10', unitText: 'km/h' });
  assert.deepEqual(formatWindSpeed(16.0934, 'F'), { valueText: '10', unitText: 'mph' });
  assert.deepEqual(formatWindSpeed(null, 'F'), { valueText: '--', unitText: 'mph' });
});

test('precipitation and humidity formatters handle zeros and missing values safely', () => {
  assert.deepEqual(formatPrecipitation(0), { valueText: '0.0', unitText: 'mm' });
  assert.deepEqual(formatPrecipitation(2.45), { valueText: '2.5', unitText: 'mm' });
  assert.deepEqual(formatPrecipitation(null), { valueText: '--', unitText: 'mm' });

  assert.deepEqual(formatHumidity(64.6), { valueText: '65', unitText: '%' });
  assert.deepEqual(formatHumidity(undefined), { valueText: '--', unitText: '%' });
});

test('parseLocalDateTime and formatHourLabel parse local ISO strings without browser TZ drift', () => {
  const parsed = parseLocalDateTime('2026-12-14T15:05');
  assert.ok(parsed);
  assert.equal(parsed.weekday, 'Mon');
  assert.equal(parsed.dateText, 'Mon, Dec 14');
  assert.equal(parsed.timeText, '3:05 PM');
  assert.equal(parsed.time24Text, '15:05');

  assert.equal(formatHourLabel('2026-12-14T00:00', false), '12 AM');
  assert.equal(formatHourLabel('2026-12-14T14:00', false), '2 PM');
  assert.equal(formatHourLabel('2026-12-14T14:00', true), 'Now');
});

test('extractUpcomingHours slices 24 hours starting at current local hour', () => {
  const hourly = {
    time: ['2026-12-14T10:00', '2026-12-14T11:00', '2026-12-14T12:00', '2026-12-14T13:00'],
    temperature_2m: [10, 11, 12, 13],
    weather_code: [0, 1, 2, 3],
    precipitation_probability: [0, 10, 20, 30],
    is_day: [1, 1, 1, 1],
  };

  const sliced = extractUpcomingHours(hourly, '2026-12-14T11:30', 2);
  assert.equal(sliced.length, 2);
  assert.equal(sliced[0].time, '2026-12-14T11:00');
  assert.equal(sliced[0].isNow, true);
  assert.equal(sliced[0].tempC, 11);
  assert.equal(sliced[1].isNow, false);
  assert.equal(sliced[1].precipProb, 20);
});

test('extractDailyForecast extracts 5-day forecast entries safely', () => {
  const daily = {
    time: ['2026-12-14', '2026-12-15'],
    weather_code: [0, 61],
    temperature_2m_max: [14.2, 11.1],
    temperature_2m_min: [5.4, 3.8],
    sunrise: ['2026-12-14T07:58', '2026-12-15T07:59'],
    sunset: ['2026-12-14T15:52', '2026-12-15T15:52'],
  };
  const forecast = extractDailyForecast(daily, 5);
  assert.equal(forecast.length, 2);
  assert.equal(forecast[0].dayLabel, 'Today');
  assert.equal(forecast[0].sunrise, '07:58');
  assert.equal(forecast[1].dayLabel, 'Tue');
  assert.equal(forecast[1].code, 61);
});

test('URL builders and payload validation enforce inputs and required structures', () => {
  assert.throws(() => buildGeocodingUrl('   '), /enter a city name/i);
  const geoUrl = buildGeocodingUrl('New York');
  assert.ok(geoUrl.includes('name=New+York'));

  assert.throws(() => buildWeatherForecastUrl(95, 0), /Invalid geographic/);
  const weatherUrl = buildWeatherForecastUrl(51.5072, -0.1276);
  assert.ok(weatherUrl.includes('forecast_days=5'));
  assert.ok(weatherUrl.includes('wind_speed_10m'));

  assert.throws(() => validateWeatherPayload(null), /invalid response/i);
  assert.throws(() => validateWeatherPayload({ error: true, reason: 'Bad param' }), /Bad param/);
  assert.throws(() => validateWeatherPayload({}), /missing/i);
  assert.ok(validateWeatherPayload({ current: { temperature_2m: 12 } }));
});

test('addCityToHistory deduplicates, preserves order, and caps list length', () => {
  let list: Array<{ name: string; admin1: string; country: string; latitude: number; longitude: number }> = [];
  list = addCityToHistory(list, { name: 'London', country: 'UK', latitude: 51.5, longitude: -0.12 }, 3);
  list = addCityToHistory(list, { name: 'Tokyo', country: 'Japan', latitude: 35.68, longitude: 139.76 }, 3);
  list = addCityToHistory(list, { name: 'London', country: 'UK', latitude: 51.5, longitude: -0.12 }, 3);
  assert.equal(list.length, 2);
  assert.equal(list[0].name, 'London');
  assert.equal(list[1].name, 'Tokyo');

  assert.equal(formatRegionSubtitle({ name: 'Tokyo', admin1: 'Tokyo', country: 'Japan' }), 'Japan');
  assert.equal(
    formatRegionSubtitle({ name: 'Austin', admin1: 'Texas', country: 'United States' }),
    'Texas · United States'
  );
});
