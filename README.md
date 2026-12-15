# Saaf Hawa

Saaf Hawa is an installable web app (PWA) that shows air quality and smog risk for cities in Pakistan. In one look it tells you how bad the air is right now, how it will change over the next 5 days, whether smog conditions are building, and what to do about it.

It is built with Vite, React, TypeScript and Tailwind CSS. There is no account and no database. All data is real and comes from free public APIs. The only piece that runs on a server is one small forwarding function for the OpenAQ ground sensors (section 1 explains why it is needed).

The interface is available in English and Urdu, chosen in Settings. Urdu uses a full right to left layout and the Noto Nastaliq Urdu font.

## Contents

1. Data sources and endpoints
2. Requirements
3. Setup and running
4. Environment variables
5. Tests
6. Build and deploy
7. How the project is organised
8. Quality checks that were run
9. Manual QA checklist
10. Known limitations
11. Urdu and right to left layout

## 1. Data sources and endpoints

All three APIs were checked against their official documentation and against real responses before and during coding.

### Open-Meteo Air Quality API (model forecast, CAMS)

`GET https://air-quality-api.open-meteo.com/v1/air-quality`

| Parameter           | Value                                                                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| latitude, longitude | city or rounded GPS position, 4 decimals                                                                                                                                                         |
| hourly              | pm2_5, pm10, nitrogen_dioxide, ozone, sulphur_dioxide, carbon_monoxide, us_aqi, us_aqi_pm2_5, us_aqi_pm10, us_aqi_nitrogen_dioxide, us_aqi_ozone, us_aqi_sulphur_dioxide, us_aqi_carbon_monoxide |
| current             | the same list                                                                                                                                                                                    |
| forecast_days       | 5                                                                                                                                                                                                |
| past_days           | 2                                                                                                                                                                                                |
| timezone            | Asia/Karachi                                                                                                                                                                                     |
| timeformat          | unixtime                                                                                                                                                                                         |

Verified: every variable name, the `current` block (it has `time`, `interval` and the values), units in µg/m³, and that values can be null. For Pakistan the data comes from the CAMS global model (about 45 km grid, updated every 12 hours, 3 hourly steps that Open-Meteo turns into hourly values).

Adjusted: the brief listed only `us_aqi_pm2_5` and `us_aqi_pm10`. The app also asks for the four other sub indices, because the main pollutant is the one with the highest sub index and Open-Meteo's `us_aqi` is the highest of all six. `timeformat=unixtime` is used so times are exact numbers and never depend on the device clock.

Checked with real data: Open-Meteo builds the PM2.5 and PM10 index from the average of the 24 hours before each hour. The app's own EPA calculation (used when `us_aqi` is null) uses the same window, and a test proves it matches the API within 1 AQI point for every hour of two real responses.

### Open-Meteo Forecast API (weather that traps smog)

`GET https://api.open-meteo.com/v1/forecast`

| Parameter                                             | Value                                                                                                                                        |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| latitude, longitude                                   | same as above                                                                                                                                |
| hourly                                                | temperature_2m, relative_humidity_2m, wind_speed_10m, wind_direction_10m, boundary_layer_height, visibility, precipitation, surface_pressure |
| current                                               | temperature_2m, relative_humidity_2m, wind_speed_10m, wind_direction_10m, precipitation                                                      |
| forecast_days, past_days                              | 5 and 2, so the hours line up with the air quality data                                                                                      |
| timezone, timeformat                                  | Asia/Karachi, unixtime                                                                                                                       |
| wind_speed_unit, temperature_unit, precipitation_unit | kmh, celsius, mm                                                                                                                             |

Verified: all variable names and units. `boundary_layer_height` and `visibility` are not available from every weather model, so the app treats them as optional. If they are missing, the smog estimate leaves them out and says so.

### OpenAQ API v3 (ground sensors)

`GET https://api.openaq.org/v3/locations?coordinates={lat},{lon}&radius=25000&parameters_id=2&limit=20`

`GET https://api.openaq.org/v3/locations/{id}/latest`

Both need the header `X-API-Key`. Verified: `coordinates` is latitude then longitude, the largest radius is 25000 m, parameter 2 is PM2.5, and the field names (`distance`, `isMobile`, `sensors[].parameter.id`, `datetimeLast`, and in the latest readings `datetime.utc`, `value`, `sensorsId`).

