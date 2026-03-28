/* -----------------------------------------
   File: src/dataLoader.js
   App Version: 1.2.0 | File Version: 1.1.0
   Last Modified: 2026-03-27
   ----------------------------------------- */
// Shared data loader — fetches a URL and parses as JSON or CSV
// based on file extension.  CSV files are auto-typed: fields that
// look numeric become numbers, everything else stays a string.
// Date fields (identified via fieldMap role:'date') are auto-detected
// and normalized to ISO YYYY-MM-DD format.

/**
 * Parse a CSV string into an array of objects.
 * Handles quoted fields (including embedded commas and newlines).
 */
function parseCsv(text) {
  const lines = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        current += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        current += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === '\n' || (ch === '\r' && text[i + 1] === '\n')) {
        lines.push(current)
        current = ''
        if (ch === '\r') i++
      } else {
        current += ch
      }
    }
  }
  if (current.length) lines.push(current)

  if (lines.length < 2) return []

  const headers = splitRow(lines[0])
  const records = []

  for (let i = 1; i < lines.length; i++) {
    const vals = splitRow(lines[i])
    if (vals.length === 0 || (vals.length === 1 && vals[0] === '')) continue
    const row = {}
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = autoType(vals[j] ?? '')
    }
    records.push(row)
  }
  return records
}

function splitRow(line) {
  const fields = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        current += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        fields.push(current.trim())
        current = ''
      } else {
        current += ch
      }
    }
  }
  fields.push(current.trim())
  return fields
}

function autoType(val) {
  if (val === '') return val
  const num = Number(val)
  if (!isNaN(num) && val !== '') return num
  return val
}

/**
 * Lowercase all keys in every record so sourceField matching is
 * case-insensitive.  Preserves values as-is.
 */
function lowercaseKeys(records) {
  return records.map(r => {
    const out = {}
    for (const k of Object.keys(r)) out[k.toLowerCase()] = r[k]
    return out
  })
}

/**
 * Ensure every record has an `id` field.
 * If the source data doesn't include one, assign a sequential integer.
 */
function ensureIds(records) {
  if (!records.length || records[0].id != null) return records
  return records.map((r, i) => ({ id: i + 1, ...r }))
}

// ── Date normalization ──────────────────────────────────────────

const MONTH_NAMES = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
}

/**
 * Try to parse a single value into ISO YYYY-MM-DD.
 * Supported inputs:
 *   2024-01-15          ISO
 *   2024/01/15          ISO with slashes
 *   01/15/2024          US  (MM/DD/YYYY)
 *   01-15-2024          US  (MM-DD-YYYY)
 *   15/01/2024          EU  (DD/MM/YYYY) — only when day > 12
 *   15-01-2024          EU  (DD-MM-YYYY) — only when day > 12
 *   Jan 15, 2024        Mon DD, YYYY
 *   15 Jan 2024         DD Mon YYYY
 *   January 15, 2024    Full month name
 *   1705276800          Unix timestamp (seconds, 10 digits)
 *   1705276800000       Unix timestamp (milliseconds, 13 digits)
 * Returns the ISO string, or the original value if unparseable.
 */
