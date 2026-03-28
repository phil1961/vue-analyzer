/* -----------------------------------------
   File: src/dashboards/dashboard2Map.js
   App Version: 1.2.0 | File Version: 1.4.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Dashboard 2 — IT Helpdesk Tickets

export const dashboardLabel = 'Helpdesk'
export const dashboardIcon  = '/assets/icon-helpdesk.svg'

export const cacheUrl = '/data/dashboard2Cache.json'
export const apiUrl   = 'https://localhost:8443/v1/helpdesk?page_size=25000'

export const autoLoad        = true

export const showKpiCards    = true
export const showChart       = true
export const showTable       = true
export const showTableTotals = true

export const kpiLabels = {
  totalRecords: 'Total Tickets',
  grandTotal:   'Total Touches',
  avgPerRecord: 'Avg Touches / Ticket',
  topMeasure:   'Busiest Metric'
}

export const fieldMap = {
  ticket_id:      { label: 'Ticket',       filterable: false },
  created_date:   { label: 'Created',      role: 'date',    filterType: 'daterange' },
  category:       { filterType: 'multiselect' },
  priority:       { filterType: 'multiselect' },
  status:         { filterType: 'multiselect' },
  department:     { filterType: 'dynamic-multiselect' },
  site:           { tableVisible: false,    filterType: 'multiselect' },
  assigned_to:    { label: 'Assigned To',   filterType: 'dynamic-multiselect' },
  response_min:   { label: 'Response Min',  role: 'measure', filterable: false },
  resolution_min: { label: 'Resolve Min',   role: 'measure', filterable: false },
  touches:        { role: 'measure', filterable: false },
  reopens:        { role: 'measure', filterable: false },
  escalations:    { role: 'measure', filterable: false },
  satisfaction:   { label: 'CSAT',          role: 'measure', filterable: false },
  _total:         { label: 'Total',         role: 'total',   tableVisible: false }
}