#### Why there is one small server function (the only change from "no backend")

The brief asked for no backend, with every API called straight from the browser. That works for Open-Meteo, but not for OpenAQ, for two reasons that were both checked:

1. OpenAQ does not allow requests from browsers on other websites. Their FAQ says client side JavaScript requests are not possible, and a live test confirmed it: the browser's pre check (CORS preflight) gets a 401 answer without CORS headers, so the browser blocks the real request.
2. The key would be public. Anything named `VITE_...` is copied into the JavaScript that every visitor downloads, so anyone could copy the key and use up its limits.

So the app calls `/openaq/v3/...` on its own address, and one small forwarding function sends the request on to `api.openaq.org` and adds the key on the server side. The function keeps nothing, has no database and no accounts, only allows the two read only requests above with their four parameters (anything else gets 404), waits at most 9 seconds, and lets the hosting cache answers for a few minutes. The same code (`api/openaq.ts`) runs in all three places:

- `npm run dev` and `npm run preview`: a small plugin in `vite.config.ts`
- Vercel: `api/openaq.ts` is a Vercel function, `vercel.json` sends `/openaq/...` to it
- Netlify: `netlify/functions/openaq.mts` calls the same code

The key is read from `OPENAQ_API_KEY` (no `VITE_` prefix), so it never reaches the browser. A production build made with a key was searched for the key and for the `X-API-Key` header: neither is in the browser files. The build only records whether a key exists (true or false). Without a key the app does not ask for sensor data at all and shows "No ground station nearby".

The app looks at the 4 nearest fixed stations and shows the nearest one that reported PM2.5 in the last 6 hours. If there is no key or no such station, the card is replaced by the line "No ground station nearby". Nothing is ever made up.

## 2. Requirements

- Node.js 22.12 or newer (Node 24 LTS recommended). Check with `node -v`. Get it from https://nodejs.org
- npm (comes with Node.js)
- A current browser (Chrome, Edge, Firefox or Safari)

## 3. Setup and running

These steps work the same on Windows (PowerShell or the VS Code terminal), macOS and Linux.

1. Unzip the project and open the `saaf-hawa` folder in VS Code.
2. Open a terminal in that folder and install the packages:

   ```bash
   npm install
   ```

3. Optional, for ground sensor readings: copy `.env.example` to a new file called `.env` and put your OpenAQ key in it as `OPENAQ_API_KEY` (see section 4).
4. Start the app:

   ```bash
   npm run dev
   ```

5. Open http://localhost:5173 in your browser.

Useful commands:

| Command                    | What it does                                   |
| -------------------------- | ---------------------------------------------- |
| `npm run dev`              | starts the app for development                 |
| `npm test`                 | runs all unit tests once                       |
| `npm run test:watch`       | runs the tests again on every change           |
| `npm run lint`             | checks the code with ESLint                    |
| `npm run format`           | formats the code with Prettier                 |
| `npm run typecheck`        | checks all TypeScript types                    |
| `npm run build`            | type checks and builds the app into `dist`     |
| `npm run preview`          | serves the built app at http://localhost:4173  |
| `npm run fixtures:capture` | downloads fresh real API answers for the tests |

## 4. Environment variables

| Name             | Needed   | Where it is read                       | What it is for                                 |
| ---------------- | -------- | -------------------------------------- | ---------------------------------------------- |
| `OPENAQ_API_KEY` | optional | server side only (the forwarding step) | free OpenAQ API key for the ground sensor card |

