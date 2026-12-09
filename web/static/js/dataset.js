const fileInput = document.getElementById("dataset-file");
const table = document.querySelector(".data-table");
const meta = document.querySelector(".ws-params .meta");
const fileName = document.querySelector(".file-pill");
const datasetError = document.getElementById("dataset-error");

let currentData = readTableFromPage();

function readTableFromPage() {
  const header = [];
  const headCells = table.querySelectorAll("thead th");
  for (let i = 1; i < headCells.length; i++) {
    header.push(headCells[i].textContent.trim());
  }

  const rows = [];
  const bodyRows = table.querySelectorAll("tbody tr");
  for (let r = 0; r < bodyRows.length; r++) {
    const cells = bodyRows[r].querySelectorAll("td");
    const row = [];
    for (let c = 1; c < cells.length; c++) {
      row.push(Number(cells[c].textContent));
    }
    rows.push(row);
  }

  return { name: fileName.textContent.trim(), header: header, rows: rows };
}

function parseCsv(text) {
  const allLines = text.trim().split("\n");
  const lines = [];
  for (let i = 0; i < allLines.length; i++) {
    const line = allLines[i].trim();
    if (line !== "") {
      lines.push(line);
    }
  }

  if (lines.length < 2) {
    throw new Error("У файлі має бути заголовок і хоча б один рядок даних");
  }

  let separator = ",";
  if (lines[0].includes(";")) {
    separator = ";";
  }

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
    const row = [];
    for (let j = 0; j < parts.length; j++) {
      const value = Number(parts[j].trim());
      if (!Number.isFinite(value)) {
        throw new Error("Рядок " + (i + 1) + ", колонка «" + header[j] + "»: значення не є числом");
      }
      row.push(value);
    }
    rows.push(row);
  }

  return { name: "", header: header, rows: rows };
}

function showTable(data) {
  const thead = table.querySelector("thead");
  const tbody = table.querySelector("tbody");
  thead.innerHTML = "";
  tbody.innerHTML = "";

  const headRow = document.createElement("tr");
  const numberTh = document.createElement("th");
  numberTh.textContent = "#";
  headRow.appendChild(numberTh);
  for (let i = 0; i < data.header.length; i++) {
    const th = document.createElement("th");
    th.textContent = data.header[i];
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);

  const count = Math.min(data.rows.length, 50);
  for (let r = 0; r < count; r++) {
    const tr = document.createElement("tr");
    const numberTd = document.createElement("td");
    numberTd.textContent = r + 1;
    tr.appendChild(numberTd);
    for (let c = 0; c < data.rows[r].length; c++) {
      const td = document.createElement("td");
      td.textContent = data.rows[r][c];
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }

  meta.textContent = "рядків: " + data.rows.length + " · колонок: " + data.header.length;
  fileName.textContent = data.name;
}

fileInput.addEventListener("change", function () {
  const file = fileInput.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = function () {
    try {
      const data = parseCsv(reader.result);
      data.name = file.name;
      currentData = data;
      showTable(data);
      datasetError.textContent = "";
    } catch (error) {
      datasetError.textContent = error.message;
    }
  };

  reader.onerror = function () {
    datasetError.textContent = "Не вдалося прочитати файл";
  };

  reader.readAsText(file);
  fileInput.value = "";
});

document.addEventListener("dataset:load", function (event) {
  currentData = event.detail;
  showTable(event.detail);
  datasetError.textContent = "";
});
