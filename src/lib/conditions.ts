import { cacheLife } from "next/cache";
import { marineUrl, weatherUrl, type RawForecast } from "./forecast";

/**
 * Prévisions brutes d'un point, mises en cache une heure par coordonnées.
 * Lève une erreur si Open-Meteo ne répond pas : une erreur n'est pas mise en cache.
 */
export async function getRawForecast(lat: number, lon: number): Promise<RawForecast> {
  "use cache";
  cacheLife("hours");

  const [marine, weather] = await Promise.all([
    fetch(marineUrl(lat, lon), { signal: AbortSignal.timeout(8000) }),
    fetch(weatherUrl(lat, lon), { signal: AbortSignal.timeout(8000) }),
  ]);
  if (!marine.ok || !weather.ok) {
    throw new Error(`Open-Meteo indisponible (${marine.status}/${weather.status})`);
  }
  const [m, w] = await Promise.all([marine.json(), weather.json()]);
  return { marine: m.hourly, weather: w.hourly };
}

export async function tryRawForecast(lat: number, lon: number): Promise<RawForecast | null> {
  try {
    return await getRawForecast(lat, lon);
  } catch (error) {
    console.error("[conditions]", error);
    return null;
  }
}
