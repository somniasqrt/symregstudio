const UNARY = [
  { id: "neg", label: "−x" },
  { id: "abs", label: "|x|" },
  { id: "sin", label: "sin" },
  { id: "cos", label: "cos" },
  { id: "tan", label: "tan" },
  { id: "cot", label: "cot" },
  { id: "exp", label: "exp" },
  { id: "ln", label: "ln" },
];

const BINARY = [
  { id: "add", label: "+" },
  { id: "sub", label: "−" },
  { id: "mul", label: "×" },
  { id: "div", label: "/" },
  { id: "pow", label: "^" },
];

export const UNARY_IDS = UNARY.map(function (op) {
  return op.id;
});

function ParamsForm({ params, disabled, onChange }) {
  function setField(name, value) {
    onChange({ ...params, [name]: value });
  }

  function toggleOp(id) {
    const ops = params.ops.includes(id)
      ? params.ops.filter(function (op) {
          return op !== id;
        })
      : params.ops.concat(id);
    setField("ops", ops);
  }

  function opCheckbox(op) {
    return (
      <label key={op.id}>
        <input
          type="checkbox"
          checked={params.ops.includes(op.id)}
          disabled={disabled}
          onChange={function () {
            toggleOp(op.id);
          }}
        />
        {op.label}
      </label>
    );
  }

  return (
    <form
      className="params-form"
      onSubmit={function (e) {
        e.preventDefault();
      }}
    >
      <div className="param-row">
        <label htmlFor="p-target">Точність</label>
        <input id="p-target" type="number" step="any" min="0" value={params.target} disabled={disabled}
          onChange={function (e) { setField("target", e.target.value); }} />
      </div>
      <div className="param-row">
        <label htmlFor="p-generations">Поколінь</label>
        <input id="p-generations" type="number" min="1" placeholder="∞" value={params.generations} disabled={disabled}
          onChange={function (e) { setField("generations", e.target.value); }} />
      </div>
      <div className="param-row">
        <label htmlFor="p-population">Популяція</label>
        <input id="p-population" type="number" min="2" value={params.population} disabled={disabled}
          onChange={function (e) { setField("population", e.target.value); }} />
      </div>
      <div className="param-row">
        <label htmlFor="p-tournament">Турнір (k)</label>
        <input id="p-tournament" type="number" min="2" value={params.tournament} disabled={disabled}
          onChange={function (e) { setField("tournament", e.target.value); }} />
      </div>
      <div className="param-row">
        <label htmlFor="p-seed">Сід</label>
        <input id="p-seed" type="number" min="0" step="1" placeholder="випадковий" value={params.seed} disabled={disabled}
          onChange={function (e) { setField("seed", e.target.value); }} />
      </div>
      <div className="param-row">
        <label htmlFor="p-metric">Метрика</label>
        <select id="p-metric" value={params.metric} disabled={disabled}
          onChange={function (e) { setField("metric", e.target.value); }}>
          <option value="mse">MSE</option>
          <option value="mae">MAE</option>
          <option value="logabs">ln(1+|e|)</option>
          <option value="r2">1 − R²</option>
        </select>
      </div>
      <fieldset className="ops" disabled={disabled}>
        <legend>Оператори</legend>
        {BINARY.map(opCheckbox)}
        {UNARY.map(opCheckbox)}
      </fieldset>
    </form>
  );
}

export default ParamsForm;
