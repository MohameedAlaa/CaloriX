import { useEffect, useState } from "react";
import authService from "../services/authService";

let config = null;
let request = null;

/** Which ways to sign in the server offers; null until known. */
export function useAuthConfig() {
  const [value, setValue] = useState(config);

  useEffect(() => {
    if (config) return;
    let active = true;
    request ??= authService.getConfig();
    request.then(
      (data) => {
        config = data;
        if (active) setValue(data);
      },
      () => {
        // Email and password still work. The next page tries again.
        request = null;
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return value;
}
