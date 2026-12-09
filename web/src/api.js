const TIMEOUT_MS = 10000;

async function fetchJson(url) {
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new Error("Сервер не відповів за " + TIMEOUT_MS / 1000 + " секунд");
    }
    throw new Error("Немає зв'язку з сервером погоди");
  }

  if (!response.ok) {
    throw new Error("Сервер повернув помилку " + response.status);
  }
  return await response.json();
}

export async function findCity(name) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?count=1&language=uk&name=" +
    encodeURIComponent(name);
  const data = await fetchJson(url);

  if (!data.results || data.results.length === 0) {
    throw new Error("Місто «" + name + "» не знайдено");
  }
  const city = data.results[0];
  return {
    name: city.name + ", " + city.country,
    latitude: city.latitude,
    longitude: city.longitude,
  };
}

export async function getForecast(latitude, longitude, days) {
  const url =
    "https://api.open-meteo.com/v1/forecast?hourly=temperature_2m&timezone=auto" +
    "&latitude=" + latitude +
    "&longitude=" + longitude +
    "&forecast_days=" + days;
  const data = await fetchJson(url);

  const times = data.hourly.time;
  const temps = data.hourly.temperature_2m;
  const rows = [];
  for (let i = 0; i < times.length; i++) {
    rows.push({ hour: i, time: times[i], temperature: temps[i] });
  }
  return rows;
}
