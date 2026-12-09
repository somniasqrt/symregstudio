const WIDTH = 640;
const HEIGHT = 200;
const PAD = 30;

function TemperatureChart({ rows }) {
  const temps = rows.map(function (row) {
    return row.temperature;
  });
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const range = max - min || 1;

  const points = rows
    .map(function (row, i) {
      const x = PAD + (i / (rows.length - 1)) * (WIDTH - 2 * PAD);
      const y = HEIGHT - PAD - ((row.temperature - min) / range) * (HEIGHT - 2 * PAD);
      return x.toFixed(1) + "," + y.toFixed(1);
    })
    .join(" ");

  return (
    <svg className="temp-chart" viewBox={"0 0 " + WIDTH + " " + HEIGHT} role="img"
      aria-label={"Температура від " + min + " до " + max + " °C"}>
      <line x1={PAD} y1={HEIGHT - PAD} x2={WIDTH - PAD} y2={HEIGHT - PAD} className="axis" />
      <line x1={PAD} y1={PAD} x2={PAD} y2={HEIGHT - PAD} className="axis" />
      <text x={4} y={PAD + 4} className="tick">{max}°</text>
      <text x={4} y={HEIGHT - PAD + 4} className="tick">{min}°</text>
      <polyline points={points} className="line" />
    </svg>
  );
}

export default TemperatureChart;
