import { useState } from "react";
import { findCity, getForecast } from "../api.js";
import CitySearch from "./CitySearch.jsx";
import Loader from "./Loader.jsx";
import ErrorMessage from "./ErrorMessage.jsx";
import TemperatureChart from "./TemperatureChart.jsx";

function getMyPosition() {
  return new Promise(function (resolve, reject) {
    if (!navigator.geolocation) {
      reject(new Error("Браузер не підтримує геолокацію"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      function (position) {
        resolve({
          name: "Моє місце",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      function () {
        reject(new Error("Не вдалося отримати ваше місце розташування"));
      },
      { timeout: 10000 }
    );
  });
}

function WeatherLoader({ disabled, onUseDataset }) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [place, setPlace] = useState(null);
  const [rows, setRows] = useState([]);

  async function load(getPlace, days) {
    setStatus("loading");
    setError("");
    try {
      const found = await getPlace();
      const forecast = await getForecast(found.latitude, found.longitude, days);
      setPlace(found);
      setRows(forecast);
      setStatus("success");
    } catch (e) {
      setError(e.message);
      setStatus("error");
    }
  }

  function handleSearch(cityName, days) {
    load(function () {
      return findCity(cityName);
    }, days);
  }

  function handleMyLocation(days) {
    load(getMyPosition, days);
  }

  function handleUse() {
    onUseDataset({
      name: "temperature.csv",
      header: ["hour", "temperature"],
      rows: rows.map(function (row) {
        return [row.hour, row.temperature];
      }),
    });
  }

  const loading = status === "loading";

  return (
    <div className="weather-loader">
      <p className="meta">Погодинна температура як датасет для пошуку формули.</p>

      <CitySearch disabled={loading || disabled} onSearch={handleSearch} onMyLocation={handleMyLocation} />

      {loading && <Loader text="Завантажуємо прогноз..." />}
      {status === "error" && <ErrorMessage text={error} />}

      {status === "success" && (
        <>
          <p className="weather-place">{place.name}</p>
          <TemperatureChart rows={rows} />
          <p className="meta">Точок: {rows.length}</p>
          <button className="btn btn-small" type="button" disabled={disabled} onClick={handleUse}>
            Використати як датасет
          </button>
        </>
      )}
    </div>
  );
}

export default WeatherLoader;
