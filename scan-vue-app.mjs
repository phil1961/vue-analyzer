#!/usr/bin/env node
/* ─────────────────────────────────────────────
   File: scan-vue-app.mjs
   App Version: 1.0.0 | File Version: 1.1.0
   Last Modified: 2026-03-28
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
    } else if (entry.isFile() && /\.(vue|js|mjs)$/.test(entry.name)) {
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
  }
}

function emptyScriptResult() {
  return {
    imports: [], refs: [], reactives: [], computeds: [],
    watches: [], watchEffects: [], lifecycleHooks: [], props: [],
    emits: [], emitCalls: [], subscriptions: [], notifyListeners: [],
    composableUsage: [], provides: [], injects: [], functions: [],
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
    /\bemit\s*\(\s*['"](\w[\w-]*)['"]/,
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
  if (node.type !== 'other') return node.type

  const ext   = path.extname(node.path)
  const isVue = ext === '.vue'
  const isJs  = ['.js', '.mjs', '.ts'].includes(ext)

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
  return node
}

// ─── Edge builder ─────────────────────────────────────────────────────────────

function buildEdges(nodes) {
  const byName  = Object.fromEntries(nodes.map(n => [n.name, n]))
  const byPath  = Object.fromEntries(nodes.map(n => [n.path, n]))
  const edges   = []

  function resolveImport(fromPath, importPath) {
    if (!importPath.startsWith('.')) return null
    const base = path.dirname(fromPath).replace(/\\/g, '/')
    const rel  = path.posix.join(base, importPath)
    for (const ext of ['', '.vue', '.js', '.mjs', '.ts']) {
      if (byPath[rel + ext]) return byPath[rel + ext]
    }
    return null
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

  return {
    filesByType: counts,
    totalRefs, totalComputeds, totalWatches, totalHooks, totalSubs, totalNotify,
    totalLines, totalScriptLines, totalTemplateLines, totalFunctions, totalChars,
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

const edges   = buildEdges(nodes)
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

console.log(`\n✓  Wrote ${OUTPUT}`)
console.log(`   ${nodes.length} nodes  ·  ${edges.length} edges`)
console.log(`   Refs: ${summary.totalRefs}  Computeds: ${summary.totalComputeds}  Watches: ${summary.totalWatches}  Hooks: ${summary.totalHooks}`)
console.log(`   Subscriptions: ${summary.totalSubs}  NotifyListeners: ${summary.totalNotify}`)
console.log(`   Total lines: ${summary.totalLines}  Script: ${summary.totalScriptLines}  Template: ${summary.totalTemplateLines}`)
console.log(`   Functions: ${summary.totalFunctions}  Characters: ${summary.totalChars.toLocaleString()}\n`)
