const xs = [];
for (let i = 0; i <= 24; i++) {
  xs.push(-3 + i * 0.25);
}

export const sampleDataset = {
  name: "sample.csv",
  header: ["x", "y"],
  rows: xs.map(function (x) {
    return [x, Number((x * x + 1).toFixed(4))];
  }),
};
