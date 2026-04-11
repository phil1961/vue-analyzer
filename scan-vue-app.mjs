#!/usr/bin/env node
/* ─────────────────────────────────────────────
   File: scan-vue-app.mjs
   App Version: 1.0.0 | File Version: 1.5.0
   Last Modified: 2026-04-11
   ───────────────────────────────────────────── */
/**
 * scan-vue-app.mjs
 * Scans a Vue 3 / Vite project and outputs vue-analysis.json for the visualizer.
 *
 * Usage:
 *   node scan-vue-app.mjs [src-dir] [output-file]
 *
 * Defaults:
 *   src-dir     ./src
 *   output-file ./vue-analysis.json
 */

import fs   from 'node:fs'
import path from 'node:path'

const SRC_DIR = process.argv[2] || './src'
const OUTPUT  = process.argv[3] || './vue-analysis.json'

// ─── Utilities ────────────────────────────────────────────────────────────────

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory() && !['node_modules', '.git', 'dist', '__tests__'].includes(entry.name)) {
      walk(full, files)
    } else if (entry.isFile() && /\.(vue|js|mjs|ts|tsx)$/.test(entry.name)) {
      files.push(full)
    }
  }
  return files
}

/** 1-based line number for a character index inside a string */
function lineOf(content, index) {
  return content.substring(0, index).split('\n').length
}

/** Run a global regex repeatedly and collect results */
function allMatches(content, regex, map) {
  const r   = new RegExp(regex.source, regex.flags.replace(/[^gimsuy]/g, '') + (regex.flags.includes('g') ? '' : 'g'))
  const out = []
  let m
  while ((m = r.exec(content)) !== null) {
    const result = map(m, lineOf(content, m.index))
    if (result) out.push(result)
  }
  return out
}

// ─── Snippet extraction ──────────────────────────────────────────────────────

const MAX_SNIPPET_CHARS = 500

/** Strip string/template-literal contents so braces inside them don't confuse depth counting */
function stripStrings(line) {
  return line
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, '``')
}

/** Grab a short snippet (1-3 lines) for simple declarations like ref(), reactive(), inject() */
function extractSnippetSimple(lines, lineNum, contextAfter = 2) {
  if (lineNum < 1 || lineNum > lines.length) return undefined
  const start = lineNum - 1
  const end = Math.min(lines.length, start + 1 + contextAfter)
  const collected = []
  for (let i = start; i < end; i++) {
    collected.push(lines[i])
    // Stop if line looks complete (ends with a non-opening token)
    const trimmed = lines[i].trimEnd()
    if (i > start && (trimmed === '' || trimmed.endsWith(','))) break
    if (trimmed.endsWith(')') || trimmed.endsWith(');')) break
  }
  let snippet = collected.join('\n')
  if (snippet.length > MAX_SNIPPET_CHARS) snippet = snippet.substring(0, MAX_SNIPPET_CHARS) + '\n// ... (truncated)'
  return snippet
}

/** Grab a full block for items with bodies (functions, computeds, watches, hooks) using brace depth */
function extractSnippetBraceAware(lines, lineNum, maxLines = 30) {
  if (lineNum < 1 || lineNum > lines.length) return undefined
  const start = lineNum - 1
  let depth = 0, started = false
  const collected = []
  for (let i = start; i < Math.min(lines.length, start + maxLines); i++) {
    collected.push(lines[i])
    const clean = stripStrings(lines[i])
    for (const ch of clean) {
      if (ch === '{' || ch === '(') { depth++; started = true }
      else if (ch === '}' || ch === ')') depth--
    }
    if (started && depth <= 0) break
    // If no braces found after 3 lines, it's a single-expression — stop
    if (i >= start + 2 && !started) break
  }
  let snippet = collected.join('\n')
  if (snippet.length > MAX_SNIPPET_CHARS) snippet = snippet.substring(0, MAX_SNIPPET_CHARS) + '\n// ... (truncated)'
  return snippet
}

/** Attach snippet text to every item in a node that has a line number */
function attachSnippets(node, rawLines) {
  const simple = ['refs', 'reactives', 'emitCalls', 'notifyListeners',
                  'composableUsage', 'provides', 'injects', 'imports']
  const braced = ['computeds', 'watches', 'watchEffects', 'lifecycleHooks',
                  'functions', 'subscriptions', 'defineStores']

  for (const key of simple) {
    for (const item of (node[key] || [])) {
      if (item.line) item.snippet = extractSnippetSimple(rawLines, item.line)
    }
  }
  for (const key of braced) {
    for (const item of (node[key] || [])) {
      if (item.line) item.snippet = extractSnippetBraceAware(rawLines, item.line)
    }
  }
}

