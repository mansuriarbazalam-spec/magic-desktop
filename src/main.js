import { App } from './core/App.js';

const app = new App();
app.init().catch(err => {
  console.error('Magic Desktop failed to initialize:', err);
  document.getElementById('hud-container').textContent = `Error: ${err.message}`;
});
