import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export function ToastHost() {
  const { toasts, dismissToast } = useMarketplace();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;
        const iconColor =
          toast.tone === 'success'
            ? 'text-[#006A4E]'
            : toast.tone === 'error'
              ? 'text-[#D92338]'
              : 'text-[#0A0C0B]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white border border-[#D8DFDA] rounded-lg shadow-lg px-4 py-3 flex items-start gap-3"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <p className="text-sm text-[#0A0C0B] flex-1 leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
