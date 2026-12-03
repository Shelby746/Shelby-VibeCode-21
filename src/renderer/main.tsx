import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useShelby } from './store';
import './styles/global.css';
import './styles/modern.css';

const el = document.getElementById('root');
if (!el) throw new Error('#root missing');

createRoot(el).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.env.DEV) {
  // Debug hook for automated smoke tests; stripped from production builds.
  (window as any).__shelby = useShelby;
}
