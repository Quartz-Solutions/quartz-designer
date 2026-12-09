import { svg } from 'lit'

/** Small stroke icons drawn for this package, 24×24, currentColor. */
const wrap = (body: ReturnType<typeof svg>) =>
  svg`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

export const icons = {
  text: wrap(svg`<path d="M5 6V5h14v1M12 5v14M9 19h6"/>`),
  image: wrap(svg`<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8.5"/>`),
  logo: wrap(svg`<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-6h6v6"/>`),
  signature: wrap(svg`<path d="M3 17c3-1 4-9 6-9s1 8 3 8 2-4 4-4 2 3 5 3"/><path d="M3 21h18"/>`),
  qr: wrap(svg`<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>`),
  shape: wrap(svg`<rect x="4.5" y="4.5" width="15" height="15" rx="2"/>`),
  undo: wrap(svg`<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>`),
  redo: wrap(svg`<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>`),
  trash: wrap(svg`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>`),
  copy: wrap(svg`<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>`),
  lock: wrap(svg`<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`),
  unlock: wrap(svg`<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>`),
  eye: wrap(svg`<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>`),
  eyeOff: wrap(svg`<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6 0 9.5 6 9.5 6a17 17 0 01-3 3.7M6.2 7.6A17 17 0 002.5 12S6 18 12 18a9.4 9.4 0 004.1-.9"/>`),
  up: wrap(svg`<path d="M12 19V5M6 11l6-6 6 6"/>`),
  down: wrap(svg`<path d="M12 5v14M6 13l6 6 6-6"/>`),
  upload: wrap(svg`<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>`),
  alignStart: wrap(svg`<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>`),
  alignCenter: wrap(svg`<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>`),
  alignEnd: wrap(svg`<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>`),
  variable: wrap(svg`<path d="M8 4c-2 0-3 1-3 3v2c0 1.5-1 3-2 3 1 0 2 1.5 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.5 1 3 2 3-1 0-2 1.5-2 3v2c0 2-1 3-3 3"/>`),
}
