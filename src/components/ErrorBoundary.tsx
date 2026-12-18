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
        <div className="min-h-screen bg-white text-[#0A0C0B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#EF0000] via-[#14532D] to-[#84CC16]" />
            <div className="p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <img
                  src="./assets/aistudio/Day_Mode_Logo_Down_Works_UP_e2a21a98.png"
                  alt="DownWorksUp"
                  className="h-8 w-auto object-contain"
                />
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF0000]">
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
                <pre className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-[#9B1626] overflow-x-auto whitespace-pre-wrap break-words">
                  {this.state.message}
                </pre>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-md transition-colors cursor-pointer"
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#14532D] border border-slate-300 hover:bg-[#F4FCE8] rounded-md transition-colors cursor-pointer"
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
