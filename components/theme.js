/*
 * The site's colors and typeface, for Tailwind. Every page loads this right
 * after the Tailwind CDN script, so this is the one place to change them. The
 * home page then replaces the colors with its own (see index.html).
 */
tailwind.config = { theme: { extend: {
  fontFamily: { sans: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
  colors: {
    pad: '#D3E4CB',     // engineering-pad green: page headers and the footer
    mist: '#EEF5EA',    // a lighter pad: panels, hover states
    ghost: '#9DBF98',   // borders, link underlines
    ink: '#0B3B2A',     // text and buttons
    moss: '#48655A',    // secondary text
    deep: '#06231A',    // the ground of dark figures
    ant: '#F0431E',     // the favicon's square; not for use in pages
  },
} } };
