import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/archivo/wght.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/b612/400.css';
import '@fontsource/b612/700.css';
import '@fontsource/b612-mono/400.css';
import '@fontsource/b612-mono/700.css';
import App from './App';
import './index.css';

// A tab left open across a deploy asks for files that are gone. Reload once to get the new ones.
window.addEventListener('vite:preloadError', (event) => {
  const key = 'ricky16x-reloaded';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
