import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-6xl font-semibold text-primary-400">404</p>
      <h1 className="mt-4 text-2xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="cx-muted mt-2">The link may be old, or the address has a typo.</p>
      <Link to="/" className="cx-btn-primary mt-8">
        Go home
      </Link>
    </section>
  );
}