// ─── Vue SFC section splitter ─────────────────────────────────────────────────

function extractSections(raw) {
  // Script setup
  const ssRe    = /<script\b([^>]*\bsetup\b[^>]*)>([\s\S]*?)<\/script>/i
  const ssMatch = raw.match(ssRe)

  // Script (non-setup)
  const sRe    = /<script\b(?![^>]*\bsetup\b)[^>]*>([\s\S]*?)<\/script>/i
  const sMatch = raw.match(sRe)

  // Template
  const tRe    = /<template>([\s\S]*?)<\/template>/s
  const tMatch = raw.match(tRe)

  return {
    scriptSetup:       ssMatch ? ssMatch[2] : null,
    scriptSetupLine:   ssMatch ? lineOf(raw, ssMatch.index) : 0,
    script:            sMatch  ? sMatch[1]  : null,
    scriptLine:        sMatch  ? lineOf(raw, sMatch.index)  : 0,
    template:          tMatch  ? tMatch[1]  : null,
  }
}

// ─── Script section analyzer ──────────────────────────────────────────────────

function analyzeScript(src, lineBase) {
  if (!src) return emptyScriptResult()

  const off = lineBase   // shorthand

  return {
    imports:         scanImports(src, off),
    refs:            scanRefs(src, off),
    reactives:       scanReactives(src, off),
    computeds:       scanComputeds(src, off),
    watches:         scanWatches(src, off),
    watchEffects:    scanWatchEffects(src, off),
    lifecycleHooks:  scanLifecycleHooks(src, off),
    props:           scanProps(src),
    emits:           scanEmits(src),
    emitCalls:       scanEmitCalls(src, off),
    subscriptions:   scanSubscriptions(src, off),
    notifyListeners: scanNotifyListeners(src, off),
    composableUsage: scanComposableUsage(src, off),
    provides:        scanProvides(src, off),
    injects:         scanInjects(src, off),
    functions:       scanFunctions(src, off),
    defineStores:    scanDefineStore(src, off),
  }
}

function emptyScriptResult() {
  return {
    imports: [], refs: [], reactives: [], computeds: [],
    watches: [], watchEffects: [], lifecycleHooks: [], props: [],
    emits: [], emitCalls: [], subscriptions: [], notifyListeners: [],
    composableUsage: [], provides: [], injects: [], functions: [],
    defineStores: [],
  }
}

function mergeResults(a, b) {
  const out = {}
  for (const key of Object.keys(emptyScriptResult())) {
    out[key] = [...(a[key] ?? []), ...(b[key] ?? [])]
  }
  return out
}

// ─── Individual scanners ──────────────────────────────────────────────────────

function scanImports(src, off) {
  return allMatches(
    src,
    /^import\s+(\{[^}]+\}|\*\s+as\s+\w+|\w+)(?:\s*,\s*(\{[^}]+\}|\w+))?\s+from\s+['"]([^'"]+)['"]/m,
    (m, ln) => ({
      what: [m[1], m[2]].filter(Boolean).map(s => s.replace(/\s+/g, ' ').trim()).join(', '),
      from: m[3],
      line: ln + off,
    })
  )
}

function scanRefs(src, off) {
  return allMatches(
    src,
    /(?:const|let|var)\s+(\w+)\s*=\s*ref(?:<[^>]+>)?\s*\(([^)]*)\)/,
    (m, ln) => ({
      name:         m[1],
      initialValue: m[2].trim().substring(0, 60),
      line:         ln + off,
    })
  )
}

