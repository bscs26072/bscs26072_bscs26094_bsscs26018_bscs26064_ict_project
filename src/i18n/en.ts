import type { ApiErrorKind } from '../api/http'
import type { AqiCategoryId, PollutantId } from '../lib/aqi'
import type { Trend } from '../lib/forecast'
import type { HealthProfile } from '../lib/health'
import type { AqiSource } from '../lib/series'
import type { SmogFactorId, SmogLevel } from '../lib/smogRisk'

/*
  every piece of english interface text. the urdu file (ur.ts) has exactly the same
  shape, and typescript refuses to build if a key is missing there.
  texts with numbers in them are small functions, so each language can put the
  numbers where its grammar needs them.
*/

/* the numbers behind a smog factor, used to write its explanation in any language */
export interface SmogFacts {
  mean?: number | null
  hits?: number
  total?: number
  lowest?: number
  limit?: number
  totalMm?: number | null
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const en = {
  meta: { lang: 'en', locale: 'en-GB', dir: 'ltr', name: 'English' },
  appName: 'Saaf Hawa',
  documentTitle: 'Saaf Hawa: Air Quality Pakistan',
  documentTitleWithAqi: (place: string, aqi: string) => `${place}: AQI ${aqi} · Saaf Hawa`,

  common: {
    close: 'Close',
    retry: 'Try again',
    loading: 'Loading…',
    noData: 'No data',
    pkt: 'PKT',
    skipToContent: 'Skip to content',
    opensInNewTab: '(opens in a new tab)',
    today: 'Today',
    tomorrow: 'Tomorrow',
    justNow: 'just now',
    minutesAgo: (n: number) => `${n} min ago`,
    hoursAgo: (n: number) => `${n} h ago`,
    daysAgo: (n: number) => (n === 1 ? '1 day ago' : `${n} days ago`),
    listJoin: ', ',
  },

  tabs: {
    label: 'Main',
    today: 'Today',
    forecast: 'Forecast',
    cities: 'Cities',
    settings: 'Settings',
  },

  sources: {
    model: 'Model forecast (CAMS)',
    sensor: 'Measured by ground sensor (OpenAQ)',
  },

  aqi: {
    categories: {
      good: { label: 'Good', summary: 'Air quality is good. A great time to be outside.' },
      moderate: {
        label: 'Moderate',
        summary: 'Air is acceptable. Unusually sensitive people should take it easy outdoors.',
      },
      usg: {
        label: 'Unhealthy for Sensitive Groups',
        summary: 'Sensitive groups should limit long or heavy activity outdoors.',
      },
      unhealthy: { label: 'Unhealthy', summary: 'Unhealthy air today. Limit outdoor activity.' },
      veryUnhealthy: {
        label: 'Very Unhealthy',
        summary: 'Very unhealthy air. Avoid outdoor activity and keep windows closed.',
      },
      hazardous: {
        label: 'Hazardous',
        summary: 'Hazardous air. Stay indoors and keep activity light.',
      },
    } as Record<AqiCategoryId, { label: string; summary: string }>,
    pollutants: {
      pm25: { label: 'PM2.5', name: 'fine particles' },
      pm10: { label: 'PM10', name: 'coarse particles' },
      no2: { label: 'NO2', name: 'nitrogen dioxide' },
      o3: { label: 'O3', name: 'ozone' },
      so2: { label: 'SO2', name: 'sulphur dioxide' },
      co: { label: 'CO', name: 'carbon monoxide' },
    } as Record<PollutantId, { label: string; name: string }>,
  },

  places: {
    myLocation: 'My location',
    near: (city: string) => `Near ${city}`,
    cities: {
      lahore: 'Lahore',
      karachi: 'Karachi',
      islamabad: 'Islamabad',
      rawalpindi: 'Rawalpindi',
      faisalabad: 'Faisalabad',
      multan: 'Multan',
      peshawar: 'Peshawar',
      quetta: 'Quetta',
      gujranwala: 'Gujranwala',
      sialkot: 'Sialkot',
      hyderabad: 'Hyderabad',
      bahawalpur: 'Bahawalpur',
      sargodha: 'Sargodha',
      sukkur: 'Sukkur',
      abbottabad: 'Abbottabad',
      muzaffarabad: 'Muzaffarabad',
      gilgit: 'Gilgit',
      skardu: 'Skardu',
    } as Record<string, string>,
    provinces: {
      Punjab: 'Punjab',
      Sindh: 'Sindh',
      'Islamabad Capital Territory': 'Islamabad Capital Territory',
      'Khyber Pakhtunkhwa': 'Khyber Pakhtunkhwa',
      Balochistan: 'Balochistan',
      'Azad Jammu and Kashmir': 'Azad Jammu and Kashmir',
      'Gilgit-Baltistan': 'Gilgit-Baltistan',
    } as Record<string, string>,
  },

  header: {
    save: (city: string) => `Save ${city}`,
    removeSaved: (city: string) => `Remove ${city} from saved cities`,
    refresh: 'Refresh data',
    changeLocation: (name: string, subtitle: string | null) =>
      `Change location, currently ${name}${subtitle ? `, ${subtitle}` : ''}`,
  },

  status: {
    offline: 'Offline',
    offlineShowing: (ago: string) => `Offline · showing data from ${ago}`,
    updating: 'Updating…',
    couldNotRefresh: (ago: string) => `Could not refresh · showing data from ${ago}`,
    couldNotLoad: 'Could not load data',
    updated: (time: string, ago: string | null) => `Updated ${time} PKT${ago ? ` (${ago})` : ''}`,
    loading: 'Loading…',
  },

  errors: {
    offline: {
      title: 'You are offline',
      message:
        'Connect to the internet to load the air quality for this place. After the first load, the last forecast stays available offline.',
    },
    timeout: {
      title: 'The data service is slow',
      message: 'It did not answer in time. Please try again in a moment.',
    },
    rate_limited: {
      title: 'Too many requests',
      message: 'The free data service asked us to slow down. Please try again in a minute.',
    },
    no_coverage: {
      title: 'No forecast for this location',
      message: 'The air quality model has no data for this spot. Try a nearby city.',
    },
    bad_request: {
      title: 'Location not found',
      message: 'The data service could not find this location. Please pick a city from the list.',
    },
    not_found: {
      title: 'Location not found',
      message: 'The data service could not find this location. Please pick a city from the list.',
    },
    unauthorized: {
      title: 'Access was refused',
      message: 'The data service did not accept the request.',
    },
    invalid_response: {
      title: 'Unexpected data',
      message: 'The data service sent something we could not read. Please try again later.',
    },
    api_down: {
      title: 'The data service is down',
      message: 'We could not reach the air quality service. Please try again in a few minutes.',
    },
  } as Record<ApiErrorKind, { title: string; message: string }>,

  refreshBanner: {
    couldNotRefresh: (title: string) => `Could not refresh: ${title.toLowerCase()}.`,
    offline: 'You are offline.',
    showingSaved: (ago: string) => `Showing data saved ${ago}.`,
  },

  picker: {
    title: 'Choose a location',
    search: 'Search cities',
    useMyLocation: 'Use my location',
    finding: 'Finding your location…',
    favourites: 'Favourites',
    results: 'Results',
    allCities: 'All cities',
    noMatch: (query: string) => `No city matches “${query}”.`,
    noGeolocation: 'This browser cannot share your location. Please pick a city.',
    denied: 'Location permission was denied. You can still pick a city from the list.',
    failed: 'We could not find your location right now. Please pick a city from the list.',
    snapped: (city: string) =>
      `You seem to be outside Pakistan, so we are showing ${city}, the nearest city.`,
    near: (city: string) => `Showing your location near ${city}.`,
    addFavourite: (city: string) => `Add ${city} to favourites`,
    removeFavourite: (city: string) => `Remove ${city} from favourites`,
  },

  footer: {
    credits:
      'Air quality: Copernicus Atmosphere Monitoring Service (CAMS) model, via {openMeteo} (CC BY 4.0). Weather: {openMeteoName}. Ground sensors: {openAq}.',
    times: 'All times are Pakistan time (PKT).',
    about: 'About the data and privacy',
  },

  today: {
    loading: 'Loading air quality…',
    heroTitle: 'Air quality now',
    usAqi: 'US AQI',
    epaScale: 'EPA scale',
    noValue: 'There is no air quality value for this hour.',
    mainPollutant: 'Main pollutant',
    beyondScale: 'This is beyond the top of the AQI scale. The true PM2.5 level is shown below.',
    computedNote:
      'The model index was missing for this hour, so the app calculated it from PM2.5 and PM10 using the EPA formula.',
    interpolatedNote:
      'This hour is estimated from the hours around it because model data was missing.',
    daysTitle: 'Daily peak AQI',
    fullForecast: 'Full forecast',
    peak: (aqi: string, label: string) => `peak AQI ${aqi}, ${label}`,
    smogTitle: 'Smog risk today',
    smogDisclaimer: 'An estimate from weather conditions, not an official warning.',
    smogNoData: 'Not enough data to estimate smog risk for today.',
    mainFactors: (list: string) => `Main factors: ${list}.`,
    why: 'Why?',
    pm25Title: 'Fine particles (PM2.5)',
    pmNow: 'now',
    pmAverage: '24-hour average',
    withinWho: (limit: number) => `Within the WHO 24-hour guideline of ${limit} µg/m³.`,
    timesWho: (multiple: string, limit: number, currentHourOnly: boolean) =>
      `${multiple}x the WHO 24-hour guideline (${limit} µg/m³)${currentHourOnly ? ', based on the current hour' : ''}.`,
    meterLabel: 'PM2.5 compared with the WHO guideline',
    meterValue: (multiple: string) => `${multiple} times the guideline`,
    meterWho: 'WHO',
    meterFive: '5x',
    meterTen: '10x+',
    noPm25: 'No PM2.5 value for this hour.',
    pm10: 'PM10 (coarse particles):',
    bestTimeTitle: 'Best time to go outside',
    seeHourly: 'See the hourly forecast',
    healthTitle: 'What to do',
    healthFor: (profile: string) => `For: ${profile}`,
    weatherTitle: 'Weather now',
    temperature: 'Temperature',
    humidity: 'Humidity',
    wind: 'Wind',
    weatherMissing: 'Weather data is not available right now.',
    windFrom: (direction: string) => `Wind from the ${direction}`,
    sensorTitle: 'Nearest ground sensor',
    noStation: 'No ground station nearby',
    sensorError: 'Ground sensor data could not be loaded right now',
    kmAway: (km: string) => `${km} km away`,
    pm25Unit: 'µg/m³ PM2.5',
    measuredAt: (time: string, ago: string) => `at ${time} PKT (${ago})`,
    modelThisHour: 'this hour, model estimate',
    modelDifference: (percent: number, higher: boolean) =>
      `The model is about ${percent}% ${higher ? 'higher' : 'lower'} than this sensor.`,
    modelVsSensor: 'Model values cover a wide area and can differ from one local sensor.',
    aboutData: 'About the data',
    provider: (name: string) => `Data provider: ${name} via OpenAQ`,
    station: (id: number) => `Station ${id}`,
    share: "Share today's air quality",
    copied: 'Copied to the clipboard',
    shareFailed: 'Sharing is not available on this device',
    seasonLabel: 'Smog season',
    seasonBanner:
      'Smog season. In Punjab and northern Sindh, smog usually builds from October to February.',
    seasonHide: 'Hide the smog season note until next season',
  },

  smog: {
    levels: {
      low: { label: 'Low', summary: 'Weather is helping to clear pollution.' },
      elevated: { label: 'Elevated', summary: 'Conditions favour smog building up.' },
      high: {
        label: 'High',
        summary: 'Calm, stagnant air is likely to trap smog near the ground.',
      },
    } as Record<SmogLevel, { label: string; summary: string }>,
    withLabel: (level: string) => `Smog risk: ${level}`,
    factors: {
      pm25: 'Particle pollution',
      boundaryLayer: 'Low mixing layer',
      wind: 'Calm wind',
      humidity: 'High humidity',
      visibility: 'Low visibility',
      rain: 'No rain',
    } as Record<SmogFactorId, string>,
    detail: (id: SmogFactorId, available: boolean, f: SmogFacts): string => {
      switch (id) {
        case 'pm25':
          return f.mean == null
            ? 'No PM2.5 data for this day.'
            : `PM2.5 averages ${Math.round(f.mean)} µg/m³, ${(f.mean / 15).toFixed(1)}x the WHO 24-hour guideline.`
        case 'boundaryLayer':
          return available
            ? `Mixing layer below ${f.limit} m for ${f.hits} of ${f.total} night and morning hours (lowest about ${Math.round(f.lowest ?? 0)} m).`
            : 'Boundary layer height is not available for this location.'
        case 'wind':
          return available
            ? `Wind under ${f.limit} km/h for ${f.hits} of ${f.total} hours.`
            : 'Wind data is not available.'
        case 'humidity':
          return available
            ? `Humidity above ${f.limit}% for ${f.hits} of ${f.total} hours.`
            : 'Humidity data is not available.'
        case 'visibility':
          return available
            ? `Visibility under ${f.limit} km for ${f.hits} of ${f.total} hours (lowest about ${(f.lowest ?? 0).toFixed(1)} km).`
            : 'Visibility data is not available.'
        case 'rain':
          if (!available || f.totalMm == null) return 'Rain forecast is not available.'
          if (f.totalMm < 0.5) return 'No rain expected to wash pollution out of the air.'
          if (f.totalMm < 2) {
            return `Light rain (${f.totalMm.toFixed(1)} mm) may clean the air a little.`
          }
          return `Rain (${f.totalMm.toFixed(1)} mm) should wash out some pollution.`
      }
    },
    whyTitle: (level: string) => `Why is smog risk ${level.toLowerCase()}?`,
    score: (n: number) => `score ${n} of 100`,
    tagNoData: 'No data',
    tagDriving: 'Driving the risk',
    tagMinor: 'Minor',
    limitedData: 'Some weather data was missing, so this estimate is less certain than usual.',
    weightNote:
      'The number after each factor is its weight in the score. Follow official government advisories when they are issued.',
  },

  health: {
    profiles: {
      general: { label: 'General', description: 'Healthy adults' },
      sensitive: { label: 'Children and elderly', description: 'Young children and older adults' },
      heartLung: { label: 'Heart or lung condition', description: 'Asthma, COPD, heart disease' },
      pregnant: { label: 'Pregnant', description: 'People who are pregnant' },
      outdoor: {
        label: 'Outdoor workers and athletes',
        description: 'Long hours or hard exercise outside',
      },
    } as Record<HealthProfile, { label: string; description: string }>,
    titles: {
      mask: 'Masks',
      windows: 'Windows',
      exercise: 'Outdoor exercise',
      purifier: 'Air purifiers',
      commute: 'Driving and commuting',
    },
    exercise: [
      'A great day to exercise outside.',
      'Fine for most people. If you are unusually sensitive to air pollution, take it a little easier.',
      'Most people can still exercise outside. Take more breaks, and stop if you start coughing or feel short of breath.',
      'Move workouts indoors, or keep outdoor activity short and light.',
      'Avoid exercise outdoors. Choose light indoor activity instead.',
      'Avoid all physical effort outdoors and keep indoor activity light.',
    ],
    windows: [
      'Open windows to let fresh air in.',
      'Airing your home is fine. Prefer the cleaner hours of the day.',
      'Keep windows closed during the more polluted hours.',
      'Keep windows and doors closed as much as you can.',
      'Keep windows and doors closed and block gaps where outside air gets in.',
      'Keep windows and doors closed and block gaps where outside air gets in.',
    ],
    purifier: [
      'No air purifier is needed.',
      'No air purifier is needed.',
      'If you have an air purifier with a HEPA filter, running it indoors can help.',
      'Run an air purifier with a HEPA filter in the room where you spend the most time.',
      'Run an air purifier with a HEPA filter, with windows closed, especially where you sleep.',
      'Run an air purifier with a HEPA filter, with windows closed, especially where you sleep.',
    ],
    commute: [
      'No special precautions for travel.',
      'No special precautions for travel.',
      'In traffic, keep car windows up and set the air to recirculate.',
      'Keep car windows closed, use recirculation, and avoid walking or cycling beside busy roads.',
      'Keep car windows closed and use recirculation. Postpone trips that are not essential.',
      'Postpone trips that are not essential. If you must travel, keep car windows closed and use recirculation.',
    ],
    mask: {
      strong:
        'Wear a well-fitting N95 or KN95 mask outdoors. Cloth and surgical masks do not filter fine particles well.',
      consider: 'Consider a well-fitting N95 or KN95 mask if you spend time outdoors.',
      notNeeded: 'A mask is not usually needed.',
      none: 'No mask needed.',
      childNote: ' Masks are not suitable for very young children, so keep them indoors instead.',
    },
    notes: {
      general: null,
      sensitive:
        'Children and older adults breathe in more pollution for their size or recover more slowly, so act earlier than others.',
      heartLung:
        'Keep any prescribed medicines, such as an inhaler, with you and follow the plan your doctor gave you. Seek medical help if symptoms get worse.',
      pregnant: 'Pregnant people are advised to take the same care as other sensitive groups.',
      outdoor:
        'Plan heavy work or training for the cleanest hours, take more breaks indoors and drink plenty of water.',
    } as Record<HealthProfile, string | null>,
    disclaimer:
      'This is general guidance, not medical advice. Consult a doctor for personal advice.',
  },

  compass: {
    N: 'north',
    NE: 'north-east',
    E: 'east',
    SE: 'south-east',
    S: 'south',
    SW: 'south-west',
    W: 'west',
    NW: 'north-west',
  } as Record<string, string>,

  trend: {
    worse: 'Worse than the day before',
    better: 'Better than the day before',
    steady: 'About the same as the day before',
  } as Record<Trend, string>,

  forecast: {
    loading: 'Loading the forecast…',
    hourlyTitle: 'Next 24 hours',
    hourlySubtitle: 'Hourly AQI, with the last 48 hours shown faintly. Times are PKT.',
    dailyTitle: 'Next 5 days',
    noHourly: 'No hourly forecast is available for this place.',
    noDaily: 'No daily forecast is available.',
    past: '(past)',
    now: '(now)',
    best: 'Best',
    nowMarker: 'Now',
    pastMarker: 'Past 48 h',
    legendLabel: 'Chart legend',
    legendForecast: 'Forecast',
    legendPast: 'Past 48 hours',
    legendBest: 'Best time to go outside',
    legendEstimated: 'Estimated hour',
    mainSuffix: ' (main)',
    index: (n: number) => `index ${n}`,
    pmIndexNote:
      'The PM2.5 and PM10 index values use the average of the previous 24 hours, as the EPA scale defines them.',
    sliderLabel: 'Hourly AQI chart. Use the left and right arrow keys to move between hours.',
    source: {
      model: 'Model forecast (CAMS)',
      computed: 'Calculated from PM2.5 and PM10 (model index missing)',
      interpolated: 'Estimated across a short gap in the model data',
      missing: 'No data for this hour',
    } as Record<AqiSource, string>,
    summary: (min: string, max: string, peak: string | null, best: string | null) =>
      `Over the next 24 hours the AQI stays between ${min} and ${max}${peak ? `, highest around ${peak}` : ''}.${best ? ` Best time to go outside: ${best}` : ''}`,
    noValues: 'There are no AQI values for the next 24 hours.',
    valueNoData: (time: string) => `${time}, no data`,
    valueText: (time: string, aqi: string, label: string) => `${time}, AQI ${aqi}, ${label}`,
    range: (min: string, max: string) => `AQI ${min} to ${max}`,
    rangeSingle: (aqi: string) => `AQI ${aqi}`,
    mostOfDay: 'Most of the day:',
    lowest: 'Lowest AQI',
    highest: 'Highest AQI',
    mainPollutant: 'Main pollutant',
    basedOnHours: (n: number) => `Based on ${n} hours with data for this day.`,
    smogTitle: 'Smog risk',
    smogNoData: 'Not enough data to estimate smog risk for this day.',
    dayLabel: (day: string, date: string, category: string, range: string, smog: string | null) =>
      `${day}, ${date}. ${category}, ${range}.${smog ? ` Smog risk ${smog}.` : ''} Show details`,
    bestWhen: (sameDay: boolean, start: string, end: string) =>
      `${sameDay ? 'today' : 'tomorrow'} ${start} to ${end}`,
    bestVeryUnhealthy: (when: string) =>
      `The air stays very unhealthy for the next 24 hours. The least polluted time is ${when}.`,
    bestUnhealthy: (when: string) =>
      `The air stays unhealthy for the next 24 hours. The least polluted time is ${when}.`,
    bestPlain: (when: string, daytime: boolean) =>
      daytime
        ? `${capitalise(when)}.`
        : `${capitalise(when)} (there is no cleaner daytime window).`,
  },

  citiesScreen: {
    title: 'Cities',
    find: 'Find a city',
    saved: 'Saved cities',
    showing: 'Showing',
    removeSaved: (city: string) => `Remove ${city} from saved cities`,
    emptySaved:
      'Tap the star next to a city (here in the city finder or at the top of the Today screen) to save it. Saved cities can be compared side by side.',
    compareTitle: 'Compare cities',
    compareHint: 'Star 2 to 4 cities to compare them side by side.',
    compareChoose: 'Choose up to 4 favourites to compare.',
    compareGroup: 'Cities to compare',
    sortedForScreenReaders: 'Sorted from the worst air to the best.',
    chooseTwo: 'Choose at least 2 cities.',
    sortedNote:
      "Sorted from the worst air to the best, by current AQI. The small line shows each day's peak AQI.",
    rank: (n: number) => `Rank ${n}`,
    couldNotLoad: 'Could not load this city.',
    retry: 'Retry',
    view: 'View',
    viewFor: (city: string) => ` ${city} on the Today screen`,
    sparkline: (city: string, days: number) =>
      `Daily peak AQI in ${city} for the next ${days} days`,
  },

  sparkline: {
    /* the chart title and its values, read out by screen readers */
    label: (title: string, values: string) => `${title}. ${values}`,
    notEnough: 'Not enough data',
    day: (n: number) => `Day ${n}`,
    noData: 'no data',
  },

  settings: {
    title: 'Settings',
    appearance: 'Appearance',
    theme: 'Theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    language: 'Language',
    healthFor: 'Health advice for',
    healthNote: 'General guidance only, not medical advice. Consult a doctor for personal advice.',
    units: 'Units',
    temperature: 'Temperature',
    temperatureUnit: 'Temperature unit',
    windSpeed: 'Wind speed',
    windUnit: 'Wind speed unit',
    unitsNote: 'Pollution is always shown in µg/m³ and the US EPA AQI.',
    alerts: 'Alerts',
    alertSwitch: 'Warn me about bad air tomorrow',
    alertFor: (place: string | null) =>
      `For the place you are viewing${place ? ` (${place})` : ''}.`,
    yourLocation: 'your location',
    noNotifications: 'This browser cannot show notifications.',
    blocked:
      'Notifications are blocked for this site. Allow them in your browser settings, then turn alerts on again.',
    threshold: "Notify when tomorrow's AQI goes above",
    thresholdLabel: 'Alert threshold',
    thresholdMeans: (n: number, label: string) => `Above ${n} means ${label} or worse.`,
    background: {
      registered:
        'Background checks are on. The browser decides when to run them, usually about twice a day, and may skip them to save battery.',
      'not-allowed':
        'Background checks are not allowed for this site yet. Installing the app (Add to Home screen) usually allows them in Chrome and Edge.',
      unsupported:
        'This browser cannot check in the background, so alerts only come when you open Saaf Hawa.',
      off: 'Alerts are off.',
    } as Record<'registered' | 'not-allowed' | 'unsupported' | 'off', string>,
    alertsNote:
      'Saaf Hawa has no alert server, so it cannot push alerts. It checks the forecast each time you open the app. Chrome and Edge can also run the check in the background for an installed app, about twice a day. Safari and Firefox do not support background checks, and iPhones only show notifications for apps added to the Home Screen. Each alert is sent once per day and place.',
    data: 'Data on this device',
    dataNote:
      'Forecasts are saved on this device so the app opens quickly and works offline. Your settings, saved cities and alert choice are stored here too. Nothing is sent to us, there is no account.',
    clearConfirm: 'Clear the saved forecasts? Your settings and saved cities stay.',
    clear: 'Clear data',
    cancel: 'Cancel',
    clearCached: 'Clear cached data',
    cleared: 'Saved air quality data was cleared',
    aboutRow: 'About the data',
    aboutRowSub: 'Sources, the smog method, privacy and credits',
  },

  about: {
    back: 'Settings',
    title: 'About the data',
    sourcesTitle: 'Where the numbers come from',
    modelLead: 'Model forecast (CAMS).',
    modelText:
      'Air quality now and for the next days comes from the Copernicus Atmosphere Monitoring Service global forecast, a computer model run by ECMWF for the European Union. It covers the whole world on a grid of about 45 km, forecasts 5 days ahead and is updated every 12 hours. We get it through the free {link}, which also gives the US AQI for each hour.',
    modelLink: 'Open-Meteo Air Quality API',
    weatherLead: 'Weather.',
    weatherText:
      'Temperature, humidity, wind, rain, visibility and the height of the mixing layer come from the {link}, which combines national weather service models.',
    weatherLink: 'Open-Meteo Forecast API',
    sensorLead: 'Measured by ground sensor (OpenAQ).',
    sensorText:
      'Where a monitoring station within 25 km has reported PM2.5 in the last 6 hours, its reading is shown next to the model value. {link} collects these readings from governments, research groups and community sensor networks. If there is no such station, the app says so and shows nothing in its place.',
    sensorLink: 'OpenAQ',
    differTitle: 'Why the model and a sensor can disagree',
    differPoints: [
      'A model value is an average over a large area (about 45 by 45 km). A sensor measures one spot, which may be next to a busy road, a market or a factory.',
      'The model works from estimates of emissions. Local sources such as crop burning, brick kilns or rubbish fires can be missing or out of date.',
      'Sensors differ in quality. Low-cost sensors can read too high in very humid or foggy air, and any sensor can drift if it is not maintained.',
      'The model has 3-hourly steps that are smoothed into hourly values, so short spikes can be missed.',
    ],
    differSummary:
      'Use the model for the regional picture and the forecast, and the sensor as a reality check for right now.',
    scaleTitle: 'The AQI scale',
    scaleIntro:
      'Saaf Hawa uses the US EPA Air Quality Index. The AQI of an hour is set by the worst pollutant at that hour. For PM2.5 and PM10 the index uses the average of the previous 24 hours, as the EPA scale is defined. The scale ends at 500, higher values are shown as 500+ while the true PM2.5 level is still given.',
    tableCaption: 'AQI categories',
    columnCategory: 'Category',
    columnAqi: 'AQI',
    columnPm25: 'PM2.5 (µg/m³)',
    range: (low: number, high: number) => `${low} to ${high}`,
    rangeOpen: (low: number) => `${low}+`,
    rangeToOpen: (low: number, high: number) => `${low} to ${high}+`,
    scaleNote: (limit: number) =>
      `PM2.5 levels use the breakpoints the EPA adopted in 2024. The WHO guideline used for comparison is the 2021 limit of ${limit} µg/m³ for a 24-hour average.`,
    methodTitle: 'How the smog risk is estimated',
    methodIntro:
      'Winter smog forms when pollution meets calm, damp, cold air that traps it near the ground. For each day the app scores six signs of this from 0 to 1 and takes a weighted average:',
    methodPm25: (weight: string, clean: number, severe: number) => ({
      lead: `Particle pollution (${weight}):`,
      text: `the daily average PM2.5, from ${clean} µg/m³ (score 0) to ${severe} µg/m³ or more (score 1).`,
    }),
    methodBoundaryLayer: (weight: string, limit: number) => ({
      lead: `Low mixing layer (${weight}):`,
      text: `share of night and early morning hours (18:00 to 10:00) when the boundary layer is below ${limit} m.`,
    }),
    methodWind: (weight: string, limit: number) => ({
      lead: `Calm wind (${weight}):`,
      text: `share of hours with wind under ${limit} km/h.`,
    }),
    methodHumidity: (weight: string, limit: number) => ({
      lead: `High humidity (${weight}):`,
      text: `share of hours above ${limit}% relative humidity, which helps fog form.`,
    }),
    methodVisibility: (weight: string, km: number) => ({
      lead: `Low visibility (${weight}):`,
      text: `share of hours with visibility under ${km} km.`,
    }),
    methodRain: (weight: string, none: number, wash: number) => ({
      lead: `No rain (${weight}):`,
      text: `less than ${none} mm in the day scores 1, up to ${wash} mm scores 0.5, more scores 0.`,
    }),
    methodLevels: (elevated: number, high: number, already: number) =>
      `A score under ${elevated} is Low, from ${elevated} it is Elevated and from ${high} it is High. Clean air is never rated High, and a daily PM2.5 average of ${already} µg/m³ or more is never rated Low. Missing weather values are left out rather than guessed, and the app says when that makes the estimate less certain.`,
    methodWarning:
      'This is an estimate made by the app from forecast data. It is not an official warning. Always follow advisories from government authorities.',
    privacyTitle: 'Privacy',
    privacyPoints: [
      'No accounts, no analytics, no ads and no tracking.',
      'Your location is only used when you tap “Use my location”. It is rounded to about 1 km on your device and only sent, as coordinates, to the data services above to get the forecast for that point. Requests for ground sensor readings pass through this site’s own forwarding step on the way to OpenAQ.',
      'Settings, saved cities and downloaded forecasts stay in your browser on this device. You can clear the forecasts in Settings.',
      'Alerts are checked on your device. No server knows your alert settings.',
    ],
    creditsTitle: 'Credits and licences',
    creditOpenMeteo: 'Air quality and weather data by {openMeteo}, licensed under {licence}.',
    copernicusIntro: '',
    creditCopernicus: (year: number) =>
      `Contains modified Copernicus Atmosphere Monitoring Service information ${year}. Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.`,
    creditOpenAq:
      'Ground sensor data from {openAq}. Each reading belongs to the provider named on the sensor card and is used under that provider’s licence.',
    creditFonts:
      'Inter typeface by Rasmus Andersson and Noto Nastaliq Urdu by the Noto Project Authors, both under the SIL Open Font License 1.1.',
  },

  share: {
    title: 'Saaf Hawa',
    inPlace: (place: string, aqi: string, label: string) =>
      `Air quality in ${place}: AQI ${aqi} (${label}).`,
    noReading: (place: string) => `Air quality in ${place}: no current reading.`,
    pm25: (value: number, multiple: string | null) =>
      `PM2.5: ${value} µg/m³${multiple ? `, ${multiple}x the WHO 24-hour guideline` : ''}.`,
    mainPollutant: (label: string) => `Main pollutant: ${label}.`,
    smog: (label: string) => `Smog risk today: ${label}.`,
    updated: (time: string) => `Updated ${time} PKT. Model forecast (CAMS) via Open-Meteo.`,
    link: (url: string) => `Saaf Hawa: ${url}`,
    gpsPlace: (name: string, near: string) => `${name} (${near.toLowerCase()})`,
  },

  alerts: {
    title: (place: string) => `Air alert for ${place}`,
    body: (aqi: string, threshold: number) =>
      `Tomorrow's forecast reaches AQI ${aqi}, above your limit of ${threshold}. Plan to limit time outdoors.`,
    placeNear: (city: string) => `your location near ${city}`,
  },
}

export type Strings = typeof en
