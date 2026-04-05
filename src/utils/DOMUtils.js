/**
 * DOM utility helpers for Magic Desktop
 */

/**
 * Create a DOM element with optional class and parent
 * @param {string} tag - HTML tag name
 * @param {string} [className] - CSS class(es) to add
 * @param {HTMLElement} [parent] - Parent element to append to
 * @returns {HTMLElement}
 */
export function createElement(tag, className, parent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (parent) parent.appendChild(el);
  return el;
}

/**
 * Remove an element from the DOM
 * @param {HTMLElement} el
 */
export function removeElement(el) {
  el?.parentNode?.removeChild(el);
}

/**
 * Generate a unique ID string
 * @param {string} [prefix='id'] - Prefix for the ID
 * @returns {string}
 */
export function generateId(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} str
 * @returns {string}
 */
export function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Parse a file path into components
 * @param {string} path - e.g. "/Desktop/Photos/image.jpg"
 * @returns {{ dir: string, name: string, ext: string }}
 */
export function parsePath(path) {
  const parts = path.split('/');
  const fullName = parts.pop() || '';
  const dotIdx = fullName.lastIndexOf('.');
  return {
    dir: parts.join('/') || '/',
    name: dotIdx > 0 ? fullName.substring(0, dotIdx) : fullName,
    ext: dotIdx > 0 ? fullName.substring(dotIdx) : '',
  };
}

/**
 * Join path segments, normalizing slashes
 * @param  {...string} segments
 * @returns {string}
 */
export function joinPath(...segments) {
  return segments
    .join('/')
    .replace(/\/+/g, '/')
    .replace(/\/$/, '') || '/';
}

/**
 * Format file size for display
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

/**
 * Format a timestamp for display
 * @param {number} timestamp - Unix timestamp in ms
 * @returns {string}
 */
export function formatDate(timestamp) {
  const d = new Date(timestamp);
  return d.toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