function scanReactives(src, off) {
  return allMatches(
    src,
    /(?:const|let|var)\s+(\w+)\s*=\s*reactive\s*\(/,
    (m, ln) => ({ name: m[1], line: ln + off })
  )
}

function scanComputeds(src, off) {
  return allMatches(
    src,
    /(?:const|let|var)\s+(\w+)\s*=\s*computed\s*\(/,
    (m, ln) => ({ name: m[1], line: ln + off })
  )
}

function scanWatches(src, off) {
  return allMatches(
    src,
    /\bwatch\s*\(\s*(\[[^\]]*\]|[^,)]+)\s*,/,
    (m, ln) => {
      const raw     = m[1].trim()
      const targets = raw.startsWith('[')
        ? raw.replace(/[\[\]\s]/g, '').split(',').filter(Boolean)
        : [raw.replace(/\(\)\s*=>\s*/, '').trim()]
      return { targets, rawSource: raw.substring(0, 80), line: ln + off }
    }
  )
}

function scanWatchEffects(src, off) {
  return allMatches(
    src,
    /\bwatchEffect\s*\(/,
    (m, ln) => ({ line: ln + off })
  )
}

function scanLifecycleHooks(src, off) {
  const HOOKS = [
    'onMounted','onBeforeMount','onUnmounted','onBeforeUnmount',
    'onUpdated','onBeforeUpdate','onActivated','onDeactivated',
    'onErrorCaptured','onRenderTracked','onRenderTriggered',
  ]
  const re = new RegExp(`\\b(${HOOKS.join('|')})\\s*\\(\\s*(async\\s*)?\\(`, 'g')
  return allMatches(
    src,
    re,
    (m, ln) => ({ hook: m[1], isAsync: !!m[2], line: ln + off })
  )
}

function scanProps(src) {
  const m = src.match(/defineProps\s*\(\s*(\{[\s\S]*?\}|\[[^\]]*\])/s)
  if (!m) return []
  const RESERVED = new Set(['type','default','required','validator'])
  return [...m[1].matchAll(/(\w+)\s*:/g)]
    .map(x => x[1])
    .filter(n => !RESERVED.has(n))
}

function scanEmits(src) {
  const m = src.match(/defineEmits\s*\(\s*(\[[^\]]*\]|\{[^}]*\})/s)
  if (!m) return []
  return [...m[1].matchAll(/['"](\w[\w-]*)['"]/g)].map(x => x[1])
}

function scanEmitCalls(src, off) {
  return allMatches(
    src,
    /\$?emit\s*\(\s*['"](\w[\w-]*)['"]/,
    (m, ln) => ({ event: m[1], line: ln + off })
  )
}

function scanSubscriptions(src, off) {
  return allMatches(
    src,
    /\bsubscribe\s*\(/,
    (m, ln) => ({ line: ln + off })
  )
}

function scanNotifyListeners(src, off) {
  return allMatches(
    src,
    /\bnotifyListeners\s*\(/,
    (m, ln) => ({ line: ln + off })
  )
}

function scanComposableUsage(src, off) {
  const BUILT_IN = new Set([
    'useState','useRouter','useRoute','useSlots','useAttrs',
    'useTemplateRef','useId','useModel','useHost',
  ])
  return allMatches(
    src,
    /\b(use[A-Z]\w*)\s*\(/,
    (m, ln) => BUILT_IN.has(m[1]) ? null : ({ name: m[1], line: ln + off })
  )
}

function scanProvides(src, off) {
  return allMatches(
    src,
    /\bprovide\s*\(\s*['"]([^'"]+)['"]/,
    (m, ln) => ({ key: m[1], line: ln + off })
  )
}

function scanInjects(src, off) {
  return allMatches(
    src,
    /\binject\s*\(\s*['"]([^'"]+)['"]/,
    (m, ln) => ({ key: m[1], line: ln + off })
  )
}

function scanFunctions(src, off) {
  const results = []

  // const/let fn = (async) () => ...  or  = async function ...
  allMatches(
    src,
    /(?:const|let|var)\s+(\w+)\s*=\s*(async\s*)?(?:function\b|\([^)]*\)\s*=>|[^=()]+=>)/,
    (m, ln) => {
      results.push({ name: m[1], isAsync: !!m[2], line: ln + off })
      return null  // we add manually
    }
  )

  // function declarations
  allMatches(
    src,
    /^(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/m,
    (m, ln) => {
      results.push({
        name:    m[1],
        isAsync: src.substring(m.index, m.index + 15).includes('async'),
        line:    ln + off,
      })
      return null
    }
  )

  // Deduplicate by name + line
  const seen = new Set()
  return results.filter(f => {
    const k = `${f.name}:${f.line}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

function scanDefineStore(src, off) {
  return allMatches(
    src,
    /\bdefineStore\s*\(\s*['"]([^'"]+)['"]/,
    (m, ln) => ({ storeId: m[1], line: ln + off })
  )
}

// ─── Template analyzer ────────────────────────────────────────────────────────

const NATIVE_TAGS = new Set([
  'div','span','p','a','br','hr','img','input','button','form','label',
  'select','option','textarea','ul','ol','li','table','thead','tbody',
  'tr','td','th','h1','h2','h3','h4','h5','h6','nav','main','section',
  'article','aside','header','footer','template','transition','slot',
  'keep-alive','teleport','suspense','fragment','router-link','router-view',
])

function analyzeTemplate(tmpl) {
  if (!tmpl) return { components: [], propFunctions: [], vModels: [], events: [], templateRefs: [] }

  const components = new Set()
  allMatches(tmpl, /<([A-Z]\w*|[a-z]+-[a-z][\w-]*)[\s\/>]/,
    (m) => { if (!NATIVE_TAGS.has(m[1].toLowerCase())) components.add(m[1]); return null })

  const propFunctions = allMatches(tmpl, /:([\w-]+)="(\w+)"/,
    (m) => ({ prop: m[1], value: m[2] }))

  const vModels = allMatches(tmpl, /v-model(?::\w+)?\s*=\s*["']([^"']+)["']/,
    (m) => m[1])

  const events = allMatches(tmpl, /@([\w:-]+)\s*=\s*["']([^"']+)["']/,
    (m) => ({ event: m[1], handler: m[2] }))

  const templateRefs = allMatches(tmpl, /ref="(\w+)"/,
    (m) => m[1])

  return {
    components:    [...components],
    propFunctions,
    vModels,
    events,
    templateRefs,
  }
}

// ─── File classifier ──────────────────────────────────────────────────────────

function classifyFile(p) {
  const norm = p.replace(/\\/g, '/')
  if (/\/views\//.test(norm))        return 'view'
  if (/\/composables\//.test(norm))  return 'composable'
  if (/\/services\//.test(norm))     return 'service'
  if (/\/stores?\//.test(norm))      return 'store'
  if (/\/router\//.test(norm))       return 'router'
  if (/\/layouts?\//.test(norm))     return 'layout'
  if (/main\.(js|mjs|ts)$/.test(norm)) return 'main'
  if (/\/components?\//.test(norm))  return 'component'
  return 'other'
}

// ─── Content-based classifier (refines 'other' using extracted data) ─────────

function classifyByContent(node) {
  // Pinia store detection takes priority — even over path-based classification
  if ((node.defineStores?.length ?? 0) > 0) return 'store'

  if (node.type !== 'other') return node.type

  const ext   = path.extname(node.path)
  const isVue = ext === '.vue'
  const isJs  = ['.js', '.mjs', '.ts', '.tsx'].includes(ext)

  // Any .vue file not already classified by path → component
  if (isVue) return 'component'

  if (isJs) {
    // Composable: use* naming + Vue reactivity or composable-shaped export
    const hasUsePrefix = /^use[A-Z]/.test(node.name)
    const hasUseFn     = (node.functions ?? []).some(f => /^use[A-Z]/.test(f.name))
    const hasRefs      = (node.refs?.length ?? 0) > 0
    const hasReactives = (node.reactives?.length ?? 0) > 0
    if ((hasUsePrefix || hasUseFn) && (hasRefs || hasReactives || hasUseFn)) {
      return 'composable'
    }

    // Config/data: no functions, no reactivity — pure exported data
    const noFns   = (node.functions?.length ?? 0) === 0
    const noState = !hasRefs && !hasReactives
      && (node.computeds?.length ?? 0) === 0
      && (node.watches?.length ?? 0) === 0
      && (node.watchEffects?.length ?? 0) === 0
      && (node.lifecycleHooks?.length ?? 0) === 0
    if (noFns && noState) return 'config'

    // Service/utility: functions but no Vue reactive state
    if (!hasRefs && !hasReactives
      && (node.computeds?.length ?? 0) === 0
      && (node.lifecycleHooks?.length ?? 0) === 0) {
      return 'service'
    }
  }

  return 'other'
}

// ─── Orphaned code detection (intra-file) ────────────────────────────────────

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function countOccurrences(content, name) {
  if (!name || name.length < 2) return Infinity  // skip tiny names to avoid noise
  const re = new RegExp('\\b' + escapeRegex(name) + '\\b', 'g')
  return (content.match(re) || []).length
}

/** Extract individual identifier names from an import `what` string */
function parseImportNames(what) {
  const names = []
  // Remove braces and split
  const cleaned = what.replace(/[{}]/g, ',')
  for (const part of cleaned.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    // Handle "foo as bar" — the local name is bar
    const asMatch = trimmed.match(/\w+\s+as\s+(\w+)/)
    if (asMatch) { names.push(asMatch[1]); continue }
    // Handle "* as ns"
    const starMatch = trimmed.match(/\*\s+as\s+(\w+)/)
    if (starMatch) { names.push(starMatch[1]); continue }
    // Plain identifier
    const plain = trimmed.match(/^(\w+)$/)
    if (plain) names.push(plain[1])
  }
  return names
}

function detectIntraFileOrphans(node, raw) {
  const orphans = []

  // ── Unused refs ──
  for (const r of (node.refs || [])) {
    if (countOccurrences(raw, r.name) <= 1) {
      orphans.push({ type: 'ref', name: r.name, line: r.line,
        reason: 'never referenced in script or template' })
    }
  }

  // ── Unused computeds ──
  for (const c of (node.computeds || [])) {
    if (countOccurrences(raw, c.name) <= 1) {
      orphans.push({ type: 'computed', name: c.name, line: c.line,
        reason: 'never referenced in script or template' })
    }
  }

  // ── Unused reactives ──
  for (const r of (node.reactives || [])) {
    if (countOccurrences(raw, r.name) <= 1) {
      orphans.push({ type: 'reactive', name: r.name, line: r.line,
        reason: 'never referenced in script or template' })
    }
  }

  // ── Unused functions ──
  for (const f of (node.functions || [])) {
    const count = countOccurrences(raw, f.name)
    if (count <= 1) {
      // Skip if the function is exported (used externally)
      const exportRe = new RegExp('\\bexport\\b[^\\n]*\\b' + escapeRegex(f.name) + '\\b')
      if (exportRe.test(raw)) continue
      // Skip if the function appears in a return statement (exposed from composable/setup)
      const returnRe = new RegExp('\\breturn\\b[^}]*\\b' + escapeRegex(f.name) + '\\b', 's')
      if (returnRe.test(raw)) continue
      orphans.push({ type: 'function', name: f.name, line: f.line,
        reason: 'never called in script or template' })
    }
  }

  // ── Unused imports ──
  for (const imp of (node.imports || [])) {
    const names = parseImportNames(imp.what)
    for (const name of names) {
      if (countOccurrences(raw, name) <= 1) {
        orphans.push({ type: 'import', name, line: imp.line,
          reason: `imported from '${imp.from}' but never used` })
      }
    }
  }

  // ── Emits defined but never emitted ──
  const emittedEvents = new Set((node.emitCalls || []).map(e => e.event))
  for (const emitName of (node.emits || [])) {
    if (!emittedEvents.has(emitName)) {
      orphans.push({ type: 'emit', name: emitName, line: null,
        reason: 'defined in defineEmits but never emit()\'d' })
    }
  }

  return orphans
}

// ─── Orphaned code detection (cross-file) ────────────────────────────────────

function detectCrossFileOrphans(nodes) {
  // Collect all inject keys across the project
  const allInjectKeys = new Set()
  for (const n of nodes) {
    for (const inj of (n.injects || [])) allInjectKeys.add(inj.key)
  }

  // Collect all prop names passed in templates across the project
  const allPassedProps = new Set()
  for (const n of nodes) {
    // From template propFunctions: :propName="..."
    for (const pf of (n.template?.propFunctions || [])) {
      allPassedProps.add(pf.prop)
      // kebab → camel
      allPassedProps.add(pf.prop.replace(/-(\w)/g, (_, c) => c.toUpperCase()))
    }
    // From template vModels
    for (const vm of (n.template?.vModels || [])) {
      allPassedProps.add('modelValue')
    }
    // From template events — these correspond to emits, not props
  }

  // Also scan raw templates for static prop patterns: propName="..." (non-bound)
  for (const n of nodes) {
    if (n._rawTemplate) {
      const re = /\b([\w-]+)\s*=\s*["'][^"']*["']/g
      let m
      while ((m = re.exec(n._rawTemplate)) !== null) {
        const prop = m[1]
        allPassedProps.add(prop)
        allPassedProps.add(prop.replace(/-(\w)/g, (_, c) => c.toUpperCase()))
      }
    }
  }

  for (const n of nodes) {
    // ── Provides that nothing injects ──
    for (const p of (n.provides || [])) {
      if (!allInjectKeys.has(p.key)) {
        n.orphanedCode.push({ type: 'provide', name: p.key, line: p.line,
          reason: 'no file injects this key' })
      }
    }

    // ── Props never passed by any parent ──
    for (const propName of (n.props || [])) {
      if (!allPassedProps.has(propName)) {
        // Convert to kebab and check that too
        const kebab = propName.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
        if (!allPassedProps.has(kebab)) {
          n.orphanedCode.push({ type: 'prop', name: propName, line: null,
            reason: 'no parent appears to pass this prop' })
        }
      }
    }
  }
}

// ─── Reactivity score (drives node size) ─────────────────────────────────────

function reactivityScore(node) {
  return (
    (node.refs?.length            ?? 0) * 2 +
    (node.reactives?.length       ?? 0) * 2 +
    (node.computeds?.length       ?? 0) * 2 +
    (node.watches?.length         ?? 0) * 3 +
    (node.watchEffects?.length    ?? 0) * 3 +
    (node.lifecycleHooks?.length  ?? 0) * 1 +
    (node.subscriptions?.length   ?? 0) * 4 +
    (node.notifyListeners?.length ?? 0) * 4 +
    (node.emitCalls?.length       ?? 0) * 1
  )
}

// ─── Scan one file ────────────────────────────────────────────────────────────

function scanFile(filePath) {
  const raw   = fs.readFileSync(filePath, 'utf8')
  const ext   = path.extname(filePath)
  const type  = classifyFile(filePath)
  const name  = path.basename(filePath, ext)
  const id    = filePath.replace(/\\/g, '/')

  let script = emptyScriptResult()
  let tmpl   = { components: [], propFunctions: [], vModels: [], events: [], templateRefs: [] }

  // Line / char counts
  const totalLines    = raw.split('\n').length
  const charCount     = raw.length

  let scriptLines   = 0
  let templateLines = 0

  if (ext === '.vue') {
    const { scriptSetup, scriptSetupLine, script: s, scriptLine, template } = extractSections(raw)
    const ssResult = analyzeScript(scriptSetup, scriptSetupLine)
    const sResult  = analyzeScript(s, scriptLine)
    script = mergeResults(ssResult, sResult)
    tmpl   = analyzeTemplate(template)

    // Also scan template for emit() calls (e.g. @click="emit('foo')")
    if (template) {
      const templateEmits = scanEmitCalls(template, 0)
      // Deduplicate against script-found emits
      const seen = new Set(script.emitCalls.map(e => e.event))
      for (const te of templateEmits) {
        if (!seen.has(te.event)) { script.emitCalls.push(te); seen.add(te.event) }
      }
    }

    // Count lines in each section (non-null only)
    if (scriptSetup) scriptLines += scriptSetup.split('\n').length
    if (s)           scriptLines += s.split('\n').length
    if (template)    templateLines = template.split('\n').length
  } else {
    script = analyzeScript(raw, 0)
    scriptLines = totalLines
  }

  const functionCount = script.functions?.length ?? 0

  const node = {
    id, path: id, name, type, ...script, template: tmpl,
    meta: {
      lineCount:     totalLines,
      scriptLines,
      templateLines,
      functionCount,
      charCount,
    }
  }
  node.type = classifyByContent(node)
  node.reactivityScore = reactivityScore(node)
  node.orphanedCode = detectIntraFileOrphans(node, raw)

  // Attach source snippets for visualizer code-peek feature
  const rawLines = raw.split('\n')
  attachSnippets(node, rawLines)

  // Stash raw template for cross-file prop detection (stripped before output)
  if (ext === '.vue') {
    const tRe = /<template>([\s\S]*?)<\/template>/s
    const tMatch = raw.match(tRe)
    node._rawTemplate = tMatch ? tMatch[1] : null
  }

  return node
}

// ─── Path alias detection ────────────────────────────────────────────────────

function detectAliases(rootDir) {
  const aliases = {}  // e.g. { '@': './src', '~': './src' }

  // Try vite.config.js / vite.config.ts / vite.config.mjs
  for (const name of ['vite.config.js', 'vite.config.ts', 'vite.config.mjs']) {
    const fp = path.join(rootDir, name)
    if (fs.existsSync(fp)) {
      const src = fs.readFileSync(fp, 'utf8')
      // Match patterns like:  '@': resolve(..., 'src')  or  '@': path.resolve(..., 'src')
      const re = /['"](@|~|@\/?)['"]:\s*(?:resolve|path\.resolve)\s*\([^)]*['"]([^'"]+)['"]\s*\)/g
      let m
      while ((m = re.exec(src)) !== null) {
        const alias = m[1].replace(/\/$/, '')  // normalize '@/' → '@'
        const target = m[2]
        aliases[alias] = './' + target.replace(/^\.\//, '')
      }
      // Also match simple string alias:  '@': './src'
      const re2 = /['"](@|~|@\/?)['"]:\s*['"](\.[^'"]+)['"]/g
      while ((m = re2.exec(src)) !== null) {
        const alias = m[1].replace(/\/$/, '')
        aliases[alias] = m[2]
      }
      break
    }
  }

  // Try tsconfig.json / jsconfig.json paths
  for (const name of ['tsconfig.json', 'jsconfig.json']) {
    const fp = path.join(rootDir, name)
    if (fs.existsSync(fp)) {
      try {
        // Strip comments (// and /* */) for JSON parsing
        const raw = fs.readFileSync(fp, 'utf8')
          .replace(/\/\/.*$/gm, '')
          .replace(/\/\*[\s\S]*?\*\//g, '')
        const cfg  = JSON.parse(raw)
        const base = cfg.compilerOptions?.baseUrl || '.'
        const paths = cfg.compilerOptions?.paths || {}
        for (const [pattern, targets] of Object.entries(paths)) {
          // pattern like "@/*" → alias "@", target like ["src/*"]
          const alias  = pattern.replace(/\/?\*$/, '')
          const target = (targets[0] || '').replace(/\/?\*$/, '')
          if (alias && target) {
            aliases[alias] = './' + path.posix.join(base, target).replace(/^\.\//, '')
          }
        }
      } catch (_) { /* malformed config — skip */ }
      break
    }
  }

  // Default fallback: if no aliases found but SRC_DIR exists, map @ → SRC_DIR
  if (!aliases['@'] && fs.existsSync(SRC_DIR)) {
    aliases['@'] = SRC_DIR
  }

  return aliases
}

// ─── Edge builder ─────────────────────────────────────────────────────────────

function buildEdges(nodes, aliases) {
  const byName  = Object.fromEntries(nodes.map(n => [n.name, n]))
  const byPath  = Object.fromEntries(nodes.map(n => [n.path, n]))
  const edges   = []

  function resolveImport(fromPath, importPath) {
    let resolved = null

    if (importPath.startsWith('.')) {
      // Relative import
      const base = path.dirname(fromPath).replace(/\\/g, '/')
      const rel  = path.posix.join(base, importPath)
      for (const ext of ['', '.vue', '.js', '.mjs', '.ts', '.tsx']) {
        if (byPath[rel + ext]) { resolved = byPath[rel + ext]; break }
      }
      // Try /index.* if bare directory
      if (!resolved) {
        for (const ext of ['/index.vue', '/index.js', '/index.ts', '/index.mjs']) {
          if (byPath[rel + ext]) { resolved = byPath[rel + ext]; break }
        }
      }
    } else {
      // Try alias resolution
      for (const [alias, target] of Object.entries(aliases)) {
        const prefix = alias + '/'
        if (importPath === alias || importPath.startsWith(prefix)) {
          const rest = importPath === alias ? '' : importPath.slice(prefix.length)
          const rel  = path.posix.join(target.replace(/\\/g, '/'), rest)
          for (const ext of ['', '.vue', '.js', '.mjs', '.ts', '.tsx']) {
            if (byPath[rel + ext]) { resolved = byPath[rel + ext]; break }
          }
          if (!resolved) {
            for (const ext of ['/index.vue', '/index.js', '/index.ts', '/index.mjs']) {
              if (byPath[rel + ext]) { resolved = byPath[rel + ext]; break }
            }
          }
          break
        }
      }
    }

    return resolved
  }

  for (const node of nodes) {
    // Import edges
    for (const imp of node.imports) {
      const target = resolveImport(node.path, imp.from)
      if (target && target.id !== node.id) {
        edges.push({ source: node.id, target: target.id, type: 'import',
                     label: imp.what.substring(0, 60), line: imp.line })
      }
    }

    // Template-usage edges
    for (const comp of node.template.components) {
      // Try both PascalCase name and kebab → PascalCase
      const target = byName[comp] ??
        byName[comp.replace(/-(\w)/g, (_, c) => c.toUpperCase())]
      if (target && target.id !== node.id) {
        edges.push({ source: node.id, target: target.id,
                     type: 'template-usage', label: `<${comp}>` })
      }
    }

    // Composable-usage edges
    for (const cu of node.composableUsage) {
      // composable file name is typically use<Name>.js
      const fileName = cu.name.charAt(0).toUpperCase() + cu.name.slice(1)
      const target   = nodes.find(n =>
        n.type === 'composable' &&
        (n.name === fileName || n.name === cu.name ||
         n.functions?.some(f => f.name === cu.name))
      )
      if (target && target.id !== node.id) {
        edges.push({ source: node.id, target: target.id,
                     type: 'composable-usage', label: `${cu.name}()`, line: cu.line })
      }
    }

    // Subscription edges: node with subscribe ← node with notifyListeners
    if (node.subscriptions.length > 0) {
      for (const other of nodes) {
        if (other.id !== node.id && other.notifyListeners.length > 0) {
          edges.push({
            source: other.id,
            target: node.id,
            type:   'subscription',
            label:  `notifyListeners → subscribe (×${other.notifyListeners.length})`,
          })
        }
      }
    }
  }

  // Deduplicate
  const seen = new Set()
  return edges.filter(e => {
    const k = `${e.source}||${e.target}||${e.type}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

// ─── Summary stats ────────────────────────────────────────────────────────────

function buildSummary(nodes, edges) {
  const counts = { view: 0, component: 0, composable: 0, service: 0,
                   store: 0, router: 0, main: 0, layout: 0, config: 0, other: 0 }
  let totalRefs = 0, totalComputeds = 0, totalWatches = 0, totalHooks = 0,
      totalSubs = 0, totalNotify = 0,
      totalLines = 0, totalScriptLines = 0, totalTemplateLines = 0,
      totalFunctions = 0, totalChars = 0

  for (const n of nodes) {
    counts[n.type] = (counts[n.type] ?? 0) + 1
    totalRefs           += n.refs?.length            ?? 0
    totalComputeds      += n.computeds?.length        ?? 0
    totalWatches        += (n.watches?.length ?? 0) + (n.watchEffects?.length ?? 0)
    totalHooks          += n.lifecycleHooks?.length   ?? 0
    totalSubs           += n.subscriptions?.length    ?? 0
    totalNotify         += n.notifyListeners?.length  ?? 0
    totalLines          += n.meta?.lineCount          ?? 0
    totalScriptLines    += n.meta?.scriptLines        ?? 0
    totalTemplateLines  += n.meta?.templateLines      ?? 0
    totalFunctions      += n.meta?.functionCount      ?? 0
    totalChars          += n.meta?.charCount          ?? 0
  }

  const edgeCounts = {}
  for (const e of edges) edgeCounts[e.type] = (edgeCounts[e.type] ?? 0) + 1

  const totalOrphanedCode = nodes.reduce((s, n) => s + (n.orphanedCode?.length ?? 0), 0)

  return {
    filesByType: counts,
    totalRefs, totalComputeds, totalWatches, totalHooks, totalSubs, totalNotify,
    totalLines, totalScriptLines, totalTemplateLines, totalFunctions, totalChars,
    totalOrphanedCode,
    edgesByType: edgeCounts,
  }
}

// ─── Entry point ──────────────────────────────────────────────────────────────

if (!fs.existsSync(SRC_DIR)) {
  console.error(`✗  Directory not found: ${SRC_DIR}`)
  process.exit(1)
}

const files = walk(SRC_DIR)
console.log(`\nScanning ${files.length} files in ${SRC_DIR} …\n`)

const aliases = detectAliases('.')
const aliasKeys = Object.keys(aliases)
if (aliasKeys.length) {
  console.log(`  Path aliases detected:`)
  for (const [k, v] of Object.entries(aliases)) console.log(`    ${k} → ${v}`)
  console.log('')
}

const nodes = []
for (const f of files) {
  try {
    const node = scanFile(f)
    nodes.push(node)
    const score = node.reactivityScore
    const flag  = score >= 20 ? '🔴' : score >= 10 ? '🟠' : '🟢'
    console.log(`  ${flag}  ${node.name.padEnd(32)} [${node.type.padEnd(10)}]  score=${score}`)
  } catch (err) {
    console.warn(`  ⚠  Could not scan ${f}: ${err.message}`)
  }
}

// Cross-file orphan detection (props never passed, provides never injected)
detectCrossFileOrphans(nodes)

// Strip internal-only fields before output
for (const n of nodes) delete n._rawTemplate

const edges   = buildEdges(nodes, aliases)
const summary = buildSummary(nodes, edges)

const output = {
  meta: {
    scannedAt:  new Date().toISOString(),
    rootDir:    SRC_DIR,
    fileCount:  nodes.length,
    edgeCount:  edges.length,
  },
  summary,
  nodes,
  edges,
}

fs.writeFileSync(OUTPUT, JSON.stringify(output, null, 2))

const totalOrphans = nodes.reduce((s,n) => s + (n.orphanedCode?.length ?? 0), 0)
const orphanFiles  = nodes.filter(n => (n.orphanedCode?.length ?? 0) > 0).length

console.log(`\n✓  Wrote ${OUTPUT}`)
console.log(`   ${nodes.length} nodes  ·  ${edges.length} edges`)
console.log(`   Refs: ${summary.totalRefs}  Computeds: ${summary.totalComputeds}  Watches: ${summary.totalWatches}  Hooks: ${summary.totalHooks}`)
console.log(`   Subscriptions: ${summary.totalSubs}  NotifyListeners: ${summary.totalNotify}`)
console.log(`   Total lines: ${summary.totalLines}  Script: ${summary.totalScriptLines}  Template: ${summary.totalTemplateLines}`)
console.log(`   Orphaned code: ${totalOrphans} item(s) across ${orphanFiles} file(s)`)
console.log(`   Functions: ${summary.totalFunctions}  Characters: ${summary.totalChars.toLocaleString()}\n`)
