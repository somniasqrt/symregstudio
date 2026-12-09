import { useState } from "react";
import CsvUpload from "./CsvUpload.jsx";
import WeatherLoader from "./WeatherLoader.jsx";
import DataTable from "./DataTable.jsx";

function DatasetPanel({ dataset, disabled, onChange }) {
  const [source, setSource] = useState("file");
  const [api, setApi] = useState("open-meteo");

  return (
    <>
      <div className="dataset-head">
        <h2 id="dataset-title">Датасет</h2>
        {dataset && <span className="file-pill">{dataset.name}</span>}
      </div>

      <div className="segmented" role="group" aria-label="Джерело даних">
        <button type="button" aria-pressed={source === "file"} onClick={function () { setSource("file"); }}>
          Файл
        </button>
        <button type="button" aria-pressed={source === "api"} onClick={function () { setSource("api"); }}>
          API
        </button>
      </div>

      {source === "file" && <CsvUpload disabled={disabled} onLoad={onChange} />}

      {source === "api" && (
        <>
          <div className="param-row">
            <label htmlFor="api-source">Джерело</label>
            <select id="api-source" value={api} onChange={function (e) { setApi(e.target.value); }}>
              <option value="open-meteo">Open-Meteo</option>
            </select>
          </div>
          {api === "open-meteo" && <WeatherLoader disabled={disabled} onUseDataset={onChange} />}
        </>
      )}

      {dataset && <DataTable dataset={dataset} />}
    </>
  );
}

export default DatasetPanel;
