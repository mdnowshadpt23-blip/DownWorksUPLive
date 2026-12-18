import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error?.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Database access error (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DownWorksUp ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6EF] text-[#0A0C0B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DFD8C4] rounded-xl shadow-xl overflow-hidden">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
            <div className="p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <img
                  src="./assets/aistudio/DownWorksUp_transparent_logo_fd6f751e.png"
                  alt="DownWorksUp"
                  className="h-8 w-auto object-contain"
                />
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D92338]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Runtime Recovery
                </span>
              </div>

              <h1 className="font-display text-xl font-bold text-[#0A0C0B]">
                কিছু একটা সমস্যা হয়েছে / Something went wrong
              </h1>

              <p className="text-sm text-[#262B28] leading-relaxed">
                অ্যাপ্লিকেশন লোড করার সময় একটি ত্রুটি ঘটেছে। নিচের বাটনে ক্লিক করে পেজটি পুনরায় লোড করুন।
              </p>

              {this.state.message && (
                <pre className="p-3 bg-[#F8F6EF] border border-[#E3DCC9] rounded-md text-xs font-mono text-[#9B1626] overflow-x-auto whitespace-pre-wrap break-words">
                  {this.state.message}
                </pre>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#004432] rounded-md transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  পুনরায় লোড করুন / Reload Page
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.location.hash = '#/';
                    window.location.reload();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#004432] border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md transition-colors cursor-pointer"
                >
                  <Home className="w-4 h-4" />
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
