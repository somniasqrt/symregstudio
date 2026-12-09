import { useState } from "react";

function CitySearch({ disabled, onSearch, onMyLocation }) {
  const [city, setCity] = useState("");
  const [days, setDays] = useState(3);

  function handleSubmit(event) {
    event.preventDefault();
    if (city.trim() === "") return;
    onSearch(city.trim(), days);
  }

  return (
    <form className="city-search" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="city">Місто</label>
        <input
          id="city"
          type="text"
          placeholder="Наприклад, Львів або Paris"
          value={city}
          disabled={disabled}
          onChange={function (e) {
            setCity(e.target.value);
          }}
        />
      </div>

      <div className="field">
        <label htmlFor="days">Днів</label>
        <select
          id="days"
          value={days}
          disabled={disabled}
          onChange={function (e) {
            setDays(Number(e.target.value));
          }}
        >
          <option value={1}>1</option>
          <option value={3}>3</option>
          <option value={7}>7</option>
        </select>
      </div>

      <button className="btn btn-primary btn-small" type="submit" disabled={disabled}>
        Завантажити
      </button>
      <button
        className="btn btn-small"
        type="button"
        disabled={disabled}
        onClick={function () {
          onMyLocation(days);
        }}
      >
        Моє місце
      </button>
    </form>
  );
}

export default CitySearch;
