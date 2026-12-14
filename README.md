# WeatherNow — Real-Time Weather Dashboard

**Repository:** `weather-now-dashboard`  
**Title:** Real-Time Weather Dashboard Using Asynchronous JavaScript and RESTful APIs (Task 4)

WeatherNow is a responsive, production-grade weather dashboard built with semantic **HTML5**, modern **CSS3**, and **Vanilla JavaScript (ES6+)**. It integrates live public REST APIs from Open-Meteo using `fetch()`, `async`/`await`, safe DOM manipulation, and `localStorage` persistence—without any frontend UI frameworks.

---

## Features

- **Global City Search & Autocomplete**: Live city suggestions from the Open-Meteo Geocoding API showing city, administrative region, country, and coordinates with keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`).
- **Geolocation Support**: Explicit **Use My Location** button using the browser Geolocation API with permission and availability error handling.
- **Real-Time Current Conditions**:
  - Prominent hero overview displaying city, country/region, local date & time, last updated timestamp, live temperature, condition description, SVG weather icon, and feels-like temperature.
  - Seven dedicated atmospheric cards: **Current Temperature**, **Feels Like**, **Humidity**, **Wind Speed**, **Precipitation**, **Weather Condition**, and **Day / Night Status**.
- **24-Hour Hourly Forecast**: Horizontally scrollable hourly outlook with local time, weather icon, condition text, temperature, and precipitation probability (`%`).
- **5-Day Weather Forecast**: Five-day cards with day/date, condition icon and label, high/low temperatures, and sunrise/sunset times.
- **Temperature Unit Conversion**: Instant switching between **Celsius (°C / km/h)** and **Fahrenheit (°F / mph)** persisted in `localStorage`.
- **Dark Mode & Light Mode**: Accessible theme toggle powered by CSS custom properties and saved in `localStorage`.
- **Weather-Reactive Backgrounds**: Dynamic atmospheric gradients driven by real WMO weather codes and day/night status (`sunny`, `cloudy`, `rainy`, `storm`, `snow`, `night`).
- **Recent Search History**: Deduplicated city history stored in `localStorage` with quick-select buttons and **Clear History**.
- **Comprehensive Error Handling**: Handles empty queries, invalid city names, HTTP errors, rate limiting (429), malformed JSON, missing fields, and network failures with clear messages and a **Retry** action.

---

## Technologies Used

- **HTML5** (Semantic landmarks, ARIA attributes, accessible forms and controls)
- **CSS3** (CSS Grid, Flexbox, CSS Custom Properties, Glassmorphism, Media Queries for 320px–1440px+)
- **Vanilla JavaScript (ES6+)** (`fetch`, `async`/`await`, `try`/`catch`/`finally`, ES Modules, safe DOM APIs)
- **Browser LocalStorage** (Recent cities, theme preference, temperature unit)
- **Node Test Runner (`node:test`)** for pure utility unit tests

---

## API Information

WeatherNow uses the free, open-access [Open-Meteo](https://open-meteo.com/) RESTful APIs (no API key required):

1. **Geocoding API**:  
   `https://geocoding-api.open-meteo.com/v1/search?name={city}&count=6&language=en&format=json`
2. **Weather Forecast API**:  
   `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=5`

---

## Project Structure

```text
weather-now-dashboard/
├── index.html             # Semantic dashboard markup
├── style.css              # CSS3 custom properties, themes, glassmorphism, responsive layout
├── script.js              # Async API integration, DOM updates, event handlers, storage
├── weather-utils.js       # Pure WMO mapping, unit conversion, time parsing, validation
├── weather-utils.test.ts  # Unit tests for pure weather utilities
├── README.md              # Project documentation
└── assets/
    └── icons/             # Custom SVG weather and brand icons
```

---

## Installation & How to Run

### Option 1: Static Server / Vite Development Server
1. Clone the repository:
   ```bash
   git clone https://github.com/<your-username>/weather-now-dashboard.git
   cd weather-now-dashboard
   ```
2. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

### Option 2: Direct Static Hosting
Because WeatherNow uses standard ES Modules (`<script type="module" src="/script.js">`), you can serve the project root with any static HTTP server (such as `npx serve .` or VS Code Live Server).

### Running Unit Tests
```bash
npx --yes tsx --test weather-utils.test.ts
```

---

## Screenshots

- **Desktop Dashboard (Light & Dark Themes)**: Hero overview, 7 live atmospheric cards, 24-hour scrollable strip, and 5-day forecast grid.
- **Mobile Responsive View**: Single-column adaptive card stack and touch-scrollable hourly strip.

---

## Deployment

WeatherNow is ready for static deployment on **GitHub Pages**, **Netlify**, **Vercel**, or **Cloudflare Pages**:
- All API calls use HTTPS endpoints (`https://geocoding-api.open-meteo.com` and `https://api.open-meteo.com`), ensuring compatibility after deployment.
- Build production static files with:
  ```bash
  npm run build
  ```
  The optimized static output is generated in `dist/`.

---

## Developer Information

Developed as **Task 4 — Real-Time Weather Dashboard** demonstrating asynchronous JavaScript, RESTful API integration, dynamic DOM manipulation, error resilience, and responsive UI/UX engineering.
