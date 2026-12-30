import { useId } from "react";
import { LogoMark } from "./Logo";

/** The leaves of the logo repeated edge to edge, like the tiles of a khayamiya. */
function LeafPattern() {
  const id = useId();
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
      <defs>
        <pattern id={id} width="96" height="96" patternUnits="userSpaceOnUse">
          <g transform="scale(2) translate(-8 -8)">
            <path d="M31.5 31.5C17 32.5 7.5 23 8 8C23 7.5 32.5 17 31.5 31.5Z" fill="#14532d" />
            <path d="M32.5 31.5C31.5 17 41 7.5 56 8C56.5 23 47 32.5 32.5 31.5Z" fill="#166534" />
            <path d="M31.5 32.5C32.5 47 23 56.5 8 56C7.5 41 17 31.5 31.5 32.5Z" fill="#114526" />
            <path d="M32.5 32.5C47 31.5 56.5 41 56 56C41 56.5 31.5 47 32.5 32.5Z" fill="#15803d" fillOpacity="0.55" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** The frame of every page for signing in. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="relative hidden overflow-hidden bg-[#0b2416] lg:block">
        <LeafPattern />
        {/* One flower of the pattern, lit up. */}
        <LogoMark size={100} className="absolute left-[190px] top-[94px]" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07170e] from-30% to-transparent px-10 pb-12 pt-40">
          <p className="max-w-sm text-balance text-4xl font-semibold leading-[1.1] tracking-tight">
            Know what&apos;s on your plate
          </p>
          <p className="mt-3 max-w-sm text-primary-200/80">
            8,000 foods to log from, koshari included.
          </p>
        </div>
      </div>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <LogoMark size={44} className="mb-6 lg:hidden" />
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="cx-muted mt-2 [overflow-wrap:anywhere]">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="cx-muted mt-8 text-sm">{footer}</p>}
        </div>
      </section>
    </div>
  );
}
