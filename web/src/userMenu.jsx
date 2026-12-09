import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { getMe, logout } from "./studioApi.js";

function UserMenu() {
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(function () {
    getMe()
      .then(setUser)
      .catch(function () {
        setUser(null);
      });
  }, []);

  useEffect(
    function () {
      if (!open) return;
      function handleClick(event) {
        if (rootRef.current && !rootRef.current.contains(event.target)) {
          setOpen(false);
        }
      }
      function handleKey(event) {
        if (event.key === "Escape") setOpen(false);
      }
      document.addEventListener("mousedown", handleClick);
      document.addEventListener("keydown", handleKey);
      return function () {
        document.removeEventListener("mousedown", handleClick);
        document.removeEventListener("keydown", handleKey);
      };
    },
    [open]
  );

  async function handleLogout() {
    await logout();
    window.location.href = "index.html";
  }

  if (user === null) {
    return (
      <a className="icon-btn" href="login.html" aria-label="Увійти">
        <img src="img/user.svg" alt="" />
      </a>
    );
  }

  return (
    <div ref={rootRef}>
      <button
        className="icon-btn user-avatar"
        type="button"
        aria-label={"Акаунт: " + user.name}
        aria-expanded={open}
        onClick={function () {
          setOpen(!open);
        }}
      >
        {user.name.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="user-dropdown" role="menu">
          <p className="user-name">{user.name}</p>
          <p className="meta">{user.email}</p>
          {user.is_admin && <p className="meta">адміністратор</p>}
          <hr />
          {user.is_admin && (
            <a className="user-link" href="admin.html" role="menuitem">
              Адміністрування
            </a>
          )}
          <button className="user-link" type="button" role="menuitem" onClick={handleLogout}>
            Вийти з акаунту
          </button>
        </div>
      )}
    </div>
  );
}

const container = document.getElementById("user-menu-root");

if (container) {
  createRoot(container).render(
    <StrictMode>
      <UserMenu />
    </StrictMode>
  );
}
