import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { deleteUser, getMe, getUsers } from "./studioApi.js";
import Loader from "./components/Loader.jsx";
import ErrorMessage from "./components/ErrorMessage.jsx";
import AuthRequired from "./components/AuthRequired.jsx";

function formatDate(seconds) {
  return new Date(seconds * 1000).toLocaleDateString("uk-UA");
}

function AdminPage() {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [confirmId, setConfirmId] = useState(null);

  async function load() {
    try {
      const user = await getMe();
      setMe(user);
      if (!user.is_admin) {
        setStatus("forbidden");
        return;
      }
      setUsers(await getUsers());
      setStatus("ready");
    } catch (e) {
      setError(e.message);
      setStatus("error");
    }
  }

  useEffect(function () {
    load();
  }, []);

  async function handleDelete(id) {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    try {
      await deleteUser(id);
      setUsers(
        users.filter(function (u) {
          return u.id !== id;
        })
      );
    } catch (e) {
      setError(e.message);
    }
  }

  if (status === "loading") {
    return <Loader text="Завантаження..." />;
  }

  if (status === "error") {
    return <AuthRequired title="Потрібно увійти" text="Сторінка адміністрування доступна лише адміністратору." />;
  }

  if (status === "forbidden") {
    return (
      <div className="auth-required">
        <section className="auth-card">
          <h1>Немає доступу</h1>
          <p className="meta">Сторінка доступна лише адміністратору. Ви увійшли як {me.name}.</p>
        </section>
      </div>
    );
  }

  return (
    <section className="admin-card" aria-labelledby="users-title">
      <h1 id="users-title">Користувачі</h1>
      <p className="meta">Усього: {users.length}</p>
      {error && <ErrorMessage text={error} />}
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Ім'я</th>
            <th scope="col">Пошта</th>
            <th scope="col">Роль</th>
            <th scope="col">Зареєстровано</th>
            <th scope="col">Формул</th>
            <th scope="col"></th>
          </tr>
        </thead>
        <tbody>
          {users.map(function (u) {
            return (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.is_admin ? "адміністратор" : "користувач"}</td>
                <td>{formatDate(u.created_at)}</td>
                <td>{u.runs}</td>
                <td>
                  {u.id !== me.id && (
                    <button className="btn btn-small" type="button" onClick={function () { handleDelete(u.id); }}>
                      {confirmId === u.id ? "Підтвердити" : "Видалити"}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

const container = document.getElementById("admin-root");

if (container) {
  createRoot(container).render(
    <StrictMode>
      <AdminPage />
    </StrictMode>
  );
}
