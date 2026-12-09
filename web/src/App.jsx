import { useEffect, useState } from "react";
import Workspace from "./components/Workspace.jsx";
import AuthRequired from "./components/AuthRequired.jsx";
import Loader from "./components/Loader.jsx";
import { getMe } from "./studioApi.js";

function App() {
  const [status, setStatus] = useState("loading");

  useEffect(function () {
    getMe()
      .then(function () {
        setStatus("ready");
      })
      .catch(function () {
        setStatus("guest");
      });
  }, []);

  if (status === "loading") {
    return (
      <div className="auth-required">
        <Loader text="Перевіряємо вхід..." />
      </div>
    );
  }
  if (status === "guest") {
    return <AuthRequired title="Потрібно увійти" text="Workspace доступний лише користувачам з акаунтом." />;
  }
  return <Workspace />;
}

export default App;
