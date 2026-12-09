import { niceTicks } from "../chart.js";

const WIDTH = 640;
const HEIGHT = 380;
const PAD = { left: 56, right: 16, top: 16, bottom: 44 };

function toLog(value) {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }
  return Math.log10(Math.max(value, 1e-12));
}

function ProgressChart({ history }) {
  if (history.length < 2) {
    return <p className="meta empty-hint">Прогрес з'явиться після кількох поколінь.</p>;
  }

  const best = history.map(function (p) {
    return toLog(p.best);
  });
  const mean = history.map(function (p) {
    return toLog(p.mean);
  });
  const frontMean = history.map(function (p) {
    return toLog(p.front_mean === undefined ? null : p.front_mean);
  });
  const all = best.concat(mean, frontMean).filter(function (v) {
    return v !== null;
  });

  const gMin = history[0].generation;
  const gMax = history[history.length - 1].generation;
  const yMin = Math.floor(Math.min(...all));
  const yMax = Math.ceil(Math.max(...all)) || yMin + 1;

  function sx(g) {
    return PAD.left + ((g - gMin) / (gMax - gMin || 1)) * (WIDTH - PAD.left - PAD.right);
  }
  function sy(v) {
    return HEIGHT - PAD.bottom - ((v - yMin) / (yMax - yMin || 1)) * (HEIGHT - PAD.top - PAD.bottom);
  }

  function points(values) {
    return history
      .map(function (p, i) {
        return values[i] === null ? null : sx(p.generation).toFixed(1) + "," + sy(values[i]).toFixed(1);
      })
      .filter(Boolean)
      .join(" ");
  }

  const yTicks = [];
  const yStep = Math.max(1, Math.ceil((yMax - yMin) / 6));
  for (let t = yMin; t <= yMax; t += yStep) {
    yTicks.push(t);
  }

  return (
    <div>
      <svg className="model-plot" viewBox={"0 0 " + WIDTH + " " + HEIGHT} role="img"
        aria-label="Найкраща і середня похибка за поколіннями, логарифмічна шкала">
        {niceTicks(gMin, gMax, 8).map(function (t) {
          return (
            <g key={"x" + t}>
              <line className="grid" x1={sx(t)} x2={sx(t)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
              <text className="tick" x={sx(t)} y={HEIGHT - PAD.bottom + 18} textAnchor="middle">{t}</text>
            </g>
          );
        })}
        {yTicks.map(function (t) {
          return (
            <g key={"y" + t}>
              <line className="grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={sy(t)} y2={sy(t)} />
              <text className="tick" x={PAD.left - 8} y={sy(t) + 4} textAnchor="end">{"1e" + t}</text>
            </g>
          );
        })}
        <line className="axis" x1={PAD.left} x2={WIDTH - PAD.right} y1={HEIGHT - PAD.bottom} y2={HEIGHT - PAD.bottom} />
        <line className="axis" x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
        <text className="axis-label" x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end">покоління</text>
        <text className="axis-label" x={PAD.left} y={PAD.top - 4}>похибка</text>
        <polyline className="progress-line is-mean" points={points(mean)} />
        <polyline className="progress-line is-front" points={points(frontMean)} />
        <polyline className="progress-line is-best" points={points(best)} />
      </svg>
      <p className="meta legend">
        <span className="legend-swatch is-best" /> найкраща
        <span className="legend-swatch is-front" /> середня по Парето-фронту
        <span className="legend-swatch is-mean" /> середня по популяції
      </p>
    </div>
  );
}

export default ProgressChart;
