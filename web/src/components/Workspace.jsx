import { useState } from "react";
import { saveRun } from "../studioApi.js";
import useEvolution from "../hooks/useEvolution.js";
import ModelList from "./ModelList.jsx";
import ResultsPanel from "./ResultsPanel.jsx";
import RunControls from "./RunControls.jsx";
import ParamsForm, { UNARY_IDS } from "./ParamsForm.jsx";
import DatasetPanel from "./DatasetPanel.jsx";
import ErrorMessage from "./ErrorMessage.jsx";

const DEFAULT_PARAMS = {
  target: "0.01",
  generations: "",
  population: "500",
  tournament: "5",
  seed: "",
  metric: "mse",
  ops: ["add", "sub", "mul", "div", "pow", "neg", "abs", "sin", "cos", "tan", "cot", "exp", "ln"],
};

function toServerParams(params) {
  return {
    population: Number(params.population),
    tournament: Number(params.tournament),
    generations: params.generations.trim() === "" ? null : Number(params.generations),
    target: Number(params.target),
    metric: params.metric,
    unary: params.ops.filter(function (op) {
      return UNARY_IDS.includes(op);
    }),
    binary: params.ops.filter(function (op) {
      return !UNARY_IDS.includes(op);
    }),
    seed: params.seed.trim() === "" ? null : Number(params.seed),
  };
}

function Workspace() {
  const [dataset, setDataset] = useState(null);
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [selected, setSelected] = useState(null);
  const [saveMessage, setSaveMessage] = useState("");
  const evo = useEvolution();

  const running = evo.status === "running";
  const shown = selected !== null && selected < evo.front.length ? selected : evo.knee;

  function changeDataset(next) {
    setDataset(next);
    setSelected(null);
    evo.reset();
  }

  function changeParams(next) {
    setParams(next);
    evo.reset();
  }

  async function ensureRun() {
    if (dataset === null) {
      return false;
    }
    setSaveMessage("");
    if (evo.status === "ready") {
      return true;
    }
    setSelected(null);
    return await evo.start(dataset, toServerParams(params));
  }

  async function handleStep(n) {
    if (await ensureRun()) {
      await evo.stepOnce(n);
    }
  }

  async function handleRun() {
    if (await ensureRun()) {
      await evo.run();
    }
  }

  function handleReset() {
    setSelected(null);
    evo.reset();
  }

  async function handleSave() {
    const best = evo.front[evo.knee];
    const outputName = dataset.header[dataset.header.length - 1];
    const step = Math.max(1, Math.ceil(evo.history.length / 1000));
    const snapshot = {
      dataset: dataset,
      params: params,
      front: evo.front,
      knee: evo.knee,
      generation: evo.generation,
      seed: evo.seed,
      history: evo.history.filter(function (_, i) {
        return i % step === 0 || i === evo.history.length - 1;
      }),
    };
    try {
      await saveRun({
        dataset: dataset.name,
        latex: outputName + " = " + best.latex,
        fitness: best.fitness,
        complexity: best.complexity,
        generations: evo.generation,
        models: evo.front.length,
        snapshot: snapshot,
      });
      setSaveMessage("Збережено");
    } catch (e) {
      setSaveMessage(e.message);
    }
  }

  async function handleOpen(snapshot) {
    setDataset(snapshot.dataset);
    setParams(snapshot.params);
    setSelected(null);
    setSaveMessage("");
    await evo.restore(snapshot);
  }

  const controls = (
    <RunControls
      status={evo.status}
      generation={evo.generation}
      maxGenerations={params.generations}
      seed={evo.seed}
      noData={dataset === null}
      onStep={handleStep}
      onRun={handleRun}
      onStop={evo.stop}
      onReset={handleReset}
      onSave={handleSave}
      canSave={evo.front.length > 0 && evo.status !== "saved"}
      saveMessage={saveMessage}
    />
  );

  return (
    <>
      <ModelList models={evo.front} knee={evo.knee} selected={shown} metric={params.metric} onSelect={setSelected} />

      <ResultsPanel
        dataset={dataset}
        models={evo.front}
        knee={evo.knee}
        selected={shown}
        history={evo.history}
        controls={controls}
        onOpenSaved={handleOpen}
      />

      <aside className="ws-params" aria-label="Параметри і датасет">
        <h2>Параметри</h2>
        <ParamsForm params={params} disabled={running} onChange={changeParams} />
        {evo.error && <ErrorMessage text={evo.error} />}
        <DatasetPanel dataset={dataset} disabled={running} onChange={changeDataset} />
      </aside>
    </>
  );
}

export default Workspace;
