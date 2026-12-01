import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safely suppress benign third-party TradingView script errors and HMR WebSocket disconnection logs
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    const filename = event.filename || '';
    const message = event.message || '';
    if (
      filename.includes('tradingview.com') ||
      message.includes('Script error') ||
      message.includes('WebSocket')
    ) {
      event.preventDefault();
      return true;
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || String(event.reason || '');
    if (msg.includes('WebSocket') || msg.includes('tradingview')) {
      event.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
