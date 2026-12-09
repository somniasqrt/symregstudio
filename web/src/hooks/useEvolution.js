import { useRef, useState } from "react";
import { createRun, deleteRun, stepRun } from "../studioApi.js";

const STEPS_PER_REQUEST = 10;

export default function useEvolution() {
  const [status, setStatus] = useState("idle");
  const [generation, setGeneration] = useState(0);
  const [history, setHistory] = useState([]);
  const [front, setFront] = useState([]);
  const [knee, setKnee] = useState(0);
  const [error, setError] = useState(null);
  const [seed, setSeed] = useState(null);

  const runIdRef = useRef(null);
  const busyRef = useRef(false);
  const stopRef = useRef(false);

  async function start(dataset, params) {
    await reset();
    try {
      const created = await createRun(dataset, params);
      runIdRef.current = created.id;
      setSeed(created.seed);
      setStatus("ready");
      return true;
    } catch (e) {
      setError(e.message);
      setStatus("error");
      return false;
    }
  }

  async function step(n) {
    const id = runIdRef.current;
    const result = await stepRun(id, n);
    if (runIdRef.current !== id) {
      return null;
    }
    setGeneration(result.generation);
    setHistory((old) => old.concat(result.history));
    setFront(result.front);
    setKnee(result.knee);
    return result;
  }

  async function stepOnce(n) {
    if (runIdRef.current === null || busyRef.current) {
      return;
    }
    busyRef.current = true;
    try {
      const result = await step(n);
      if (result) {
        setStatus(result.done ? "done" : "ready");
      }
    } catch (e) {
      setError(e.message);
      setStatus("error");
    }
    busyRef.current = false;
  }

  async function run() {
    if (runIdRef.current === null || busyRef.current) {
      return;
    }
    busyRef.current = true;
    stopRef.current = false;
    setStatus("running");
    try {
      while (!stopRef.current) {
        const result = await step(STEPS_PER_REQUEST);
        if (result === null) {
          break;
        }
        if (result.done) {
          setStatus("done");
          break;
        }
      }
      if (stopRef.current && runIdRef.current !== null) {
        setStatus("ready");
      }
    } catch (e) {
      setError(e.message);
      setStatus("error");
    }
    busyRef.current = false;
  }

  function stop() {
    stopRef.current = true;
  }

  async function reset() {
    stopRef.current = true;
    busyRef.current = false;
    if (runIdRef.current !== null) {
      const id = runIdRef.current;
      runIdRef.current = null;
      await deleteRun(id).catch(() => null);
    }
    setStatus("idle");
    setGeneration(0);
    setHistory([]);
    setFront([]);
    setKnee(0);
    setError(null);
    setSeed(null);
  }

  async function restore(snapshot) {
    await reset();
    setGeneration(snapshot.generation);
    setHistory(snapshot.history);
    setFront(snapshot.front);
    setKnee(snapshot.knee);
    setSeed(snapshot.seed);
    setStatus("saved");
  }

  return { status, generation, history, front, knee, error, seed, start, restore, stepOnce, run, stop, reset };
}