To get a key, create a free account on the OpenAQ Explorer (https://explore.openaq.org) and copy the API key from your account settings. Then add this line to `.env`:

```
OPENAQ_API_KEY=your-key-here
```

Restart `npm run dev` after changing `.env`. On Vercel or Netlify, add the same name and value in the project's environment variables and redeploy.

The key stays secret: it has no `VITE_` prefix, so Vite never puts it into the browser code. Do not rename it to `VITE_OPENAQ_KEY`. `.env` is listed in `.gitignore`, so it is not uploaded to GitHub. Never paste the key into chat, screenshots or code files.

Open-Meteo needs no key. Its free API is for non commercial use and has daily limits.

## 5. Tests

```bash
npm test
```

There are 168 tests in 13 files, written with Vitest: 165 run every time, and 3 that need real OpenAQ answers are skipped until you save them with your key (see below). The tests run with the computer clock set to New York time on purpose, to prove that every time in the app is Pakistan time whatever the device says.

| File                            | What it checks                                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/lib/aqi.test.ts`           | EPA AQI from PM2.5 and PM10 at every 2024 breakpoint edge, truncation, categories, 500+, contrast of the badge colours |
| `src/lib/smogRisk.test.ts`      | smog risk scoring, weights, night only mixing layer, missing data, safety rules, level limits                          |
| `src/lib/cities.test.ts`        | the 18 cities, snapping a position outside Pakistan to the nearest city, search, smog season                           |
| `src/lib/series.test.ts`        | building the hourly data, our AQI when the model AQI is null, filling short gaps, leaving long gaps                    |
| `src/lib/forecast.test.ts`      | next 24 hours, past 48 hours, best time to go outside, daily summaries and trends                                      |
| `src/lib/time.test.ts`          | Pakistan time formatting                                                                                               |
| `src/lib/health.test.ts`        | advice for every profile and category, N95 above 150, the doctor line                                                  |
| `src/lib/alertsCore.test.ts`    | when an alert is sent, once per day and place                                                                          |
| `src/api/http.test.ts`          | 10 second timeout, retries with backoff (max 3), rate limits, offline, bad responses                                   |
| `src/api/parsing.test.ts`       | zod parsing with nulls and wrong shapes, request URLs, OpenAQ station choice, the browser never sends a key            |
| `api/openaq.test.ts`            | the forwarding step: adds the key on the server, never sends it back, only allows the two OpenAQ requests, errors      |
| `src/i18n/i18n.test.ts`         | Urdu text is complete (same keys as English, nothing empty, all in Urdu script) and used by the app logic              |
| `src/test/realFixtures.test.ts` | saved real Open-Meteo answers for Lahore and Karachi (11 tests), real OpenAQ answers once saved with a key (3 tests)   |

The real answers in `src/test/fixtures/real` were downloaded on 14 December 2026 with `npm run fixtures:capture`, using exactly the requests the app makes (a test checks that the requests still match). To save fresh ones:

```bash
npm run fixtures:capture
```

To also save OpenAQ answers, the script needs your key. If `OPENAQ_API_KEY` is already in `.env`, the command above uses it. Or give it for one run. In PowerShell:

```powershell
$env:OPENAQ_API_KEY="your-key-here"; npm run fixtures:capture
```

On macOS or Linux:

```bash
OPENAQ_API_KEY=your-key-here npm run fixtures:capture
```

To save one real OpenAQ answer by hand on Windows, without the project, this single PowerShell line works (put your key in place of YOUR_KEY):

```powershell
curl.exe -H "X-API-Key: YOUR_KEY" "https://api.openaq.org/v3/locations?coordinates=31.5204,74.3587&radius=25000&parameters_id=2&limit=20" -o openaq-locations-lahore.json
```

### What is tested with real data and what is checked live

- Saved real answers: the Open-Meteo air quality and weather answers for Lahore and Karachi (captured 14 December 2026 with the exact requests the app makes). The 3 OpenAQ real-answer tests run once you capture OpenAQ answers with your key.
- Checked live on 15 December 2026: both Open-Meteo APIs were called from the built app in Chrome (both answered 200, Lahore showed AQI 166, every screen filled with real numbers, no console errors), a fresh live capture passed all 11 real-data tests, and the forwarding step reached the real OpenAQ server (with a test key OpenAQ answered "Invalid credentials", which proves the key header was added on the server side).
- Not yet checked live: OpenAQ with a real key, a real Vercel or Netlify deployment, and notifications on a phone.

## 6. Build and deploy

```bash
npm run build
npm run preview
```

The finished site is in the `dist` folder. A PWA needs HTTPS, which Vercel and Netlify give you for free.

### Vercel

1. Put the project on GitHub (without `node_modules`, `dist` and `.env`, the `.gitignore` already handles this).
2. On https://vercel.com choose Add New, then Project, and import the repository.
3. Vercel detects Vite. The settings in `vercel.json` are used: build command `npm run build`, output folder `dist`.
4. Optional: under Environment Variables add `OPENAQ_API_KEY` with your key.
5. Click Deploy. If you add or change the key later, redeploy.

`vercel.json` sends `/openaq/...` to the function in `api/openaq.ts` and sets caching headers for the service worker and the assets.

### Netlify

1. On https://app.netlify.com choose Add new site, then Import an existing project, and pick the repository.
2. `netlify.toml` sets the build command, the `dist` folder, Node 22, the functions folder and caching headers. The function in `netlify/functions/openaq.mts` answers `/openaq/...`.
3. Optional: under Site configuration, Environment variables, add `OPENAQ_API_KEY`.
4. Deploy.

### Other static hosts

The app works on any static host. Static hosting can not run the forwarding function, so build without `OPENAQ_API_KEY` there: the ground sensor card then says "No ground station nearby" and everything else works.

## 7. How the project is organised

```
saaf-hawa/
  index.html                  page shell, sets the theme and language before the first paint
  vite.config.ts              Vite, Tailwind, PWA manifest, test settings, /openaq forwarding in dev,
                              the Urdu font address for the early download
  vercel.json, netlify.toml   hosting settings
  api/openaq.ts               the OpenAQ forwarding step (adds the secret key), a Vercel function
  netlify/functions/openaq.mts  the same forwarding step for Netlify
  scripts/capture-fixtures.mjs  saves real API answers for the tests
  scripts/urdu-font-characters.txt  the characters kept in the Urdu font file
  public/                     icons, favicon, robots.txt
  src/
    main.tsx                  starts React and registers the service worker
    App.tsx                   header, screens, tab bar, background colour and haze
    sw.ts                     service worker: offline app shell and background alert checks
    index.css                 Tailwind, colours, AQI background gradients, animations
    api/                      typed API layer
      http.ts                 fetch with 10 s timeout, retries, error kinds
      schemas.ts              zod schemas for every response
      openMeteo.ts            air quality and weather requests
      openaq.ts               ground sensor requests
      cache.ts                saved responses (30 minute freshness)
    lib/                      logic without React, all tested
      aqi.ts                  EPA AQI, categories, colours, WHO comparison
      smogRisk.ts             the smog risk index (fully commented)
      series.ts               turns API answers into clean hourly data
      forecast.ts             24 hour window, best time, daily summaries
      cities.ts               the 18 cities, search, location snapping
      health.ts               advice by AQI category and profile
      time.ts                 Pakistan time formatting
      alerts.ts, alertsCore.ts  notification alerts
      share.ts, units.ts, status.ts, storage.ts, kv.ts
    hooks/                    React hooks (data loading, settings, routing)
    components/               shared parts (cards, icons, bottom sheet, haze, tab bar)
    features/                 the screens
      today/                  main screen and its cards
      forecast/               hourly chart and daily cards
      cities/                 saved cities and compare view
      settings/               settings
      about/                  about the data, method, privacy, credits
    i18n/                     interface text
      en.ts                   English
      ur.ts                   Urdu (same keys, checked by tests)
      index.ts                language list and choice
    test/                     test setup, helpers and real fixtures
```

### How a few important parts work

Smog risk. `src/lib/smogRisk.ts` scores six signs of smog for each day from 0 to 1: PM2.5 (35 percent of the score), a mixing layer below 300 m at night and early morning (20), wind under 5 km/h (15), humidity over 70 percent (10), visibility under 2 km (10) and no rain (10). The weighted average gives Low (under 0.35), Elevated or High (0.6 and over). Missing factors are left out and the weights of the others are scaled up. Clean air is never rated High. The Why? sheet shows every factor, its weight and whether it is driving the risk. The app says clearly that this is an estimate and not an official warning.

Missing data. If `us_aqi` is null the app calculates the AQI itself from PM2.5 and PM10 with the official EPA breakpoints. Gaps of up to 3 hours are bridged with a straight line and shown as hollow dots on the chart. Longer gaps stay empty. Nothing crashes on a null value.

Caching. Responses are saved on the device. Saved data is shown at once, and new data is fetched when the saved copy is older than 30 minutes, when the tab becomes visible again or when the internet comes back. Offline, the last data is shown with an "Offline, showing data from X ago" label.

Errors. Each request has a 10 second timeout and up to 3 retries with growing waits. The app tells apart being offline, the service being down, too many requests and a location that was not found, and every error screen has a Try again button.

Time. Every time is shown in Pakistan time (PKT, UTC+5), whatever the time zone of the device.

Languages. Every piece of interface text lives in `src/i18n/en.ts` and `src/i18n/ur.ts`. Components get the text for the chosen language with the `useT()` hook. Texts with numbers in them are small functions, so each language can put the numbers where its grammar needs them. Section 11 explains the Urdu layout.

## 8. Quality checks that were run

- TypeScript type check, ESLint and Prettier: no errors or warnings.
- 165 tests pass, 3 are skipped until real OpenAQ answers are saved with a key.
- Initial JavaScript: about 140 KB gzipped (the limit in the brief was about 200 KB), including both languages. The forecast, cities, settings and about screens load only when opened, so the chart code is split out. The Urdu font is only downloaded when Urdu is chosen.
- Lighthouse 12 on the production build, mobile (slow phone test), run many times on a shared and busy test machine, so single scores jumped around by up to 10 points. Because Open-Meteo was rate limiting this shared network, the final comparison runs served the app's two Open-Meteo answers from a local copy of real saved answers with a 400 ms delay, so every run got the same data.
  - English: Performance 91 to 97 in the final runs (single runs on the live API ranged from 79 to 96, the lowest while Open-Meteo was rate limiting), Accessibility 100, Best Practices 100, SEO 100.
  - Urdu: Performance 78 to 91 in the final runs, middle value about 87. 90 or more was reached in 3 of 10 runs, not every time, so a steady 90+ is not claimed. Accessibility 100, Best Practices 100, SEO 100.
  - The early Urdu font download (section 11) brought the Urdu first paint (First Contentful Paint) from about 2.7 s to about 2.0 s in every paired run, the same as English. The largest paint (LCP) stayed at about 3.0 s, because the slow phone test still has to download the font (about 158 KB) together with the app code. Without the early download the Urdu score was 77 to 87.
- Lighthouse 12 no longer has a PWA category. Instead, installability was checked in Chrome (no manifest or service worker problems), and an offline reload was tested: the app opened from the service worker and showed the saved data with the offline label.
- Screens were checked at 320 px, 360 px and 1280 px wide, in light and dark mode, in English and in Urdu, with no sideways scrolling.
- With no OpenAQ key set, the app makes no sensor request and the console stays free of errors.

## 9. Manual QA checklist

1. Open the app. Within a few seconds you see the city, a large AQI number, its category with an icon, the colour scale, a one line summary and the main pollutant.
2. The background colour matches the AQI category and a light haze drifts. Turn on reduced motion in your system settings and reload: the haze stops moving.
3. The PM2.5 card shows µg/m³ and a "times the WHO guideline" figure.
4. The smog risk card shows Low, Elevated or High. Tap Why? and check the bottom sheet lists every factor with its weight. Close it with the X, the Escape key or by tapping outside.
5. Between October and February, a Punjab city shows the smog season note. Close it and reload: it stays closed.
6. Tap the city name. Search for "sial" and pick Sialkot. Reload the page: Sialkot is still selected.
7. Tap Use my location. Allow it: the app shows "My location, near ...". Deny it: a friendly message appears and nothing breaks.
8. Tap the star to save a city. Save at least two more, open Cities and compare 2 to 4 of them. They are sorted from worst to best and each has a small 5 day line.
9. Open Forecast. Hover, tap or use the arrow keys on the chart and check the time, AQI and pollutant breakdown update. Scroll left to see the faint past 48 hours. The Best window is shaded.
10. Tap a day card and check the sheet shows the lowest and highest AQI and the smog factors.
11. In Settings, switch the health profile and check the advice on Today changes. Switch the theme between System, Light and Dark. Change the units.
12. Turn on alerts, allow notifications and choose a threshold below tomorrow's forecast AQI. A notification appears, and it does not appear again when you reload, because each alert is sent once per day and place.
13. Tap Share today's air quality. On a phone the share sheet opens, on a computer the text is copied.
14. Without an OpenAQ key the line "No ground station nearby" is shown. With `OPENAQ_API_KEY` set (in `.env` for `npm run dev`, or in the hosting settings), Lahore shows a sensor reading labelled "Measured by ground sensor (OpenAQ)" next to the model value. In the browser's Network panel the request goes to `/openaq/...` on the app's own address and has no `X-API-Key` header.
15. Turn on airplane mode after one visit and reload: the app opens with the saved data and the Offline label. On a first visit while offline, a friendly "You are offline" message with a Try again button is shown.
16. Install the app (the install icon in the address bar on a computer, or Add to Home screen on a phone) and open it from the icon.
17. Use only the keyboard: Tab moves through everything, focus is always visible, and all buttons are at least 44 px tall.
18. In Settings, choose اردو. The whole app switches to Urdu in the Nastaliq font and the layout flips to right to left (the tab bar order, the cards, the switch and the arrows). Numbers with units such as 41.4 µg/m³ and 12 km/h stay in their normal order, and the charts still run left to right. Reload: Urdu stays. Search for لاہ or lah: both find Lahore. Choose English to switch back.

## 10. Known limitations

- The model values come from the CAMS global model, which averages over about 45 km. It can miss very local pollution, and it is a forecast, not a measurement. The About screen explains this.
- The smog risk index is a transparent estimate made from weather and pollution forecasts. It has not been checked against official smog records and is not an official warning.
- OpenAQ blocks direct browser requests, so ground sensor data needs the small forwarding function on Vercel, Netlify or `npm run dev` / `npm run preview`. A purely static host can not show sensor data. Many cities have no recent OpenAQ station within 25 km, and then the app says so.
- The Nastaliq font for Urdu is about 158 KB even after cutting it down to the Urdu alphabet, so the first Urdu visit on a slow phone takes longer than English (Lighthouse mobile Performance 78 to 91 in Urdu, see section 8). After that the font is kept on the device. Noto Nastaliq Urdu was kept on purpose because it is the script Urdu readers expect.
- The installed app's name (from the PWA manifest) and the browser's own permission prompts stay in English or the browser's language, because a web app can not change them.
- All Urdu text is in `src/i18n/ur.ts`. It was proofread for simple, natural Urdu, and a test checks that every English text has an Urdu version.
- Alerts have no server. They are checked when the app is opened. Background checks use Periodic Background Sync, which only Chrome and Edge support, mostly for installed apps, and the browser decides when they run (about twice a day at best). Safari and Firefox do not support it, and on iPhone notifications only work for apps added to the Home Screen.
- "Use my location" checks a rectangle around Pakistan, as the brief asked. The rectangle also covers parts of neighbouring countries, so a position there is shown as "My location, near" the nearest Pakistani city.
- The free Open-Meteo API is for non commercial use and limits how many requests can be made per day.

## 11. Urdu and right to left layout

- The language is chosen in Settings (English or اردو) and remembered on the device. A small script in `index.html` sets `lang="ur"` and `dir="rtl"` on the page before the first paint, so there is no flash of the English layout.
- Every interface text has an Urdu version, including error messages, the smog explanations, health advice, the About screen, share text and alert notifications. City and province names are in Urdu, and the city search finds a city by its Urdu or English name.
- The layout uses start and end instead of left and right, so cards, lists, the tab bar, the switch, bottom sheets and arrows flip for right to left.
- Numbers, units (µg/m³, km/h, °C) and pollutant names (PM2.5, NO2) stay in Latin letters, the way they are written in Urdu news. A number and its unit are kept together left to right, so the unit never jumps in front of the number.
- The hourly chart, the AQI colour scale and the PM2.5 meter are number lines and keep running left to right, as graphs do in Urdu textbooks. The words around them are right to left.
- The Noto Nastaliq Urdu font is self hosted. It is only downloaded when Urdu text is on the page, so English visitors never load it, and the service worker keeps a copy after the first use so Urdu also works offline. Nastaliq needs more line height than English, which `src/index.css` sets for Urdu only.
- For visitors whose saved language is Urdu, the small script in `index.html` starts the font download at once, together with the app code, instead of waiting until the app has started. This was measured to bring the first Urdu paint about 0.7 s earlier in Lighthouse's slow phone test. English visitors never get this download.
- Numbers that can end in a plus sign (AQI 500+, 10+) and numbers with units are kept left to right as one piece, so the sign or unit never jumps to the other side in the right to left layout.
- Dates and weekdays use the Urdu calendar names (for example منگل 15 دسمبر) with Pakistan time.
- Copernicus asks for its credit statement word for word, so on the About screen that one sentence stays in English with an Urdu note before it.
