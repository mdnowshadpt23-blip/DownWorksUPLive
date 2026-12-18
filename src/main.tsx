import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class RootErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DownWorksUp runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6EF] text-[#0A0C0B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DFD8C4] rounded-xl shadow-xl overflow-hidden">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
            <div className="p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-lg font-bold text-[#004432]">
                  DownWorks<span className="text-[#D92338]">Up</span>
                </span>
                <span className="text-xs font-semibold text-[#D92338]">
                  Runtime Recovery
                </span>
              </div>
              <h1 className="font-display text-xl font-bold text-[#0A0C0B]">
                কিছু একটা সমস্যা হয়েছে / Something went wrong
              </h1>
              <p className="text-sm text-[#262B28] leading-relaxed">
                অ্যাপ্লিকেশন লোড করার সময় একটি ত্রুটি ঘটেছে। নিচের বাটনে ক্লিক করে পেজটি পুনরায় লোড করুন।
              </p>
              {this.state.errorMessage && (
                <pre className="p-3 bg-[#F8F6EF] border border-[#E3DCC9] rounded-md text-xs font-mono text-[#9B1626] overflow-x-auto whitespace-pre-wrap break-words">
                  {this.state.errorMessage}
                </pre>
              )}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#004432] rounded-md cursor-pointer"
                >
                  পুনরায় লোড করুন / Reload Page
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.location.hash = '#/';
                    window.location.reload();
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-[#004432] border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
                >
                  হোমপেজে ফিরে যান / Go Home
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <RootErrorBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </RootErrorBoundary>
  );
}
