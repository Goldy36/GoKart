import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("UI crash:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 text-center">
            <h1 className="text-2xl font-bold">Something broke in the UI</h1>
            <p className="mt-2 text-sm text-slate-300">
              Please refresh the page. If this keeps happening, the app has a runtime error in one
              of the screens.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-gokart-orange px-4 py-2 text-white"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
