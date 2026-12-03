/**
 * Données brutes Open-Meteo et leur synthèse pour un instant donné.
 * Fichier pur (sans Next.js) pour être testable et réutilisable par le seed.
 */

export const TIMEZONE = "Europe/Paris";

type Series = (number | null)[];

export interface RawForecast {
  marine: {
    time: string[];
    wave_height: Series;
    wave_period: Series;
    wave_direction: Series;
    sea_surface_temperature: Series;
    sea_level_height_msl: Series;
  };
  weather: {
    time: string[];
    precipitation: Series;
    wind_speed_10m: Series;
    wind_direction_10m: Series;
    uv_index: Series;
    temperature_2m: Series;
  };
}

export interface HourPoint {
  time: string; // "2026-12-03T14:00", heure de Paris
  value: number | null;
}

export interface Conditions {
  hour: string;
  waveHeight: number | null;
  wavePeriod: number | null;
  waveDirection: number | null;
  seaTemperature: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  airTemperature: number | null;
  uv: number | null;
  uvMax: number | null;
  rain72h: number | null;
  swell: HourPoint[]; // 24 prochaines heures
  tide: HourPoint[]; // hauteur d'eau, 24 prochaines heures
  nextTide: { kind: "haute" | "basse"; time: string } | null;
}

export function marineUrl(lat: number, lon: number) {
  const params = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    hourly: "wave_height,wave_period,wave_direction,sea_surface_temperature,sea_level_height_msl",
    timezone: TIMEZONE,
    past_days: "3",
    forecast_days: "2",
  });
  return `https://marine-api.open-meteo.com/v1/marine?${params}`;
}

export function weatherUrl(lat: number, lon: number) {
  const params = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    hourly: "precipitation,wind_speed_10m,wind_direction_10m,uv_index,temperature_2m",
    timezone: TIMEZONE,
    past_days: "3",
    forecast_days: "2",
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

/** "2026-12-03T14:00" : l'heure locale de Paris correspondant à `date`. */
export function localHourKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:00`;
}

const at = (series: Series, index: number) => (index >= 0 && index < series.length ? series[index] : null);

function nearestIndex(times: string[], key: string) {
  const exact = times.indexOf(key);
  if (exact !== -1) return exact;
  // Heure hors de la fenêtre : on prend la plus proche.
  const target = Date.parse(key);
  let best = -1;
  let bestGap = Infinity;
  times.forEach((t, i) => {
    const gap = Math.abs(Date.parse(t) - target);
    if (gap < bestGap) {
      best = i;
      bestGap = gap;
    }
  });
  return best;
}

const round = (value: number | null, digits = 1) =>
  value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits;

export function summarize(raw: RawForecast, now: Date): Conditions {
  const key = localHourKey(now);
  const m = nearestIndex(raw.marine.time, key);
  const w = nearestIndex(raw.weather.time, key);

  const rainWindow = raw.weather.precipitation.slice(Math.max(0, w - 71), w + 1);
  const rainKnown = rainWindow.filter((v): v is number => v !== null);
  const rain72h = rainKnown.length > 0 ? round(rainKnown.reduce((a, b) => a + b, 0)) : null;

  const today = key.slice(0, 10);
  const uvToday = raw.weather.time
    .map((t, i) => (t.startsWith(today) ? raw.weather.uv_index[i] : null))
    .filter((v): v is number => v !== null);

  const next24 = (series: Series): HourPoint[] =>
    raw.marine.time.slice(m, m + 24).map((time, i) => ({ time, value: round(at(series, m + i), 2) }));

  const tide = next24(raw.marine.sea_level_height_msl);

  return {
    hour: key,
    waveHeight: round(at(raw.marine.wave_height, m)),
    wavePeriod: round(at(raw.marine.wave_period, m), 0),
    waveDirection: at(raw.marine.wave_direction, m),
    seaTemperature: round(at(raw.marine.sea_surface_temperature, m)),
    windSpeed: round(at(raw.weather.wind_speed_10m, w), 0),
    windDirection: at(raw.weather.wind_direction_10m, w),
    airTemperature: round(at(raw.weather.temperature_2m, w), 0),
    uv: round(at(raw.weather.uv_index, w)),
    uvMax: uvToday.length > 0 ? round(Math.max(...uvToday)) : null,
    rain72h,
    swell: next24(raw.marine.wave_height),
    tide,
    nextTide: nextTideTurn(tide),
  };
}

/** Prochain extremum local de la hauteur d'eau (marée indicative, pas pour la navigation). */
export function nextTideTurn(tide: HourPoint[]): Conditions["nextTide"] {
  for (let i = 1; i < tide.length - 1; i++) {
    const [a, b, c] = [tide[i - 1].value, tide[i].value, tide[i + 1].value];
    if (a === null || b === null || c === null) continue;
    if (b >= a && b > c) return { kind: "haute", time: tide[i].time };
    if (b <= a && b < c) return { kind: "basse", time: tide[i].time };
  }
  return null;
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
export function compass(degrees: number | null) {
  if (degrees === null) return "";
  return COMPASS[Math.round(degrees / 45) % 8];
}
