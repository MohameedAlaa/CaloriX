import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Load data for a page and keep the previous data while reloading.
 * `load` must be stable (useCallback); a new `load` starts a new request and
 * answers to older requests are ignored.
 */
export default function useLoad(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    const finish = (change) =>
      id === latest.current && setState((prev) => ({ ...prev, ...change, loading: false }));

    setState((prev) => ({ ...prev, loading: true }));
    try {
      finish({ data: await load(), error: null });
    } catch (error) {
      finish({ error });
    }
  }, [load]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  return { ...state, reload };
}
