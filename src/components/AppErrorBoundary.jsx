import { Component } from 'react';

/**
 * Last line of defence for the platform app. A render error used to leave a blank page,
 * which tells nobody anything; this shows what happened and offers a reload. The stack is
 * only printed in development so a production visitor sees a calm message.
 */
class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('TestFlow crashed while rendering:', error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-5 bg-background px-6 py-16 text-center">
        <span className="font-mono text-[11px] font-semibold tracking-[0.2em] uppercase text-muted">
          Something broke
        </span>
        <h1 className="font-heading max-w-[26rem] text-3xl font-extrabold tracking-[-0.03em] text-foreground-strong">
          This page hit a wall before it could finish drawing.
        </h1>
        <p className="max-w-[30rem] text-sm text-muted">
          Reloading usually clears it. If it keeps happening, the error below is what the team needs.
        </p>
        {import.meta.env.DEV ? (
          <pre className="max-w-[42rem] overflow-auto rounded-xl border border-border bg-surface p-4 text-left font-mono text-[11px] leading-relaxed text-foreground">
            {String(error?.stack || error?.message || error)}
          </pre>
        ) : null}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
        >
          Reload the page
        </button>
      </div>
    );
  }
}

export default AppErrorBoundary;
