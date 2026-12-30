import { Component } from "react";

/** Shows a way out when a page crashes, or its code was replaced by a deploy. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold">This page didn&apos;t load</h1>
        <p className="cx-muted mt-2">There may be a new version of CaloriX. Reload to get it.</p>
        <button type="button" onClick={() => window.location.reload()} className="cx-btn-primary mt-6">
          Reload
        </button>
      </div>
    );
  }
}
