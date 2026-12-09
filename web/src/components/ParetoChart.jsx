import { modelColors, niceTicks } from "../chart.js";

const WIDTH = 640;
const HEIGHT = 380;
const PAD = { left: 56, right: 16, top: 16, bottom: 44 };

function ParetoChart({ models, knee, selected }) {
  const points = models.filter(function (m) {
    return m.fitness !== null && Number.isFinite(m.fitness);
  });
  if (points.length === 0) {
    return <p className="meta empty-hint">Фронт з'явиться після першого кроку.</p>;
  }

  const logs = points.map(function (m) {
    return Math.log10(Math.max(m.fitness, 1e-15));
  });
  const cMin = 0;
  const cMax = Math.max(...points.map(function (m) { return m.complexity; })) + 1;
  const yMin = Math.floor(Math.min(...logs));
  const yMax = Math.max(Math.ceil(Math.max(...logs)), yMin + 1);

  function sx(c) {
    return PAD.left + ((c - cMin) / (cMax - cMin)) * (WIDTH - PAD.left - PAD.right);
  }
  function sy(v) {
    return HEIGHT - PAD.bottom - ((v - yMin) / (yMax - yMin)) * (HEIGHT - PAD.top - PAD.bottom);
  }

  let steps = "";
  points.forEach(function (m, i) {
    const x = sx(m.complexity);
    const y = sy(logs[i]);
    steps += i === 0 ? "M" + x + "," + y : " H" + x + " V" + y;
  });

  const yTicks = [];
  const yStep = Math.max(1, Math.ceil((yMax - yMin) / 6));
  for (let t = yMin; t <= yMax; t += yStep) {
    yTicks.push(t);
  }

  return (
    <div>
      <svg className="model-plot" viewBox={"0 0 " + WIDTH + " " + HEIGHT} role="img"
        aria-label="Парето-фронт: похибка проти складності, логарифмічна шкала">
        {niceTicks(cMin, cMax, 8).map(function (t) {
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
        <text className="axis-label" x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end">складність (вузлів)</text>
        <text className="axis-label" x={PAD.left} y={PAD.top - 4}>похибка</text>

        <path className="pareto-steps" d={steps} />
        {points.map(function (m, i) {
          return (
            <circle
              key={i}
              cx={sx(m.complexity)}
              cy={sy(logs[i])}
              r={i === selected ? 7 : 5}
              fill={modelColors(models, knee)[i]}
              className={i === knee ? "pareto-point is-knee" : "pareto-point"}
            />
          );
        })}
      </svg>
      <p className="meta legend">Кожна точка — найточніша модель своєї складності. Обведена — найкращий компроміс.</p>
    </div>
  );
}

export default ParetoChart;
