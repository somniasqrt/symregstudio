export function modelColor(index, count) {
  const hue = Math.round((360 * index) / Math.max(count, 1));
  return "hsl(" + hue + " 70% 60%)";
}

export function niceTicks(min, max, count) {
  if (min === max) {
    return [min];
  }
  const rawStep = (max - min) / count;
  const power = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const fraction = rawStep / power;
  let step = 10 * power;
  if (fraction <= 1) step = power;
  else if (fraction <= 2) step = 2 * power;
  else if (fraction <= 5) step = 5 * power;

  const ticks = [];
  for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-9; t += step) {
    ticks.push(Number(t.toFixed(10)));
  }
  return ticks;
}

export function formatNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "∞";
  }
  if (value === 0) {
    return "0";
  }
  const abs = Math.abs(value);
  if (abs >= 1e4 || abs < 1e-3) {
    return value.toExponential(2);
  }
  return String(Number(value.toPrecision(3)));
}

function compromiseScore(models, i) {
  if (i === 0) {
    return 0;
  }
  const prev = models[i - 1];
  const cur = models[i];
  const gain = Math.log(Math.max(prev.fitness, 1e-300)) - Math.log(Math.max(cur.fitness, 1e-300));
  return gain / (cur.complexity - prev.complexity);
}

export function compromiseOrder(models, knee) {
  return models
    .map(function (_, i) {
      return i;
    })
    .sort(function (a, b) {
      if (a === knee) return -1;
      if (b === knee) return 1;
      return compromiseScore(models, b) - compromiseScore(models, a);
    });
}

export function modelColors(models, knee) {
  const colors = [];
  compromiseOrder(models, knee).forEach(function (modelIndex, rank) {
    colors[modelIndex] = modelColor(rank, models.length);
  });
  return colors;
}
