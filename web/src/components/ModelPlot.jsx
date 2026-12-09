import { modelColors, niceTicks } from "../chart.js";

const WIDTH = 640;
const HEIGHT = 380;
const PAD = { left: 52, right: 16, top: 16, bottom: 44 };

function ModelPlot({ dataset, models, knee, selected }) {
  const colors = modelColors(models, knee);
  const last = dataset.header.length - 1;
  const xs = dataset.rows.map(function (row) {
    return row[0];
  });
  const ys = dataset.rows.map(function (row) {
    return row[last];
  });

  const order = xs
    .map(function (_, i) {
      return i;
    })
    .sort(function (a, b) {
      return xs[a] - xs[b];
    });

  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yLow = Math.min(...ys);
  const yHigh = Math.max(...ys);
  const yPad = (yHigh - yLow) * 0.1 || 1;
  const yMin = yLow - yPad;
  const yMax = yHigh + yPad;

  function sx(x) {
    return PAD.left + ((x - xMin) / (xMax - xMin || 1)) * (WIDTH - PAD.left - PAD.right);
  }
  function sy(y) {
    const clamped = Math.min(Math.max(y, yMin), yMax);
    return HEIGHT - PAD.bottom - ((clamped - yMin) / (yMax - yMin)) * (HEIGHT - PAD.top - PAD.bottom);
  }

  function linePoints(predictions) {
    return order
      .filter(function (i) {
        return predictions[i] !== null && Number.isFinite(predictions[i]);
      })
      .map(function (i) {
        return sx(xs[i]).toFixed(1) + "," + sy(predictions[i]).toFixed(1);
      })
      .join(" ");
  }

  const drawOrder = models
    .map(function (_, i) {
      return i;
    })
    .filter(function (i) {
      return i !== selected;
    });
  if (selected < models.length) {
    drawOrder.push(selected);
  }

  return (
    <svg className="model-plot" viewBox={"0 0 " + WIDTH + " " + HEIGHT} role="img"
      aria-label={"Дані та " + models.length + " знайдених моделей"}>
      {niceTicks(xMin, xMax, 8).map(function (t) {
        return (
          <g key={"x" + t}>
            <line className="grid" x1={sx(t)} x2={sx(t)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
            <text className="tick" x={sx(t)} y={HEIGHT - PAD.bottom + 18} textAnchor="middle">{t}</text>
          </g>
        );
      })}
      {niceTicks(yMin, yMax, 6).map(function (t) {
        return (
          <g key={"y" + t}>
            <line className="grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={sy(t)} y2={sy(t)} />
            <text className="tick" x={PAD.left - 8} y={sy(t) + 4} textAnchor="end">{t}</text>
          </g>
        );
      })}
      <line className="axis" x1={PAD.left} x2={WIDTH - PAD.right} y1={HEIGHT - PAD.bottom} y2={HEIGHT - PAD.bottom} />
      <line className="axis" x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
      <text className="axis-label" x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end">{dataset.header[0]}</text>
      <text className="axis-label" x={PAD.left} y={PAD.top - 4}>{dataset.header[last]}</text>

      {drawOrder.map(function (i) {
        return (
          <polyline
            key={"m" + i}
            className={i === selected ? "model-line is-selected" : "model-line"}
            points={linePoints(models[i].predictions)}
            stroke={colors[i]}
          />
        );
      })}

      {order.map(function (i) {
        return <circle key={"p" + i} className="data-point" cx={sx(xs[i])} cy={sy(ys[i])} r={3} />;
      })}
    </svg>
  );
}

export default ModelPlot;
