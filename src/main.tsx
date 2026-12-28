import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/theme.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.env.PROD) {
  const currentBuild = document
    .querySelector('meta[name="app-build"]')
    ?.getAttribute('content');

  if (currentBuild) {
    let checkingUpdate = false;
    const checkForNewDeployment = async () => {
      if (checkingUpdate || document.hidden) return;
      checkingUpdate = true;
      try {
        const res = await fetch(`/?_build_check=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const html = await res.text();
        const match = html.match(/<meta\s+name="app-build"\s+content="([^"]+)"/i);
        const latestBuild = match?.[1];
        if (latestBuild && latestBuild !== currentBuild) {
          window.location.reload();
        }
      } catch {
        // Ignore offline/network errors during background update check
      } finally {
        checkingUpdate = false;
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        void checkForNewDeployment();
      }
    });
    window.setInterval(() => {
      void checkForNewDeployment();
    }, 3 * 60 * 1000);
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) {
            void reg.update().catch(() => {});
          }
        });
      })
      .catch(() => {
        // Ignore registration errors in unsupported environments
      });
  });
}
