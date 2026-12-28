import localFont from 'next/font/local';

/**
 * The headings' font, Cormorant Garamond, under the name --font-display asks for (globals.css). It comes with the
 * site, so no build and no reader has to fetch it from Google. scripts/cut-fonts.py made the two files. They hold
 * the letters that names from Arabic need (ʿ ʾ ḥ ṣ ḍ ṭ ẓ), which Georgia, the font shown until these arrive, lacks.
 *
 * Its letters are small for their size: at 112% its capitals are as tall as Georgia's and its lines as long.
 * (Next reads these calls as they are written, so the two can't share their values.)
 */
export const cormorant = localFont({
  src: './assets/fonts/cormorant-garamond.woff2',
  weight: '300 700',
  style: 'normal',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'Cormorant Garamond'" },
    { prop: 'size-adjust', value: '112%' },
  ],
});

// Few pages have headings in italics, so this one isn't fetched ahead of need
export const cormorantItalic = localFont({
  src: './assets/fonts/cormorant-garamond-italic.woff2',
  weight: '300 700',
  style: 'italic',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'Cormorant Garamond'" },
    { prop: 'size-adjust', value: '112%' },
  ],
});
