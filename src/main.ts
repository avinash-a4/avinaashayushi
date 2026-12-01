/**
 * main.ts — Application entry point.
 *
 * Keeps the entry point minimal — it only instantiates
 * Application and calls start().  All logic lives in modules.
 */
import './styles/main.css';
import { Application } from './app/Application';

// Guard against multiple instantiations (e.g. HMR)
let app: Application | null = null;

function bootstrap(): void {
  app = new Application();
  app.start();
}

// Ensure the DOM canvas is available before we start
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
