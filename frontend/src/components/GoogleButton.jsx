import { useEffect, useRef } from "react";

const SCRIPT = "https://accounts.google.com/gsi/client";
let loading = null;
let ready = false;
// Google takes one callback per page load; it forwards to the button on screen.
let handleCredential = null;

function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Google's sign-in script did not load"));
    };
    document.head.append(script);
  });
  return loading;
}

/** Google's own button (its rules forbid drawing one). Calls `onCredential(token)`. */
export default function GoogleButton({ clientId, onCredential }) {
  const container = useRef(null);

  useEffect(() => {
    handleCredential = onCredential;
  });

  useEffect(() => {
    let active = true;
    loadGoogle().then(
      (google) => {
        if (!active) return;
        if (!ready) {
          google.initialize({ client_id: clientId, callback: ({ credential }) => handleCredential(credential) });
          ready = true;
        }
        google.renderButton(container.current, {
          theme: "filled_black",
          size: "large",
          text: "continue_with",
          locale: "en",
          width: Math.min(400, container.current.offsetWidth),
        });
      },
      () => {}, // blocked or offline: the other ways to sign in remain
    );
    return () => {
      active = false;
    };
  }, [clientId]);

  // color-scheme: otherwise browsers paint a white box behind the button's frame.
  return <div ref={container} className="flex min-h-[44px] justify-center" style={{ colorScheme: "light" }} />;
}
