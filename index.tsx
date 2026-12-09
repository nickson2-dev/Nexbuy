import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { CurrencyProvider } from './src/context/CurrencyContext';

// Clean up any stale service worker registrations that might cause offline/cache errors in Chrome
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister().catch(() => {});
    }
  }).catch(() => {});
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  declare props: { children: React.ReactNode };
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Nexota runtime recovery:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center font-sans">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-5">
            <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-black text-xl italic mx-auto">
              NX
            </div>
            <h1 className="text-xl font-black text-slate-900">Something interrupted loading</h1>
            <p className="text-sm text-slate-500">
              Please refresh the page to reconnect to Nexota Store, or contact our seller directly at +256749804644.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl font-bold text-sm transition-colors"
            >
              Reload Store
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element not found.');
}

const root = createRoot(container);
root.render(
  <React.StrictMode>
    <AppErrorBoundary>
      <CurrencyProvider>
        <App />
      </CurrencyProvider>
    </AppErrorBoundary>
  </React.StrictMode>
);