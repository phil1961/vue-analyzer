/* -----------------------------------------
   File: src/themes.js
   App Version: 1.2.0 | File Version: 1.0.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Theme token definitions.  Each theme is an object of CSS custom
// property names → values.  Add new themes by adding a new export.
// Tokens are applied to :root by useTheme.js.

export const light = {
  // ── Surfaces ──
  '--bg-page':           '#f3f4f6',
  '--bg-surface':        '#ffffff',
  '--bg-surface-alt':    '#f9fafb',
  '--bg-surface-hover':  '#f1f5f9',
  '--bg-nav':            '#ffffff',
  '--bg-toolbar':        '#ffffff',
  '--bg-sidebar':        '#ffffff',
  '--bg-card':           '#ffffff',
  '--bg-code':           '#1e293b',
  '--bg-selection-banner': '#eef2ff',

  // ── Borders ──
  '--border-color':      '#e5e7eb',
  '--border-light':      '#d1d5db',
  '--border-selection':  '#c7d2fe',

  // ── Text ──
  '--text-primary':      '#111827',
  '--text-secondary':    '#374151',
  '--text-muted':        '#6b7280',
  '--text-faint':        '#9ca3af',
  '--text-inverse':      '#ffffff',
  '--text-code':         '#e2e8f0',

  // ── Accent / Brand ──
  '--color-accent':      '#6366f1',
  '--color-accent-hover':'#ede9fe',
  '--color-accent-dark': '#4338ca',

  // ── Status ──
  '--color-success':     '#22c55e',
  '--color-warning':     '#f59e0b',
  '--color-danger':      '#ef4444',
  '--color-info':        '#06b6d4',

  // ── KPI card left-border accents ──
  '--kpi-color-1':       '#6366f1',
  '--kpi-color-2':       '#22c55e',
  '--kpi-color-3':       '#f59e0b',
  '--kpi-color-4':       '#ef4444',

  // ── Buttons ──
  '--btn-bg':            '#f3f4f6',
  '--btn-border':        '#d1d5db',
  '--btn-text':          '#374151',
  '--btn-active-bg':     '#6366f1',
  '--btn-active-text':   '#ffffff',
  '--btn-active-border': '#6366f1',

  // ── User badge ──
  '--badge-bg':          '#6366f1',
  '--badge-text':        '#ffffff',

  // ── Typography ──
  '--font-family':       "'Inter', 'Segoe UI', system-ui, sans-serif",

  // ── Shadows ──
  '--shadow-card':       '0 4px 24px rgba(0,0,0,0.08)',

  // ── Radii ──
  '--radius-card':       '8px',
  '--radius-sm':         '4px',
  '--radius-round':      '50%'
}

export const dark = {
  // ── Surfaces ──
  '--bg-page':           '#0f172a',
  '--bg-surface':        '#1e293b',
  '--bg-surface-alt':    '#334155',
  '--bg-surface-hover':  '#475569',
  '--bg-nav':            '#1e293b',
  '--bg-toolbar':        '#1e293b',
  '--bg-sidebar':        '#1e293b',
  '--bg-card':           '#1e293b',
  '--bg-code':           '#0f172a',
  '--bg-selection-banner': '#312e81',

  // ── Borders ──
  '--border-color':      '#334155',
  '--border-light':      '#475569',
  '--border-selection':  '#4338ca',

  // ── Text ──
  '--text-primary':      '#f1f5f9',
  '--text-secondary':    '#e2e8f0',
  '--text-muted':        '#94a3b8',
  '--text-faint':        '#64748b',
  '--text-inverse':      '#0f172a',
  '--text-code':         '#e2e8f0',

  // ── Accent / Brand ──
  '--color-accent':      '#818cf8',
  '--color-accent-hover':'#312e81',
  '--color-accent-dark': '#a5b4fc',

  // ── Status ──
  '--color-success':     '#4ade80',
  '--color-warning':     '#fbbf24',
  '--color-danger':      '#f87171',
  '--color-info':        '#22d3ee',

  // ── KPI card left-border accents ──
  '--kpi-color-1':       '#818cf8',
  '--kpi-color-2':       '#4ade80',
  '--kpi-color-3':       '#fbbf24',
  '--kpi-color-4':       '#f87171',

  // ── Buttons ──
  '--btn-bg':            '#334155',
  '--btn-border':        '#475569',
  '--btn-text':          '#e2e8f0',
  '--btn-active-bg':     '#818cf8',
  '--btn-active-text':   '#0f172a',
  '--btn-active-border': '#818cf8',

  // ── User badge ──
  '--badge-bg':          '#818cf8',
  '--badge-text':        '#0f172a',

  // ── Typography ──
  '--font-family':       "'Inter', 'Segoe UI', system-ui, sans-serif",

  // ── Shadows ──
  '--shadow-card':       '0 4px 24px rgba(0,0,0,0.3)',

  // ── Radii ──
  '--radius-card':       '8px',
  '--radius-sm':         '4px',
  '--radius-round':      '50%'
}
