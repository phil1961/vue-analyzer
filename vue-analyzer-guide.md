# Vue App Analyzer — Usage Guide

A two-file tool for visually auditing the structure and reactive complexity
of a Vue 3 / Vite application. Run the scanner once to produce a JSON snapshot,
then open the visualizer in any browser to explore it interactively.

---

## Files

| File | Purpose |
|---|---|
| `scan-vue-app.mjs` | Node.js scanner — walks your `src/` tree, extracts reactive primitives, writes `vue-analysis.json` |
| `vue-analyzer.html` | Self-contained browser visualizer — no internet required, opens from `file://` |

No install. No CDN. No build step.

---

## Quick Start

```
my-app/
  scan-vue-app.mjs      ← scanner
  vue-analyzer.html     ← visualizer
  src/
    ...
```

```bash
# 1. Scan your project (run from project root)
node scan-vue-app.mjs

# 2. Open the visualizer in any browser
#    (double-click the file, or file:///path/to/vue-analyzer.html)

# 3. Click Load JSON and select vue-analysis.json
```

Custom paths: `node scan-vue-app.mjs ./client/src ./out.json`
Requires Node v16+.

---

## In-App Help

Click **? Help** in the top-right of the header for a full quick-reference
panel covering every shortcut and interaction. The sections below expand on
the same material.

---

## Scanner Terminal Output

```
Scanning 18 files in ./src …

  Path aliases detected:
    @ → ./src

  🟢  AppLayout               [component  ]  score=4
  🟠  ReportFilterWidget      [component  ]  score=14
  🔴  Dashboard               [view       ]  score=31
  🟢  useReportFilters        [composable ]  score=9

✓  Wrote ./vue-analysis.json
   18 nodes  ·  24 edges
   Refs: 22  Computeds: 6  Watches: 4  Hooks: 11
   Subscriptions: 1  NotifyListeners: 8
   Total lines: 2340  Script: 1680  Template: 520
   Orphaned code: 5 item(s) across 3 file(s)
   Functions: 42  Characters: 58,200
```

The scanner auto-detects path aliases from `vite.config.*`,
`tsconfig.json`, or `jsconfig.json` and uses them to resolve import edges.

### Reactivity score weights

| Primitive | Weight |
|---|---|
| `ref()`, `reactive()` | ×2 |
| `computed()` | ×2 |
| `watch()`, `watchEffect()` | ×3 |
| `subscribe()`, `notifyListeners()` | ×4 |
| Lifecycle hooks | ×1 |
| `emit()` calls | ×1 |

🟢 < 10 · 🟠 10–19 · 🔴 ≥ 20. A high score is a signal, not a verdict.

---

## What the Scanner Detects

Per `.vue`, `.js`, `.mjs`, `.ts`, and `.tsx` file:

| Category | Details |
|---|---|
| `ref()` | Name, initial value, line |
| `reactive()` | Name, line |
| `computed()` | Name, line |
| `watch()` | Target names, line |
| `watchEffect()` | Line |
| Lifecycle hooks | Hook name, async flag, line |
| `subscribe()` / `notifyListeners()` | Count and lines |
| `emit()` calls | Event name, line (script **and** template) |
| `defineProps` / `defineEmits` | Extracted names |
| `defineStore()` | Store ID, line (Pinia) |
| Composable calls (`use*`) | Name and line |
| `provide()` / `inject()` | Key and line |
| Functions | Name, async flag, line |
| Imports | What, from where, line |
| Template | Components used, `:prop="fn"` bindings, `v-model`, event handlers, `ref=""` |
| **Metadata** | Total lines, script lines, template lines, function count, character count |

Both `<script setup>` and `<script>` sections are scanned and merged.

---

## File Classification

| Path contains | Type |
|---|---|
| `/views/` | view |
| `/components/` | component |
| `/composables/` | composable |
| `/services/` | service |
| `/stores/` or `/store/` | store |
| `/router/` | router |
| `/layouts/` or `/layout/` | layout |
| `main.js` / `main.mjs` | main |
| anything else | other (refined below) |

### Content-Based Refinement

After path-based classification, the scanner refines any file typed `other`
using its extracted data:

| Condition | Reclassified as |
|---|---|
| Has `defineStore()` call | store (Pinia) |
| `.vue` file not matched by path | component |
| `use*` naming + reactive state or composable-shaped exports | composable |
| No functions, no reactivity — pure exported data | config |
| Functions but no Vue reactive state | service |

This means flat `src/` layouts without `views/` or `components/` folders
still get meaningful type assignments.

---

## Node Cards

Each file is a rectangular card with a folded top-right corner and three
interactive zones in the title bar:

```
┌──┬──────────────────────────┬─────┐
│ × │   drag / shift-select    │ ℹ   │
├──┴──────────────────────────┴─────┤
│  r:2  c:1  w:3  h:1  ●12     44L │
└───────────────────────────────────┘
```

