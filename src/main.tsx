import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';

function showBootFallback(message: string) {
  const rootEl = document.getElementById('root');
  if (!rootEl || rootEl.childElementCount > 0) return;

  const wrapper = document.createElement('div');
  wrapper.style.cssText =
    'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#F8F6EF;color:#0A0C0B;font-family:sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:480px;width:100%;background:#fff;border:1px solid #DFD8C4;border-radius:12px;padding:24px;box-shadow:0 12px 32px rgba(0,45,33,0.12);';

  const title = document.createElement('h1');
  title.textContent = 'DownWorksUp — Application Error';
  title.style.cssText = 'font-size:18px;font-weight:700;color:#004432;margin:0 0 10px;';

  const details = document.createElement('pre');
  details.textContent = message || 'Failed to start application.';
  details.style.cssText =
    'background:#F8F6EF;border:1px solid #E3DCC9;border-radius:6px;padding:12px;font-size:12px;color:#9B1626;white-space:pre-wrap;word-break:break-word;margin:0 0 16px;';

  const btn = document.createElement('button');
  btn.textContent = 'Reload Page';
  btn.style.cssText =
    'background:#006A4E;color:#fff;border:none;border-radius:6px;padding:10px 18px;font-size:14px;font-weight:600;cursor:pointer;';
  btn.onclick = () => window.location.reload();

  card.append(title, details, btn);
  wrapper.appendChild(card);
  rootEl.appendChild(wrapper);
}

window.addEventListener('error', (event) => {
  showBootFallback(event?.message || 'Unexpected runtime error.');
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event?.reason;
  const msg = reason instanceof Error ? reason.message : String(reason ?? '');
  showBootFallback(msg || 'Unhandled promise rejection.');
});

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