function toIsoDate(val) {
  if (val == null || val === '') return val

  const s = String(val).trim()

  // Already ISO: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/)
  if (isoMatch) {
    return `${isoMatch[1]}-${pad(isoMatch[2])}-${pad(isoMatch[3])}`
  }

  // Named month:  "Jan 15, 2024" / "January 15 2024" / "15 Jan 2024"
  const namedMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/)       // DD Mon YYYY
    || s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/)                   // Mon DD, YYYY
  if (namedMatch) {
    const parts = namedMatch.slice(1)
    let day, monthStr, year
    if (/^\d+$/.test(parts[0])) {
      // DD Mon YYYY
      day = parts[0]; monthStr = parts[1]; year = parts[2]
    } else {
      // Mon DD YYYY
      monthStr = parts[0]; day = parts[1]; year = parts[2]
    }
    const mm = MONTH_NAMES[monthStr.substring(0, 3).toLowerCase()]
    if (mm) return `${year}-${mm}-${pad(day)}`
  }

  // Numeric with separators:  MM/DD/YYYY or DD/MM/YYYY
  const numMatch = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (numMatch) {
    const a = parseInt(numMatch[1], 10)
    const b = parseInt(numMatch[2], 10)
    const year = numMatch[3]
    // If first part > 12 it must be a day (EU format)
    if (a > 12) return `${year}-${pad(b)}-${pad(a)}`
    // Otherwise assume US: MM/DD/YYYY
    return `${year}-${pad(a)}-${pad(b)}`
  }

  // Unix timestamp (seconds = 10 digits, milliseconds = 13 digits)
  if (/^\d{10}$/.test(s)) {
    return new Date(parseInt(s, 10) * 1000).toISOString().split('T')[0]
  }
  if (/^\d{13}$/.test(s)) {
    return new Date(parseInt(s, 10)).toISOString().split('T')[0]
  }

  // Fallback: let the JS Date constructor try
  const d = new Date(s)
  if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]

  return val  // unparseable — return as-is
}

function pad(n) {
  return String(n).padStart(2, '0')
}

/**
 * Normalize all date-role fields in a record set to ISO YYYY-MM-DD.
 * @param {Array} records
 * @param {Object} fieldMap — optional; if provided, only fields with
 *   type:'date' are normalized.  Without it, no normalization occurs.
 */
function normalizeDates(records, fieldMap) {
  if (!fieldMap || !records.length) return records

  // Collect sourceField names for date-typed fields
  const dateSourceFields = Object.values(fieldMap)
    .filter(f => f.type === 'date')
    .map(f => f.sourceField)

  if (!dateSourceFields.length) return records

  for (const record of records) {
    for (const sf of dateSourceFields) {
      if (record[sf] != null) {
        record[sf] = toIsoDate(record[sf])
      }
    }
  }
  return records
}

/**
 * If a total-role field exists in the fieldMap, ensure every record
 * has a value for it.  If the source data already supplies it, keep it.
 * Otherwise compute it as the sum of all measure-role fields.
 */
function ensureTotals(records, fieldMap) {
  if (!fieldMap || !records.length) return records

  const totalField = Object.values(fieldMap).find(f => f.role === 'total')
  if (!totalField) return records

  const totalSrc = totalField.sourceField
  const measureSrcs = Object.values(fieldMap)
    .filter(f => f.role === 'measure')
    .map(f => f.sourceField)

  if (!measureSrcs.length) return records

  // Check first record — if total is already present and numeric, leave all as-is
  if (records[0][totalSrc] != null && records[0][totalSrc] !== '') return records

  for (const record of records) {
    record[totalSrc] = measureSrcs.reduce((sum, sf) => sum + (Number(record[sf]) || 0), 0)
  }
  return records
}

// ── Public API ──────────────────────────────────────────────────

/**
 * Fetch a URL and return { records, cachedAt }.
 * Detects format from file extension (.csv vs .json).
 * Guarantees every record has an `id` field.
 * Normalizes date fields to ISO when fieldMap is provided.
 *
 * @param {string} url
 * @param {Object} [fieldMap] — pass the dashboard's fieldMap to
 *   enable date normalization.
 */
export async function loadData(url, fieldMap) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} responded with ${response.status}`)

  const isCsv = url.toLowerCase().endsWith('.csv')
  let records, cachedAt = null

  if (isCsv) {
    const text = await response.text()
    records = parseCsv(text)
  } else {
    const json = await response.json()
    records  = json.records ?? json
    cachedAt = json.cachedAt ?? null
  }

  records = lowercaseKeys(records)
  records = ensureIds(records)
  normalizeDates(records, fieldMap)
  ensureTotals(records, fieldMap)

  return { records, cachedAt }
}