| Zone | Action | Effect |
|---|---|---|
| **× (left ~10%)** | Click | Hide this node |
| **Title center (~75%)** | Drag | Move node (or move entire selection if node is selected) |
| **Title center** | Shift + click | Toggle node in / out of selection |
| **ℹ (right ~15%)** | Click | Open / close floating info panel |
| **Card body** | Right-click | Context menu |

### Card body metrics

`r:` refs · `c:` computed · `w:` watches · `h:` hooks · `📡` pub/sub count ·
`●N` reactivity score (green/amber/red) · `NNL` line count

The floating info panel (ℹ) additionally shows: script lines, template
lines, function count, and character count.

### Selection highlight

Selected cards get a blue outline ring. Dragging any selected card moves
the entire selection as a group.

---

## Floating Info Panels

Clicking the **ℹ** corner pins a draggable info panel for that node.
Multiple panels can be open at the same time — they don't close when you
pan, zoom, or move cards. Each shows: reactive primitives with line numbers,
lifecycle hooks, pub/sub calls, emit calls, functions, and imports.

| Action | Effect |
|---|---|
| Click **ℹ** | Open panel (icon turns blue) |
| Click **ℹ** again | Close panel |
| Drag panel header | Move panel anywhere |
| Click panel | Bring to front |
| **✕** on panel | Close |

---

## Navigation

| Action | Effect |
|---|---|
| **Drag background** | Pan |
| **Scroll wheel** | Zoom toward cursor |
| **↑ ↓ ← →** | Nudge viewport 55px |
| **+ / −** | Zoom in / out centered on canvas |
| **F** | Fit all visible nodes to screen |
| **0** or **Home** | Reset to 1:1 origin |
| **Double-click background** | Reset to 1:1 origin |
| **Horizontal scrollbar** | Scroll content left/right |
| **Vertical scrollbar** | Scroll content up/down |

---

## Selecting Multiple Nodes

| Action | Effect |
|---|---|
| **Shift + click node title** | Toggle node in/out of selection |
| **Shift + drag background** | Rubber-band box — selects all nodes whose center falls inside |
| **Drag any selected node** | Moves the entire selection as a unit |
| **Click background** | Clear selection |
| **Escape** | Clear selection (also closes panels / menus) |

---

## Layout Modes

Switch using the segmented control in the header. Mode switches re-run the
layout; manually dragged positions are not preserved across switches.

### ⊟ Hierarchy
Type-based columns left to right: `main/router → layout → views → components
→ composables → services`. Columns expand to fill the canvas. Within each
column, highest reactivity score sits at top.

### ⤵ Flow
Columns based on actual BFS import depth. True entry points (nothing imports
them) sit at depth 0. Shows real data flow rather than type assumptions.
Within each column, most-connected files sit at top.

### ⬡ Cluster
All files of the same type grouped into labeled rectangular zones arranged
in a 2×3 grid. Best for inventory questions.

---

## Header Buttons

| Button | Action |
|---|---|
| **Load JSON** | Load `vue-analysis.json` from scanner |
| **⊟ / ⤵ / ⬡** | Switch layout mode |
| **⟲ Re-layout** | Snap all nodes back to current algorithm |
| **⊡ Fit** | Zoom/pan to fit all visible nodes |
| **Show hidden (N)** | Restore all individually hidden nodes |
| **💾 Save pres.** | Prompt for filename, download presentation JSON |
| **📂 Load pres.** | Restore a saved presentation |
| **Type toggles** | Show/hide entire node categories |
| **Search box** | Dim non-matching nodes |
| **📋 Report** | Download a detailed text report (`.txt`) |
| **⭐ Rate app** | Run local quality assessment |
| **? Help** | Toggle quick-reference dropdown |

---

## Context Menu (right-click any card)

| Item | Effect |
|---|---|
| **Hide this node** | Hides just this card |
| **Hide all of this type** | Turns off the type toggle, removes whole type |
| **Isolate** | Hides everything except this node and its direct neighbours |
| **Show hidden connected** | Restores hidden nodes directly connected to this one |
| **Hide all [type]** | Individually hides every node of this type (restorable one by one) |

---

## Sidebar Panels

**Overview** — project-wide totals: files, edges, total lines, script lines,
template lines, functions, characters, refs, computeds, watches, hooks,
subscriptions, notifyListeners, and orphaned code count.

**Node Types** — color legend with per-type count. Click any row to toggle
that type (same as header pills). Types include: view, component, composable,
service, store, router, layout, main, **config** (orange), and other.

**Edge Types** — visual key: solid gray = import, dotted blue = template
usage, solid amber = composable call, dashed purple = subscription chain.

**Orphaned Files** — files nothing imports. Entry points (`main`, `router`)
are excluded. Click **zoom** to snap the viewport to that card and flash it
amber. These are candidates for deletion.

