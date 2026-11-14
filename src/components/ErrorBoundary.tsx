"use client";

import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error.message || "Unexpected rendering error in Tekser.ai workspace.",
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <h2 className="text-lg font-bold text-rose-700">
            Tekser.ai Workspace Recovery Mode
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: "" });
              if (typeof window !== "undefined") {
                window.location.href = window.location.pathname;
              }
            }}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Reset Clean Workspace
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}