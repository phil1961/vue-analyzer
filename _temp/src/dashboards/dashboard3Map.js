/* -----------------------------------------
   File: src/dashboards/dashboard3Map.js
   App Version: 1.2.0 | File Version: 1.4.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Dashboard 3 — Inventory & Warehouse Operations

export const dashboardLabel = 'Inventory'
export const dashboardIcon  = '/assets/icon-inventory.svg'

export const cacheUrl = '/data/dashboard3Cache.json'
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
  txn_date:      { label: 'Date',         role: 'date',    filterType: 'daterange' },
  warehouse:     { filterType: 'multiselect' },
  product_line:  { filterType: 'multiselect' },
  sku:           { label: 'SKU',          filterType: 'dynamic-multiselect' },
  supplier:      { filterType: 'dynamic-multiselect' },
  channel:       { filterType: 'multiselect' },
  condition:     { tableVisible: false,   filterType: 'multiselect' },
  units_in:      { role: 'measure', filterable: false },
  units_out:     { role: 'measure', filterable: false },
  units_damaged: { label: 'Damaged',      role: 'measure', filterable: false },
  unit_cost:     { role: 'measure', filterable: false },
  unit_price:    { role: 'measure', filterable: false },
  _total:        { label: 'Total',        role: 'total',   tableVisible: false }
}
