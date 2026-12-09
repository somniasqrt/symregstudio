const actionButtons = document.querySelectorAll(".ws-actions button");
const projectList = document.querySelector(".project-list");

for (let i = 0; i < actionButtons.length; i++) {
  const button = actionButtons[i];
  button.addEventListener("click", function () {
    const actionEvent = new CustomEvent("action-" + button.dataset.action);
    document.dispatchEvent(actionEvent);
  });
}

function addProject(title) {
  const li = document.createElement("li");
  const link = document.createElement("a");
  link.href = "#";
  link.textContent = title;
  li.appendChild(link);
  projectList.appendChild(li);
  selectProject(link);
}

function selectProject(link) {
  const links = projectList.querySelectorAll("a");
  for (let i = 0; i < links.length; i++) {
    links[i].removeAttribute("aria-current");
  }
  link.setAttribute("aria-current", "true");
}

document.addEventListener("action-import", function () {
  document.getElementById("dataset-file").click();
});

document.addEventListener("action-export", function () {
  let text = currentData.header.join(",") + "\n";
  for (let i = 0; i < currentData.rows.length; i++) {
    text = text + currentData.rows[i].join(",") + "\n";
  }

  const blob = new Blob([text], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  if (currentData.name !== "") {
    link.download = currentData.name;
  } else {
    link.download = "dataset.csv";
  }
  link.click();
});

document.addEventListener("action-duplicate", function () {
  const selected = projectList.querySelector("a[aria-current='true']");
  addProject(selected.textContent + " (копія)");
});

document.addEventListener("action-new", function () {
  const number = projectList.querySelectorAll("li").length + 1;
  addProject("Новий проєкт " + number);
});

projectList.addEventListener("click", function (event) {
  if (event.target.tagName === "A") {
    event.preventDefault();
    selectProject(event.target);
  }
});
