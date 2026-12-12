/**
 * main.ts — Application entry point.
 *
 * Keeps the entry point minimal — it instantiates Application,
 * calls start(), and surfaces clear diagnostic errors if initialization fails.
 */
import './styles/main.css';
import { Application } from './app/Application';

let app: Application | null = null;

function showFatalError(title: string, detail: string): void {
  const existing = document.getElementById('fatal-error');
  if (existing) return;

  const box = document.createElement('div');
  box.id = 'fatal-error';
  box.style.cssText = [
    'position:fixed',
    'inset:0',
    'display:flex',
    'flex-direction:column',
    'align-items:center',
    'justify-content:center',
    'padding:24px',
    'background:#030308',
    'color:#fff0e8',
    'font-family:"Courier New",Courier,monospace',
    'text-align:center',
    'z-index:9999',
  ].join(';');

  const h = document.createElement('h1');
  h.textContent = title;
  h.style.cssText = 'font-size:18px;margin-bottom:12px;color:#ff718b;letter-spacing:0.08em;';

  const p = document.createElement('p');
  p.textContent = detail;
  p.style.cssText = 'max-width:520px;font-size:13px;line-height:1.6;opacity:0.85;';

  box.appendChild(h);
  box.appendChild(p);
  document.body.appendChild(box);
}

window.addEventListener('error', (event) => {
  console.error('[Unhandled Error]', event.error ?? event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Promise Rejection]', event.reason);
});

function bootstrap(): void {
  try {
    app = new Application();
    app.start();
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[Bootstrap Error] Failed to initialize AVINAASH × AYUSHI:', err);
    showFatalError('Unable to Initialize 3D WebGL Bouquet', detail);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

// HMR cleanup (Vite development only)
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    app?.dispose();
    app = null;
  });
}
