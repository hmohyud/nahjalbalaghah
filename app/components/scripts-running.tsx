'use client';

import { useEffect } from 'react';

/**
 * Marks <html data-scripts> once the page's scripts run, which leaves the entrance effects to them. A page without
 * the mark shows by itself, after 2s, what those effects hide (shown-anyway in globals.css). Scripts that only run
 * later than that leave the mark out, so that nothing already shown is hidden again.
 */
export default function ScriptsRunning() {
  useEffect(() => {
    if (performance.now() < 2000) document.documentElement.dataset.scripts = 'on';
  }, []);

  return null;
}
