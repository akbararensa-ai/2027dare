import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#04060E] px-6 text-center text-[#F4F1EA]">
          <h1 className="font-serif text-4xl font-medium tracking-wide">Dear 2027</h1>
          <p className="mt-3 max-w-md text-sm text-[#9AA5BD]">
            Something unexpected dimmed the sky. Please refresh the page to reconnect.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full border border-[#F4F1EA]/25 bg-[#F4F1EA]/10 px-6 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors hover:bg-[#F4F1EA]/20"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
