import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  // Block browser right-click context menu globally
  const blockContextMenu = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener('contextmenu', blockContextMenu, { capture: true });

  // Prevent dragging images out of the browser
  document.addEventListener(
    'dragstart',
    (event) => {
      if (event.target instanceof HTMLImageElement) {
        event.preventDefault();
      }
    },
    { capture: true },
  );

  // Register PWA service worker for offline & home-screen/desktop installation
  if ('serviceWorker' in navigator) {
    try {
      registerSW({ immediate: true });
    } catch {
      // Ignore registration error in restricted preview contexts
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
