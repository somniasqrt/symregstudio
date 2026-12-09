import { useState } from "react";
import ModelPlot from "./ModelPlot.jsx";
import FormulaView from "./FormulaView.jsx";
import HistoryPanel from "./HistoryPanel.jsx";
import ProgressChart from "./ProgressChart.jsx";
import ParetoChart from "./ParetoChart.jsx";

const TABS = [
  { id: "plot", label: "Графік" },
  { id: "formula", label: "Формула" },
  { id: "pareto", label: "Парето" },
  { id: "progress", label: "Прогрес" },
  { id: "history", label: "Історія" },
];

function ResultsPanel({ dataset, models, knee, selected, history, controls, onOpenSaved }) {
  const [tab, setTab] = useState("plot");
  const outputName = dataset ? dataset.header[dataset.header.length - 1] : "y";

  return (
    <section className="ws-main" aria-label="Результати">
      <div className="tabs" role="tablist">
        {TABS.map(function (t) {
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={function () {
                setTab(t.id);
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="ws-panel" role="tabpanel">
        {tab === "plot" &&
          (dataset ? (
            <ModelPlot dataset={dataset} models={models} knee={knee} selected={selected} />
          ) : (
            <p className="meta empty-hint">Завантажте датасет справа: CSV-файл або дані з API.</p>
          ))}
        {tab === "formula" && <FormulaView model={models[selected]} outputName={outputName} />}
        {tab === "pareto" && <ParetoChart models={models} knee={knee} selected={selected} />}
        {tab === "progress" && <ProgressChart history={history} />}
        {tab === "history" && (
          <HistoryPanel
            onOpen={function (snapshot) {
              onOpenSaved(snapshot);
              setTab("plot");
            }}
          />
        )}
      </div>

      {controls}
    </section>
  );
}

export default ResultsPanel;
