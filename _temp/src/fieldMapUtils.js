/* -----------------------------------------
   File: src/fieldMapUtils.js
   App Version: 1.2.0 | File Version: 1.1.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Shared helpers that derive lists and lookups from any fieldMap object.

const roleType = { date: 'date', measure: 'number', total: 'number' }

function titleCase(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

/**
 * Expands a simplified fieldMap into the full format expected by all consumers.
 * Key becomes sourceField; role, type, filterable, tableVisible, label get defaults.
 */
export function resolveFieldMap(raw) {
  const resolved = {}
  for (const [key, f] of Object.entries(raw)) {
    const role        = f.role        ?? 'dimension'
    const type        = f.type        ?? roleType[role] ?? 'string'
    const filterable  = f.filterable  ?? (role === 'dimension' || role === 'date')
    const tableVisible = f.tableVisible ?? true
    const label       = f.label       ?? titleCase(key)
    const sourceField = f.sourceField ?? key

    const entry = { label, sourceField, type, role, filterable, tableVisible }
    if (filterable && f.filterType) entry.filterType = f.filterType
    resolved[key] = entry
  }
  return resolved
}

export function label(fieldMap, key) {
  return fieldMap[key]?.label ?? key
}

export function measureFields(fieldMap) {
  return Object.keys(fieldMap).filter(k => fieldMap[k].role === 'measure')
}

export function tableFields(fieldMap) {
  return Object.keys(fieldMap).filter(k => fieldMap[k].tableVisible)
}

export function filterableFields(fieldMap) {
  return Object.entries(fieldMap)
    .filter(([, v]) => v.filterable)
    .map(([k, v]) => ({ key: k, ...v }))
}

export function fieldByRole(fieldMap, role) {
  const entry = Object.entries(fieldMap).find(([, v]) => v.role === role)
  return entry ? { key: entry[0], ...entry[1] } : null
}
