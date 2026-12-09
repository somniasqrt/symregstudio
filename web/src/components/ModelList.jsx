import Formula from "./Formula.jsx";
import { compromiseOrder, formatNumber, modelColors } from "../chart.js";

function ModelList({ models, knee, selected, metric, onSelect }) {
  const order = compromiseOrder(models, knee);
  const colors = modelColors(models, knee);

  return (
    <aside className="ws-sidebar" aria-labelledby="models-title">
      <h2 id="models-title">Моделі</h2>
      <p className="meta">
        Парето-фронт ранжований по найкращому серед категорій точність-складність. Метрика похибк - {metric.toUpperCase()}.
      </p>

      <ul className="model-list">
        {order.map(function (i) {
          const model = models[i];
          return (
            <li key={i}>
              <button
                type="button"
                className="model-item"
                aria-pressed={i === selected}
                title={model.formula}
                onClick={function () {
                  onSelect(i);
                }}
              >
                <span className="model-dot" style={{ background: colors[i] }} />
                <span className="model-text">
                  <span className="model-formula">
                    <Formula latex={model.latex} />
                  </span>
                  <span className="meta">
                    похибка {formatNumber(model.fitness)} · складність {model.complexity}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export default ModelList;
