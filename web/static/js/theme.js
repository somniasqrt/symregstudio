let savedTheme = null;
try {
  savedTheme = localStorage.getItem("theme");
} catch (e) {}

if (savedTheme === "light") {
  document.documentElement.setAttribute("data-theme", "light");
}

document.addEventListener("DOMContentLoaded", function () {
  const button = document.getElementById("theme-toggle");
  if (!button) return;

  button.addEventListener("click", function () {
    const html = document.documentElement;
    let newTheme;
    if (html.getAttribute("data-theme") === "light") {
      html.removeAttribute("data-theme");
      newTheme = "dark";
    } else {
      html.setAttribute("data-theme", "light");
      newTheme = "light";
    }
    try {
      localStorage.setItem("theme", newTheme);
    } catch (e) {}
  });
});
