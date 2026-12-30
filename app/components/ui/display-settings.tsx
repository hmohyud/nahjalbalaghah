'use client';
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Settings, X, RotateCcw } from 'lucide-react';
import {
  TEXT_SIZES,
  DEFAULT_DISPLAY_SETTINGS,
  DISPLAY_SETTINGS_STORAGE_KEY,
  applyDisplaySettings,
  isDefaultDisplaySettings,
  readDisplaySettings,
  saveDisplaySettings,
  type DisplaySettings,
} from '@/app/utils/display-settings';

/** One setting that is on or off */
function SwitchRow({ title, description, on, onToggle }: { title: string; description: string; on: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <div className="display-settings__section display-settings__row">
      <div className="display-settings__row-text">
        <p id={`${id}title`} className="display-settings__row-title">{title}</p>
        <p id={`${id}desc`} className="display-settings__row-desc">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}title`}
        aria-describedby={`${id}desc`}
        className="display-settings__switch"
        onClick={onToggle}
      >
        <span className="display-settings__switch-thumb" />
      </button>
    </div>
  );
}

/** The header's gear: text size, a colour-blind friendly palette, high contrast and still drawings, saved on this device */
export default function DisplaySettingsMenu() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<DisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const panelId = `${id}panel`;

  // The layout's script applies the saved settings before the first paint. They are applied again here,
  // also before paint, because React clears the attributes on <html> if it has to render the whole page
  // afresh (after a hydration error). Changes made in another tab follow here too.
  useLayoutEffect(() => {
    const saved = readDisplaySettings();
    applyDisplaySettings(saved);
    setSettings(saved);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== DISPLAY_SETTINGS_STORAGE_KEY) return;
      const next = readDisplaySettings();
      applyDisplaySettings(next);
      setSettings(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Focus moves into the panel when it opens; Escape or a click elsewhere closes it
  useEffect(() => {
    if (!open) return;
    // Start on the current text size, the first setting
    requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>('input:checked') ?? panel?.querySelector<HTMLElement>('button'))?.focus();
    });
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    // Tabbing out of the panel closes it
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (next && rootRef.current && !rootRef.current.contains(next)) setOpen(false);
    };
    const root = rootRef.current;
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    root?.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      root?.removeEventListener('focusout', onFocusOut);
    };
  }, [open]);

  const update = (patch: Partial<DisplaySettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveDisplaySettings(next);
  };

  const changed = !isDefaultDisplaySettings(settings);
  const sizeIndex = TEXT_SIZES.findIndex(size => size.value === settings.textSize);

  return (
    <div ref={rootRef} className="display-settings">
      <button
        ref={buttonRef}
        type="button"
        className={`header__settings-btn ${open ? 'header__settings-btn--open' : ''}`}
        aria-label="Display settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        title="Display settings: text size, color-blind mode, high contrast and moving drawings"
        onClick={() => setOpen(o => !o)}
      >
        <Settings className="header__settings-icon" strokeWidth={1.5} aria-hidden="true" />
        {changed && <span className="header__settings-dot" aria-hidden="true" />}
      </button>

      {open && (
        <div id={panelId} ref={panelRef} className="display-settings__panel" role="dialog" aria-label="Display settings">
          <div className="display-settings__head">
            <p className="display-settings__title">Display settings</p>
            <button
              type="button"
              className="display-settings__close"
              aria-label="Close display settings"
              onClick={() => { setOpen(false); buttonRef.current?.focus(); }}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <div className="display-settings__section" role="radiogroup" aria-labelledby={`${id}size`}>
            <p id={`${id}size`} className="display-settings__label">Text size</p>
            <div className="display-settings__sizes">
              {TEXT_SIZES.map((size, index) => (
                <label
                  key={size.value}
                  className={`display-settings__size ${settings.textSize === size.value ? 'display-settings__size--active' : ''}`}
                  title={size.label}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name={`${id}text-size`}
                    value={size.value}
                    checked={settings.textSize === size.value}
                    onChange={() => update({ textSize: size.value })}
                  />
                  <span aria-hidden="true" style={{ fontSize: `${0.75 + index * 0.1875}rem` }}>A</span>
                  <span className="sr-only">{size.label}</span>
                </label>
              ))}
            </div>
            <p className="display-settings__hint" aria-hidden="true">{TEXT_SIZES[sizeIndex]?.label ?? 'Default'}</p>
          </div>

          <SwitchRow
            title="Color-blind friendly"
            description="Blue and orange in place of green and gold, so colours stay easy to tell apart."
            on={settings.colorBlind}
            onToggle={() => update({ colorBlind: !settings.colorBlind })}
          />
          <SwitchRow
            title="High contrast"
            description="Black text, stronger borders and plain white backgrounds."
            on={settings.highContrast}
            onToggle={() => update({ highContrast: !settings.highContrast })}
          />
          <SwitchRow
            title="Moving drawings"
            description="The gold drawings move gently. They stay still if your device asks for less motion."
            on={!settings.stillDrawings}
            onToggle={() => update({ stillDrawings: !settings.stillDrawings })}
          />

          <div className="display-settings__foot">
            <button
              type="button"
              className="display-settings__reset"
              disabled={!changed}
              onClick={() => {
                update(DEFAULT_DISPLAY_SETTINGS);
                // Reset disables itself, so keep focus in the panel
                requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('input:checked')?.focus());
              }}
            >
              <RotateCcw aria-hidden="true" /> Reset
            </button>
            <p className="display-settings__saved">Saved on this device</p>
          </div>
        </div>
      )}
    </div>
  );
}
