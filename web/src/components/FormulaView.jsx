import Formula from "./Formula.jsx";
import { formatNumber } from "../chart.js";

function FormulaView({ model, outputName }) {
  if (!model) {
    return <p className="meta empty-hint">Оберіть модель зліва.</p>;
  }
  return (
    <div className="formula-view">
      <Formula latex={outputName + " = " + model.latex} display />
      <p className="meta">
        похибка {formatNumber(model.fitness)} · складність {model.complexity}
      </p>
      <code className="formula-plain">{model.formula}</code>
    </div>
  );
}

export default FormulaView;
