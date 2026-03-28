/* -----------------------------------------
   File: src/dashboards/dashboard1Map.js
   App Version: 1.2.0 | File Version: 1.3.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Dashboard 1 — Customers

export const dashboardLabel = 'Customers'
export const dashboardIcon  = '/assets/icon-customers.svg'

export const cacheUrl = '/data/dashboard1Cache.json'
export const apiUrl   = 'https://localhost:8443/v1/dashboard1?page_size=14000'

export const autoLoad        = false

export const showKpiCards    = true
export const showChart       = true
export const showTable       = true
export const showTableTotals = true

export const kpiLabels = {
  totalRecords: 'Total Records',
  grandTotal:   'Grand Total',
  avgPerRecord: 'Avg / Record',
  topMeasure:   'Top Measure'
}

export const fieldMap = {
  date:          { role: 'date',    filterType: 'daterange' },
  rep:           { label: 'Representative', filterType: 'multiselect' },
  region:        { filterType: 'multiselect' },
  customer:      { filterType: 'dynamic-multiselect' },
  consulting:    { role: 'measure', filterable: false },
  introduction:  { label: 'Introduction Out', role: 'measure', filterable: false },
  training:      { role: 'measure', filterable: false },
  installation:  { label: 'Unit Installation', role: 'measure', filterable: false },
  _total:        { label: 'Total',  role: 'total',   tableVisible: false }
}
