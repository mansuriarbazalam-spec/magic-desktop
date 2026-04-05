/**
 * Wallpaper — Manages the desktop background on #desktop-layer.
 *
 * Supports solid colours, CSS gradients, and image URLs.
 * Reacts to "settings:changed" events so other modules (e.g. a settings
 * panel) can update the wallpaper at runtime.
 */

import bus from '../core/EventBus.js';

export class Wallpaper {
  /**
   * @param {HTMLElement} container - The #desktop-layer element
   */
  constructor(container) {
    /** @type {HTMLElement} */
    this.container = container;
  }

  /**
   * Apply the default gradient wallpaper and start listening for changes.
   */
  init() {
    this.setGradient(
      'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)'
    );

    bus.on('settings:changed', ({ key, value }) => {
      if (key === 'wallpaper') this.set(value);
    });
  }

  /**
   * Set the background to a CSS gradient.
   * @param {string} gradient
   */
  setGradient(gradient) {
    this.container.style.background = gradient;
  }

  /**
   * Set the background to a solid colour (hex, rgb, etc.).
   * @param {string} color
   */
  setColor(color) {
    this.container.style.background = color;
  }

  /**
   * Set the background to an image URL, centred and covering the viewport.
   * @param {string} url
   */
  setImage(url) {
    this.container.style.background = `url(${url}) center/cover no-repeat`;
  }

  /**
   * Auto-detect the value type and apply the appropriate background method.
   * @param {string} value - A gradient, colour, or image URL
   */
  set(value) {
    if (
      value.startsWith('linear-gradient') ||
      value.startsWith('radial-gradient')
    ) {
      this.setGradient(value);
    } else if (value.startsWith('#') || value.startsWith('rgb')) {
      this.setColor(value);
    } else {
      this.setImage(value);
    }
  }
}
