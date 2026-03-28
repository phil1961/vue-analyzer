/* -----------------------------------------
   File: src/dashboards/dashboard4Map.js
   App Version: 1.2.0 | File Version: 1.4.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Dashboard 4 — GSUB Activity Report

export const dashboardLabel = 'GSUB Activity Report'
export const dashboardIcon  = '/assets/icon-gsub.svg'

export const cacheUrl = '/data/dashboard4Cache.csv'
export const apiUrl   = 'https://localhost:8443/v1/inventory?page_size=25000'

export const autoLoad        = true

export const showKpiCards    = true
export const showChart       = true
export const showTable       = true
export const showTableTotals = true

export const kpiLabels = {
  totalRecords: 'Transactions',
  grandTotal:   'Total Units Moved',
  avgPerRecord: 'Avg Units / Txn',
  topMeasure:   'Highest Volume'
}

export const fieldMap = {
  mdate:       { label: 'Date',       role: 'date',    filterType: 'daterange' },
  agency_cars: { label: 'Agency CAR', filterable: false },
  agency:      { filterType: 'dynamic-multiselect' },
  gsub:        { label: 'GSUB',       filterType: 'dynamic-multiselect' },
  new:         { role: 'measure', filterable: false },
  open:        { role: 'measure', filterable: false },
  close:       { role: 'measure', filterable: false },
  print:       { role: 'measure', filterable: false },
  unknown:     { role: 'measure', filterable: false, tableVisible: false },
  _total:      { label: 'Total',      role: 'total' }
}
