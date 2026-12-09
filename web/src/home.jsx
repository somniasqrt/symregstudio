import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { getGreeting, logout } from "./studioApi.js";

function Greeting() {
  const [greeting, setGreeting] = useState(null);

  function load() {
    getGreeting()
      .then(setGreeting)
      .catch(function () {
        setGreeting(null);
      });
  }

  useEffect(load, []);

  async function handleLogout() {
    await logout();
    load();
  }

  if (greeting === null) {
    return null;
  }

  return (
    <div className="greeting">
      <p className="greeting-title">{greeting.title}</p>
      <p className="meta">{greeting.text}</p>
      {greeting.logged_in ? (
        <button className="btn btn-small" type="button" onClick={handleLogout}>
          Вийти
        </button>
      ) : (
        <a className="btn btn-small" href="login.html">
          Увійти
        </a>
      )}
    </div>
  );
}

const container = document.getElementById("greeting-root");

if (container) {
  createRoot(container).render(
    <StrictMode>
      <Greeting />
    </StrictMode>
  );
}
