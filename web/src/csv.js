export function parseCsv(text) {
  const lines = text
    .trim()
    .split("\n")
    .map(function (line) {
      return line.trim();
    })
    .filter(function (line) {
      return line !== "";
    });

  if (lines.length < 2) {
    throw new Error("У файлі має бути заголовок і хоча б один рядок даних");
  }

  const separator = lines[0].includes(";") ? ";" : ",";
  const header = lines[0].split(separator).map(function (name) {
    return name.trim();
  });
  if (header.length < 2) {
    throw new Error("Потрібно щонайменше дві колонки");
  }

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(separator);
    if (parts.length !== header.length) {
      throw new Error("Рядок " + (i + 1) + ": очікується " + header.length + " значень, знайдено " + parts.length);
    }
    const row = parts.map(function (part, j) {
      const value = Number(part.trim());
      if (!Number.isFinite(value)) {
        throw new Error("Рядок " + (i + 1) + ", колонка «" + header[j] + "»: значення не є числом");
      }
      return value;
    });
    rows.push(row);
  }

  return { header: header, rows: rows };
}
