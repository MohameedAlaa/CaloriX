import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

export default function Spinner({ size = 16, className = "" }) {
  return <LoaderCircle size={size} aria-hidden="true" className={`animate-spin ${className}`} />;
}

/** Full-page loading state; hidden briefly so fast loads do not flicker. */
export function PageLoader({ label = "Loading…" }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(setVisible, 200, true);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      {visible && (
        <>
          <Spinner size={36} className="text-primary-500" />
          <p className="cx-muted text-sm">{label}</p>
        </>
      )}
    </div>
  );
}
