import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Loader from "./Loader.jsx";
import { getHistoryItem } from "../studioApi.js";

function SavedRunRoute({ onOpen }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(
    function () {
      let cancelled = false;
      setError("");
      getHistoryItem(id)
        .then(async function (snapshot) {
          if (cancelled) {
            return;
          }
          await onOpen(snapshot);
          navigate("/plot", { replace: true });
        })
        .catch(function (e) {
          if (!cancelled) {
            setError(e.message);
          }
        });
      return function () {
        cancelled = true;
      };
    },
    [id]
  );

  if (error) {
    return (
      <div className="empty-hint">
        <p className="meta">{error}</p>
        <Link className="btn btn-small" to="/history">
          До історії
        </Link>
      </div>
    );
  }
  return <Loader text="Відкриваємо запуск..." />;
}

export default SavedRunRoute;
