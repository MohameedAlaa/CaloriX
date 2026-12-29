import { useId } from "react";

/** The CaloriX mark: a "C" progress ring around an X. Same drawing as favicon.svg. */
export function LogoMark({ size = 32, className = "" }) {
  const gradient = useId();
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={gradient} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4ade80" />
          <stop offset="1" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        <path d="M46.5 46.5A20.5 20.5 0 1 1 46.5 17.5" stroke={`url(#${gradient})`} strokeWidth="8" />
        <path d="M26 26l12 12M38 26L26 38" stroke="#facc15" strokeWidth="6" />
      </g>
    </svg>
  );
}

/** Mark and name side by side. */
export default function Logo({ size = 32, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xl font-bold tracking-tight ${className}`}>
      <LogoMark size={size} />
      <span>
        Calori<span className="text-primary-400">X</span>
      </span>
    </span>
  );
}
