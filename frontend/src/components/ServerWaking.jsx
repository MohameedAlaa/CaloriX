import { useEffect, useState } from "react";
import { SERVER_WAKING } from "../services/api";
import Spinner from "./ui/Spinner";

/** Explains the long first wait when the free server has gone to sleep. */
export default function ServerWaking() {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const update = (event) => setWaking(event.detail);
    window.addEventListener(SERVER_WAKING, update);
    return () => window.removeEventListener(SERVER_WAKING, update);
  }, []);

  if (!waking) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-accent-400/10 px-4 py-2 text-center text-sm text-accent-300"
    >
      <Spinner />
      The server is waking up. The first load can take about a minute.
    </div>
  );
}
