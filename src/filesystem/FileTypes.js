/**
 * FileTypes — Maps file extensions to icon identifiers and default apps.
 * Also provides inline SVG icons for each icon type used in the desktop.
 */

/** @type {Record<string, {icon: string, app: string}>} */
export const FileTypes = {
  '.txt':  { icon: 'file-text',    app: 'text-editor' },
  '.md':   { icon: 'file-text',    app: 'text-editor' },
  '.jpg':  { icon: 'file-image',   app: 'image-viewer' },
  '.jpeg': { icon: 'file-image',   app: 'image-viewer' },
  '.png':  { icon: 'file-image',   app: 'image-viewer' },
  '.gif':  { icon: 'file-image',   app: 'image-viewer' },
  '.json': { icon: 'file-text',    app: 'text-editor' },
  '*':     { icon: 'file-generic', app: 'text-editor' },
};

/**
 * Resolve the file type entry for a given filename.
 * Falls back to the wildcard entry if the extension is unknown.
 *
 * @param {string} filename - e.g. "photo.png"
 * @returns {{icon: string, app: string}}
 */
export function getFileType(filename) {
  const ext = '.' + filename.split('.').pop().toLowerCase();
  return FileTypes[ext] || FileTypes['*'];
}

/**
 * Return an inline SVG string for the given icon name.
 * All SVGs are 48x48 viewBox, flat, modern, single-colour designs
 * intended for white-on-dark rendering on the desktop.
 *
 * @param {string} iconName - One of the recognised icon identifiers
 * @returns {string} SVG markup string
 */
export function getIconSVG(iconName) {
  const icons = {
    /* ---- file icons ---- */

    'file-text': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M12 4h16l10 10v28a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V4z" fill="#5c9ce6" opacity="0.85"/>
      <path d="M28 4l10 10h-8a2 2 0 0 1-2-2V4z" fill="#fff" opacity="0.3"/>
      <line x1="18" y1="22" x2="34" y2="22" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="18" y1="28" x2="34" y2="28" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="18" y1="34" x2="28" y2="34" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,

    'file-image': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M12 4h16l10 10v28a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V4z" fill="#43a687" opacity="0.85"/>
      <path d="M28 4l10 10h-8a2 2 0 0 1-2-2V4z" fill="#fff" opacity="0.3"/>
      <circle cx="22" cy="24" r="3" fill="#ffe082"/>
      <path d="M16 38l6-8 4 5 4-6 6 9H16z" fill="#fff" opacity="0.5"/>
    </svg>`,

    'file-generic': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M12 4h16l10 10v28a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V4z" fill="#90a4ae" opacity="0.85"/>
      <path d="M28 4l10 10h-8a2 2 0 0 1-2-2V4z" fill="#fff" opacity="0.3"/>
    </svg>`,

    /* ---- folder icons ---- */

    'folder': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M4 10a2 2 0 0 1 2-2h12l4 4h20a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10z" fill="#fbc02d" opacity="0.9"/>
      <path d="M4 16h40v22a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V16z" fill="#fdd835" opacity="0.75"/>
    </svg>`,

    'folder-open': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M4 10a2 2 0 0 1 2-2h12l4 4h20a2 2 0 0 1 2 2v4H4V10z" fill="#fbc02d" opacity="0.9"/>
      <path d="M2 20h38a2 2 0 0 1 2 1.8l-4 18a2 2 0 0 1-2 .2H4a2 2 0 0 1-2-1.8l2-16A2 2 0 0 1 2 20z" fill="#fdd835" opacity="0.8"/>
    </svg>`,

    /* ---- app icons ---- */

    'app-explorer': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M4 10a2 2 0 0 1 2-2h12l4 4h20a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10z" fill="#fbc02d" opacity="0.9"/>
      <path d="M4 16h40v22a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V16z" fill="#fdd835" opacity="0.75"/>
      <circle cx="28" cy="28" r="6" stroke="#fff" stroke-width="2" fill="none"/>
      <line x1="33" y1="33" x2="38" y2="38" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    'app-editor': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M12 4h16l10 10v28a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V4z" fill="#5c9ce6" opacity="0.85"/>
      <path d="M28 4l10 10h-8a2 2 0 0 1-2-2V4z" fill="#fff" opacity="0.3"/>
      <path d="M20 34l-3 1 1-3 12-12 2 2-12 12z" fill="#fff" opacity="0.8"/>
      <line x1="30" y1="20" x2="32" y2="22" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,

    'app-viewer': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <ellipse cx="24" cy="24" rx="18" ry="10" fill="#7e57c2" opacity="0.3"/>
      <path d="M4 24s8-12 20-12 20 12 20 12-8 12-20 12S4 24 4 24z" stroke="#b39ddb" stroke-width="2" fill="none"/>
      <circle cx="24" cy="24" r="6" fill="#b39ddb" opacity="0.8"/>
      <circle cx="24" cy="24" r="3" fill="#fff" opacity="0.9"/>
    </svg>`,

    'app-terminal': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <rect x="4" y="6" width="40" height="36" rx="4" fill="#263238" opacity="0.9"/>
      <rect x="4" y="6" width="40" height="8" rx="4" fill="#37474f"/>
      <circle cx="10" cy="10" r="1.5" fill="#ef5350"/>
      <circle cx="16" cy="10" r="1.5" fill="#fdd835"/>
      <circle cx="22" cy="10" r="1.5" fill="#66bb6a"/>
      <polyline points="12,22 18,27 12,32" stroke="#66bb6a" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="22" y1="32" x2="32" y2="32" stroke="#78909c" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    'app-settings': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
      <path d="M24 4l3.5 2.2a2 2 0 0 0 2.1.1L33 4.5l1.5 3.8a2 2 0 0 0 1.6 1.2l3.9.5-.5 4a2 2 0 0 0 .6 1.8l2.9 2.7-2.2 3.3a2 2 0 0 0-.3 2l1.3 3.7-3.6 1.7a2 2 0 0 0-1.2 1.5L36 34l-4-.3a2 2 0 0 0-1.8.8L28 37.2l-3.2-2.4a2 2 0 0 0-1.6-.3l-4 .8-1.2-3.8a2 2 0 0 0-1.4-1.3L13 29l.2-4a2 2 0 0 0-.7-1.7L9.8 21l2-3.5a2 2 0 0 0 .2-2L10.8 12l3.5-1.9a2 2 0 0 0 1.1-1.5l.4-4 4 .1a2 2 0 0 0 1.8-.9L24 4z" fill="#78909c" opacity="0.8"/>
      <circle cx="24" cy="21" r="6" fill="#455a64"/>
      <circle cx="24" cy="21" r="4" fill="#90a4ae"/>
    </svg>`,
  };

  return icons[iconName] || icons['file-generic'];
}
