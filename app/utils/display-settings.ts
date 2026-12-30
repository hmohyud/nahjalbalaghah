// Display settings (text size, colour-blind palette, high contrast, still drawings), kept on this device.
//
// localStorage holds the settings, and a cookie mirrors them, so they survive if either is cleared.
// After each change the cookie is also set again by the server (app/api/display-settings): Safari keeps
// script-written cookies and storage for only seven days without a visit, but a cookie from a response
// lasts its full 400 days (the longest browsers allow). If the cookie goes missing or falls out of
// step, the head script writes it again from localStorage.
// The root layout runs DISPLAY_SETTINGS_SCRIPT before the page is painted, so there is no flash of
// the default look. The settings menu applies them again when it mounts (React clears the attributes
// on <html> if it has to render the whole page afresh), then keeps <html> in step as they change.

export type TextSize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

export const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: 'sm', label: 'Smaller' },
  { value: 'md', label: 'Default' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'Larger' },
  { value: 'xxl', label: 'Largest' },
];

export interface DisplaySettings {
  textSize: TextSize;
  colorBlind: boolean;
  highContrast: boolean;
  /** The gold line drawings don't move (app/components/goldwork.tsx) */
  stillDrawings: boolean;
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = { textSize: 'md', colorBlind: false, highContrast: false, stillDrawings: false };

export const DISPLAY_SETTINGS_STORAGE_KEY = 'nb-display-settings';
const COOKIE_NAME = 'nb_display';
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;
/** Sets the cookie again from the server, so Safari doesn't cut it to seven days */
const PERSIST_URL = '/api/display-settings';

const isTextSize = (value: unknown): value is TextSize => TEXT_SIZES.some(size => size.value === value);

/** Accepts what was stored (possibly by an older version) and fills in anything missing or invalid */
export function parseDisplaySettings(raw: unknown): DisplaySettings | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<DisplaySettings>;
  return {
    textSize: isTextSize(value.textSize) ? value.textSize : 'md',
    colorBlind: value.colorBlind === true,
    highContrast: value.highContrast === true,
    stillDrawings: value.stillDrawings === true,
  };
}

const encodeCookie = (settings: DisplaySettings) =>
  `${settings.textSize}.${settings.colorBlind ? 1 : 0}.${settings.highContrast ? 1 : 0}.${settings.stillDrawings ? 1 : 0}`;

function decodeCookie(value: string): DisplaySettings | null {
  const [textSize, colorBlind, highContrast, stillDrawings] = value.split('.');
  return parseDisplaySettings({
    textSize,
    colorBlind: colorBlind === '1',
    highContrast: highContrast === '1',
    stillDrawings: stillDrawings === '1',
  });
}

export const isDefaultDisplaySettings = (settings: DisplaySettings) =>
  settings.textSize === 'md' && !settings.colorBlind && !settings.highContrast && !settings.stillDrawings;

export function readDisplaySettings(): DisplaySettings {
  if (typeof window === 'undefined') return DEFAULT_DISPLAY_SETTINGS;
  try {
    const stored = parseDisplaySettings(JSON.parse(window.localStorage.getItem(DISPLAY_SETTINGS_STORAGE_KEY) || 'null'));
    if (stored) return stored;
  } catch {
    // Storage blocked (some private modes): fall back to the cookie
  }
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
  if (match) {
    try {
      return decodeCookie(decodeURIComponent(match[1])) ?? DEFAULT_DISPLAY_SETTINGS;
    } catch {
      // Unreadable cookie: use the defaults
    }
  }
  return DEFAULT_DISPLAY_SETTINGS;
}

/** Sets the attributes the stylesheet keys off (see "Display settings" in globals.css) */
export function applyDisplaySettings(settings: DisplaySettings) {
  const root = document.documentElement;
  if (settings.textSize === 'md') root.removeAttribute('data-text-size');
  else root.setAttribute('data-text-size', settings.textSize);
  if (settings.colorBlind) root.setAttribute('data-palette', 'cvd');
  else root.removeAttribute('data-palette');
  if (settings.highContrast) root.setAttribute('data-contrast', 'high');
  else root.removeAttribute('data-contrast');
  if (settings.stillDrawings) root.setAttribute('data-motion', 'off');
  else root.removeAttribute('data-motion');
}

export function saveDisplaySettings(settings: DisplaySettings) {
  applyDisplaySettings(settings);
  try {
    window.localStorage.setItem(DISPLAY_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage blocked: the cookie still keeps the choice
  }
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(encodeCookie(settings))}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  fetch(PERSIST_URL, { method: 'POST', keepalive: true }).catch(() => {
    // Offline: the script-written cookie and localStorage still keep the choice
  });
}

/**
 * Runs in <head> before the first paint. It applies the saved settings to <html>, and writes the
 * cookie again only if it is missing or out of step (rewriting it on every visit would turn the
 * server's long-lived cookie back into a script cookie, which Safari keeps for seven days).
 * It must stay self-contained, because it runs before any of the site's JavaScript.
 */
export const DISPLAY_SETTINGS_SCRIPT = `(function(){try{
var sizes=${JSON.stringify(TEXT_SIZES.map(size => size.value))};
var s=null;
try{s=JSON.parse(localStorage.getItem(${JSON.stringify(DISPLAY_SETTINGS_STORAGE_KEY)})||'null');}catch(e){}
var m=document.cookie.match(/(?:^|; )${COOKIE_NAME}=([^;]*)/),c=m?decodeURIComponent(m[1]):'';
if(!s||typeof s!=='object'){if(c){var p=c.split('.');s={textSize:p[0],colorBlind:p[1]==='1',highContrast:p[2]==='1',stillDrawings:p[3]==='1'};}}
if(!s||typeof s!=='object')return;
var t=sizes.indexOf(s.textSize)>-1?s.textSize:'md',cb=s.colorBlind===true,hc=s.highContrast===true,sd=s.stillDrawings===true;
var r=document.documentElement;
if(t!=='md')r.setAttribute('data-text-size',t);
if(cb)r.setAttribute('data-palette','cvd');
if(hc)r.setAttribute('data-contrast','high');
if(sd)r.setAttribute('data-motion','off');
var v=t+'.'+(cb?1:0)+'.'+(hc?1:0)+'.'+(sd?1:0);
if(v!==c){document.cookie='${COOKIE_NAME}='+encodeURIComponent(v)+'; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax';
try{fetch('${PERSIST_URL}',{method:'POST',keepalive:true}).catch(function(){});}catch(e){}}
}catch(e){}})();`;
