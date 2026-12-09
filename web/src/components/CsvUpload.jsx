import { useState } from "react";
import { parseCsv } from "../csv.js";
import ErrorMessage from "./ErrorMessage.jsx";

function CsvUpload({ disabled, onLoad }) {
  const [error, setError] = useState("");

  function handleFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = parseCsv(reader.result);
        setError("");
        onLoad({ name: file.name, header: data.header, rows: data.rows });
      } catch (e) {
        setError(e.message);
      }
    };
    reader.onerror = function () {
      setError("Не вдалося прочитати файл");
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  return (
    <div>
      <label className="btn btn-small" htmlFor="dataset-file">
        Обрати CSV
      </label>
      <input className="visually-hidden" type="file" id="dataset-file" accept=".csv,text/csv"
        disabled={disabled} onChange={handleFile} />
      <p className="meta">Остання колонка — y, решта — змінні.</p>
      {error && <ErrorMessage text={error} />}
    </div>
  );
}

export default CsvUpload;
