/**
 * HUD — Status overlay in the top-right corner.
 * Displays hand-tracking status and temporary messages/notifications.
 * Renders into #hud-container.
 */
import bus from '../core/EventBus.js';

export class HUD {
  constructor() {
    this.container = document.getElementById('hud-container');
    this.statusEl = null;
    this.messageEl = null;
    this.messageTimeout = null;
  }

  /** Build DOM and wire events. */
  init() {
    this.render();
    bus.on('hand:update', (data) => this.updateHandStatus(data));
    bus.on('hand:lost', () => this.updateHandStatus({ hands: [] }));
    bus.on('hud:message', (data) => this.showMessage(data));
  }

  /** Render the HUD into its container. */
  render() {
    this.container.innerHTML = `
      <div class="hud">
        <div class="hud-status">
          <span class="hud-hand-status">No hands detected</span>
        </div>
        <div class="hud-message"></div>
      </div>
    `;
    this.statusEl = this.container.querySelector('.hud-hand-status');
    this.messageEl = this.container.querySelector('.hud-message');
  }

  /**
   * Update the hand tracking status display.
   * @param {{ hands: Array }} data
   */
  updateHandStatus({ hands }) {
    if (!this.statusEl) return;
    const count = hands ? hands.length : 0;

    if (count === 0) {
      this.statusEl.textContent = 'No hands detected';
    } else if (count === 1) {
      const handedness = hands[0].handedness || 'Unknown';
      this.statusEl.textContent = `${handedness} hand tracked`;
    } else {
      this.statusEl.textContent = 'Both hands tracked';
    }
  }

  /**
   * Show a temporary message in the HUD.
   * @param {{ text: string, type?: string, duration?: number }} data
   */
  showMessage({ text, type = 'info', duration = 3000 }) {
    if (!this.messageEl) return;

    this.messageEl.textContent = text;
    this.messageEl.className = `hud-message hud-${type}`;
    this.messageEl.style.opacity = '1';

    clearTimeout(this.messageTimeout);
    this.messageTimeout = setTimeout(() => {
      this.messageEl.style.opacity = '0';
    }, duration);
  }
}
