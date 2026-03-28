/* -----------------------------------------
   File: src/useTheme.js
   App Version: 1.2.0 | File Version: 1.0.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Applies theme CSS custom properties to <html>.
// Call applyTheme() once from App.vue on mount.

import * as themes from './themes.js'
import { siteConfig } from './siteConfig.js'

export function useTheme() {
  function applyTheme(name) {
    const tokens = themes[name] ?? themes.light
    const root   = document.documentElement
    for (const [prop, value] of Object.entries(tokens)) {
      root.style.setProperty(prop, value)
    }
    // Set body/page background so it doesn't flash white on dark theme
    document.body.style.background = tokens['--bg-page'] ?? ''
    document.body.style.fontFamily = tokens['--font-family'] ?? ''
  }

  function init() {
    applyTheme(siteConfig.theme ?? 'light')
  }

  return { applyTheme, init }
}
