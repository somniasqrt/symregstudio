const STATUS_TEXT = {
  idle: "не запущено",
  ready: "пауза",
  running: "шукаємо формулу...",
  done: "завершено",
  error: "помилка",
  saved: "збережений запуск",
};

function RunControls({ status, generation, maxGenerations, seed, noData, canSave, saveMessage, onStep, onRun, onStop, onReset, onSave }) {
  const running = status === "running";

  return (
    <div className="run-controls">
      {running ? (
        <button className="btn btn-small btn-primary run-main" type="button" onClick={onStop}>
          Стоп
        </button>
      ) : (
        <button className="btn btn-small btn-primary run-main" type="button" disabled={noData} onClick={onRun}>
          Запустити
        </button>
      )}
      <button className="btn btn-small" type="button" disabled={running || noData} onClick={function () { onStep(1); }}>
        Крок
      </button>
      <button className="btn btn-small" type="button" disabled={running || noData} onClick={function () { onStep(10); }}>
        ×10
      </button>
      <button className="btn btn-small" type="button" disabled={running} onClick={onReset}>
        Скинути
      </button>
      <button className="btn btn-small" type="button" disabled={running || !canSave} onClick={onSave}>
        Зберегти запуск
      </button>
      {saveMessage && <span className="meta">{saveMessage}</span>}
      <span className="meta run-status">
        {STATUS_TEXT[status]} · покоління {generation} / {maxGenerations.trim() === "" ? "∞" : maxGenerations}
        {seed !== null && " · сід " + seed}
      </span>
    </div>
  );
}

export default RunControls;
