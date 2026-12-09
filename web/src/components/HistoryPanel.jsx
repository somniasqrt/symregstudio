import { useEffect, useState } from "react";
import { Link } from "react-router";
import Formula from "./Formula.jsx";
import Loader from "./Loader.jsx";
import { formatNumber } from "../chart.js";
import { getHistory } from "../studioApi.js";

function HistoryPanel() {
  const [status, setStatus] = useState("loading");
  const [runs, setRuns] = useState([]);
  const [error, setError] = useState("");

  useEffect(function () {
    getHistory()
      .then(function (data) {
        setRuns(data);
        setStatus("ready");
      })
      .catch(function (e) {
        setError(e.message);
        setStatus("error");
      });
  }, []);

  if (status === "loading") {
    return <Loader text="Завантаження історії..." />;
  }
  if (status === "error") {
    return <p className="meta empty-hint">{error}</p>;
  }
  if (runs.length === 0) {
    return <p className="meta empty-hint">Історія порожня. Після пошуку натисніть «Зберегти запуск».</p>;
  }

  return (
    <ul className="history-list">
      {runs.map(function (run) {
        return (
          <li className="history-item" key={run.id}>
            <div className="history-head">
              <Formula latex={run.latex} />
              <Link className="btn btn-small" to={"/history/" + run.id}>
                Відкрити
              </Link>
            </div>
            <p className="meta">
              {run.dataset} · найкраща модель: похибка {formatNumber(run.fitness)} · складність {run.complexity} · моделей на
              фронті {run.models} · поколінь {run.generations} · {new Date(run.created_at * 1000).toLocaleString("uk-UA")}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default HistoryPanel;
