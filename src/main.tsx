import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function isViteHmrWebSocketError(value: unknown, filename?: string): boolean {
  const text =
    value instanceof Error
      ? `${value.message} ${value.stack ?? ''}`
      : typeof value === 'string'
        ? value
        : String(value ?? '');

  return (
    text.includes('WebSocket closed without opened') ||
    text.includes('failed to connect to websocket') ||
    (Boolean(filename) && filename!.includes('/@vite/client') && text.toLowerCase().includes('websocket'))
  );
}

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    if (isViteHmrWebSocketError(event.reason)) {
      event.preventDefault();
      return;
    }
    console.error('[Muselet] Unhandled promise rejection:', event.reason);
  });

  window.addEventListener('error', (event) => {
    if (isViteHmrWebSocketError(event.error || event.message, event.filename)) {
      event.preventDefault();
      return;
    }
    console.error('[Muselet] Uncaught global error:', event.error || event.message);
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => reg.update().catch(() => undefined))
        .catch((err) => {
          console.warn('[Muselet] Service worker registration skipped:', err);
        });
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
