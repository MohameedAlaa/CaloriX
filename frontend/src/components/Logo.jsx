/** The four leaves of the CaloriX "X", on a 64 × 64 grid. Same drawing as favicon.svg. */
const LEAVES = [
  ["M30.5 30.5C17 31.5 7.5 23 8 8C23 7.5 31.5 17 30.5 30.5Z", "#22c55e"],
  ["M33.5 30.5C32.5 17 41 7.5 56 8C56.5 23 47 31.5 33.5 30.5Z", "#facc15"],
  ["M30.5 33.5C31.5 47 23 56.5 8 56C7.5 41 17 32.5 30.5 33.5Z", "#16a34a"],
  ["M33.5 33.5C47 32.5 56.5 41 56 56C41 56.5 32.5 47 33.5 33.5Z", "#4ade80"],
];

/** The CaloriX mark: an X made of four leaves. `size` is a number or a CSS length. */
export function LogoMark({ size = 32, className = "" }) {
  return (
    <svg viewBox="7 7 50 50" width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}>
      {LEAVES.map(([d, fill]) => (
        <path key={fill} d={d} fill={fill} />
      ))}
    </svg>
  );
}

/** The name, with the mark as its last letter. */
export default function Logo({ className = "text-xl" }) {
  return (
    <span className={`inline-flex items-baseline font-semibold tracking-tight ${className}`}>
      Calori
      <LogoMark size="0.76em" className="ms-[0.07em]" />
      <span className="sr-only">X</span>
    </span>
  );
}
