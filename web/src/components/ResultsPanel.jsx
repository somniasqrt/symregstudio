import { NavLink, Navigate, Route, Routes } from "react-router";
import ModelPlot from "./ModelPlot.jsx";
import FormulaView from "./FormulaView.jsx";
import HistoryPanel from "./HistoryPanel.jsx";
import SavedRunRoute from "./SavedRunRoute.jsx";
import ProgressChart from "./ProgressChart.jsx";
import ParetoChart from "./ParetoChart.jsx";

const TABS = [
  { path: "/plot", label: "Графік" },
  { path: "/formula", label: "Формула" },
  { path: "/pareto", label: "Парето" },
  { path: "/progress", label: "Прогрес" },
  { path: "/history", label: "Історія" },
];

function ResultsPanel({ dataset, models, knee, selected, history, controls, onOpenSaved }) {
  const outputName = dataset ? dataset.header[dataset.header.length - 1] : "y";

  return (
    <section className="ws-main" aria-label="Результати">
      <nav className="tabs" aria-label="Вкладки результатів">
        {TABS.map(function (t) {
          return (
            <NavLink key={t.path} to={t.path}>
              {t.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="ws-panel">
        <Routes>
          <Route
            path="/plot"
            element={
              dataset ? (
                <ModelPlot dataset={dataset} models={models} knee={knee} selected={selected} />
              ) : (
                <p className="meta empty-hint">Завантажте датасет справа: CSV-файл або дані з API.</p>
              )
            }
          />
          <Route path="/formula" element={<FormulaView model={models[selected]} outputName={outputName} />} />
          <Route path="/pareto" element={<ParetoChart models={models} knee={knee} selected={selected} />} />
          <Route path="/progress" element={<ProgressChart history={history} />} />
          <Route path="/history" element={<HistoryPanel />} />
          <Route path="/history/:id" element={<SavedRunRoute onOpen={onOpenSaved} />} />
          <Route path="*" element={<Navigate to="/plot" replace />} />
        </Routes>
      </div>

      {controls}
    </section>
  );
}

export default ResultsPanel;