**Orphaned Code** — unused definitions detected by the scanner, grouped by
file. Includes unused refs, computeds, reactives, functions, imports, emits
defined but never fired, `provide()` keys nothing injects, and props no
parent appears to pass. See the *Orphaned Code Detection* section below.

**Hidden** — individually hidden nodes. Click any row to restore it.

---

## Saving and Loading Presentations

A presentation captures your full working state: layout mode, viewport,
type toggle states, hidden nodes, and exact x/y position of every card.

**Save:** Click **💾 Save pres.** → type a name → downloads `name.json`.

**Load:** Click **📂 Load pres.** → select the file. Requires a
`vue-analysis.json` to already be loaded. Node IDs that no longer exist
are silently skipped.

Typical workflow: one analysis JSON, multiple presentation files —
`full-app.json`, `filter-chain.json`, `high-complexity-only.json`, etc.

---

## Quality Assessment (⭐ Rate app)

Runs entirely locally — no internet required. Scores the codebase across
**12 dimensions**:

| Dimension | What it measures |
|---|---|
| Capability | File count, type breadth, edge density |
| Sophistication | Shared infrastructure, computed discipline, config-file patterns |
| Reliability | Orphan ratio, lifecycle hook coverage, subscription cleanup signals |
| Bugginess Potential | Hot nodes, notify fan-out, coupling — lower score = more bugs |
| Maintainability | Avg file size, hot node count, composable extraction |
| Adaptability | Config files with high fan-in, service decoupling, composable reuse |
| Ease of Operation | Config-as-operation surface, file conciseness, orphan clarity |
| Testability | Composable count, pure service count, coupling penalties |
| Separation of Concerns | Gini coefficient on complexity distribution, bloated views |
| Reactivity Hygiene | watchEffect count, watch/computed balance, notifyListeners risk |
| **Config Surface Ratio** | Proportion of behavioral change achievable via data/config edits |
| **Intentional Simplicity** | Low complexity × high reuse — the mark of well-extracted infrastructure |

Config Surface Ratio and Intentional Simplicity specifically address
config-driven architectures where behavior changes via data edits rather
than imperative code — these codebases tend to be underscored by tools
that only recognise conventional patterns like abstract classes or plugin hooks.

Results include a score card per dimension (1–10 with grade), a weighted
overall score, a verdict label, and a 4-paragraph written analysis that
names specific files and gives concrete recommendations.

---

## Orphaned Code Detection

The scanner performs two levels of dead-code detection and writes the
results into each node's `orphanedCode` array.

### Intra-file (per-file)

| Type | Rule |
|---|---|
| `ref` | Declared but never referenced elsewhere in script or template |
| `computed` | Declared but never referenced |
| `reactive` | Declared but never referenced |
| `function` | Defined but never called (skips exported and returned functions) |
| `import` | Imported name appears only once (the import line itself) |
| `emit` | Listed in `defineEmits` but never `emit()`'d |

### Cross-file

| Type | Rule |
|---|---|
| `provide` | `provide('key')` in one file, but no file calls `inject('key')` |
| `prop` | Declared in `defineProps` but no parent template passes it (checks both camelCase and kebab-case) |

The visualizer's **Orphaned Code** sidebar panel groups these by file.

---

## Text Report (📋 Report)

Downloads a plain-text analysis file
(`vue-analysis-report-YYYY-MM-DD-HH-mm.txt`) with:

1. **Project Summary** — totals for lines, script/template lines, functions,
   characters, refs, computeds, watches, hooks, subs, notify listeners.
2. **Files by Type** — count per category.
3. **Dependency Edges** — count per edge type.
4. **File Details Table** — name, type, score, lines, functions, refs,
   computeds, watches, orphaned-code count.
5. **Per-File Breakdown** — imports, functions, orphaned items, connections.
6. **Highly Connected Files** — files with 5+ connections.

No internet required — generated entirely from the loaded JSON.

---

## Troubleshooting

**"Directory not found"** — run from your project root, or pass the src path:
```bash
node scan-vue-app.mjs ./path/to/src
```

**Graph is empty after loading** — check the JSON was produced by a recent
scanner run and its `nodes` array is non-empty.

**Edges are missing** — edges are built from relative import paths.
Bare package imports (`primevue/button`) are intentionally skipped.

**Subscription edge not drawn** — the scanner looks for `notifyListeners()`
and `subscribe()` by name. Renamed wrappers won't be detected automatically.

**Score seems off** — the scorer uses structural proxies, not runtime
behaviour. A config-driven architecture with pure-data files and high-fan-in
shared utilities should score well on Adaptability, Config Surface Ratio, and
Intentional Simplicity. If it doesn't, the pure-data files may have stray
refs or imports that prevent the scanner from recognising them as config files.
