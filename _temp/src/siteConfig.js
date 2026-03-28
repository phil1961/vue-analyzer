/* -----------------------------------------
   File: src/siteConfig.js
   App Version: 1.2.0 | File Version: 1.2.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Site-wide configuration — edit values here to customize the app.

import * as docsConfig from '../docs/config.js'
import * as config1 from './dashboards/dashboard1Map.js'
import * as config2 from './dashboards/dashboard2Map.js'
import * as config3 from './dashboards/dashboard3Map.js'
import * as config4 from './dashboards/dashboard4Map.js'

export const docs = {
  key:      'docs',
  label:    docsConfig.docsLabel,
  icon:     docsConfig.docsIcon,
  pages:    docsConfig.docPages,
  default:  docsConfig.defaultDoc
}

export const dashboards = [
  { key: 'dashboard1', label: config1.dashboardLabel, icon: config1.dashboardIcon, config: config1 },
  { key: 'dashboard2', label: config2.dashboardLabel, icon: config2.dashboardIcon, config: config2 },
  { key: 'dashboard3', label: config3.dashboardLabel, icon: config3.dashboardIcon, config: config3 },
  { key: 'dashboard4', label: config4.dashboardLabel, icon: config4.dashboardIcon, config: config4 }
]

export const siteConfig = {

  // --- Theme ---
  // 'light' or 'dark' — or add your own in src/themes.js
  theme: 'light',

  // --- Features ---
  showDocumentation: true,          // show Documentation tab in nav
  docsDir:           'docs',        // directory where documentation lives (relative to project root)
  showAuth:          true,          // enable authentication check + user badge

  // --- Branding ---
  siteTitle:    'Analytics',
  siteImage:    '/assets/analytics-logo.svg',  // image path shown next to title (leave empty for none)
  siteIcon:     '',                  // PrimeIcon class, e.g. 'pi pi-chart-bar' (leave empty for none)

  // --- Table ---
  tableRowsDefault:   15,                       // initial rows per page
  tableRowsOptions:   [10, 15, 25, 50, 100],    // page-size dropdown choices

  // --- Chart ---
  chartFontFamily: "'Inter', 'Segoe UI', sans-serif",
  chartFontSize:    12,
  chartHeight:      200,               // px

  // --- Colors ---
  chartColors: ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6'],

  // --- Authentication ---
  // authMockResult: 'success' | 'denied' | 'error'
  //   success — simulates a valid 200 with user data
  //   denied  — simulates a 200 with empty/invalid body (failed 200)
  //   error   — simulates a non-200 HTTP response
  authMockResult:    'success',
  // authMockResult:    'error',
  // authMockResult:    'denied',

  // Mock user returned on success
  authMockUser: {
    name: 'Jane Smith',
    team: 'Data Engineering',
    org:  'Acme Corporation'
  },

  // Auth endpoint (used when mock is replaced with real auth)
  authUrl: 'https://localhost:8443/v1/auth/verify',

  // Contact info shown on access denied page
  authContactName:  'IT Help Desk',
  authContactEmail: 'helpdesk@company.com',
  authContactPhone: '555-123-4567'
}
