import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/padav.css';
import './styles/app.css';
import './styles/real.css';
import './styles/polish.css';
import { App } from './App';
import { AppProvider } from './lib/app';
import { applyTheme, watchSystemTheme } from './lib/prefs';
import { initNative, isNative } from './lib/native';

document.body.classList.add('web');
applyTheme();
watchSystemTheme();
initNative();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider><App /></AppProvider>
  </StrictMode>,
);

// Installable app: cache the shell so it opens offline (data still needs a connection).
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNative) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
