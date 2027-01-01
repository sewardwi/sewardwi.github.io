/*
 * The site's colors, corners and typeface, for Tailwind. Every page loads this
 * right after the Tailwind CDN script, so this is the one place to change them.
 * Canvases and SVGs can't use these names; the grays they draw with are listed
 * in CLAUDE.md.
 */
tailwind.config = { theme: { extend: {
  fontFamily: { sans: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
  colors: {
    pad: '#F3F4F6',     // the footer, the open or current menu item
    mist: '#F3F4F6',    // panels, light figures, hover states
    rule: '#E5E7EB',    // thin lines: around the nav bar, between rows
    ghost: '#D1D5DB',   // borders of controls, link underlines
    ink: '#111827',     // text and the main button
    moss: '#4B5563',    // secondary text
    deep: '#111827',    // the ground of dark figures
    ant: '#2563EB',     // Langton's ant and what it has drawn; not for use elsewhere
  },
  maxWidth: { '6xl': '78rem' },
  borderRadius: { DEFAULT: '8px', picture: '10px' },
} } };
