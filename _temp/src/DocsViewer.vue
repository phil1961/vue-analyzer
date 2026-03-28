<!--
  File: src/DocsViewer.vue
  App Version: 1.2.0 | File Version: 1.2.0
  Last Modified: 2026-03-28
-->
<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  doc:   { type: String, default: 'README' },
  pages: { type: Array,  required: true }
})

const emit    = defineEmits(['go-dashboard', 'go-doc'])
const content = ref('')
const error   = ref(null)

const loaders = computed(() =>
  Object.fromEntries(props.pages.map(p => [p.key, p.loader]))
)

// -------------------------------------------------------
// Lightweight markdown renderer — no external dependencies
// -------------------------------------------------------
function renderMarkdown(text) {
  // Protect code blocks first
  const codeBlocks = []
  text = text.replace(/```[\w]*\n([\s\S]*?)```/gm, (_, code) => {
    codeBlocks.push(`<pre><code>${escapeHtml(code)}</code></pre>`)
    return `%%CODEBLOCK_${codeBlocks.length - 1}%%`
  })

  // Inline code
  text = text.replace(/`([^`]+)`/g, (_, code) => `<code>${escapeHtml(code)}</code>`)

  const lines  = text.split('\n')
  const output = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Headings
    if (/^#### /.test(line)) { output.push(`<h4>${inline(line.slice(5))}</h4>`); i++; continue }
    if (/^### /.test(line))  { output.push(`<h3>${inline(line.slice(4))}</h3>`); i++; continue }
    if (/^## /.test(line))   { output.push(`<h2>${inline(line.slice(3))}</h2>`); i++; continue }
    if (/^# /.test(line))    { output.push(`<h1>${inline(line.slice(2))}</h1>`); i++; continue }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) { output.push('<hr>'); i++; continue }

    // Code block placeholder
    if (/^%%CODEBLOCK_\d+%%$/.test(line.trim())) {
      const idx = parseInt(line.match(/\d+/)[0])
      output.push(codeBlocks[idx])
      i++
      continue
    }

    // Table
    if (/^\|/.test(line)) {
      const tableLines = []
      while (i < lines.length && /^\|/.test(lines[i])) {
        tableLines.push(lines[i])
        i++
      }
      output.push(renderTable(tableLines))
      continue
    }

    // Checkbox list
    if (/^- \[[ x]\]/.test(line)) {
      const items = []
      while (i < lines.length && /^- \[[ x]\]/.test(lines[i])) {
        const checked = lines[i][3] === 'x'
        const label   = inline(lines[i].slice(6))
        items.push(`<li><input type="checkbox" ${checked ? 'checked' : ''} disabled> ${label}</li>`)
        i++
      }
      output.push(`<ul class="checklist">${items.join('')}</ul>`)
      continue
    }

    // Unordered list
    if (/^[-*] /.test(line)) {
      const items = []
      while (i < lines.length && /^[-*] /.test(lines[i])) {
        items.push(`<li>${inline(lines[i].slice(2))}</li>`)
        i++
      }
      output.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    // Ordered list
    if (/^\d+\. /.test(line)) {
      const items = []
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\d+\. /, ''))}</li>`)
        i++
      }
      output.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    // Blockquote
    if (/^> /.test(line)) {
      const items = []
      while (i < lines.length && /^> /.test(lines[i])) {
        items.push(inline(lines[i].slice(2)))
        i++
      }
      output.push(`<blockquote>${items.join('<br>')}</blockquote>`)
      continue
    }

    // Blank line
    if (line.trim() === '') { output.push(''); i++; continue }

    // Paragraph
    output.push(`<p>${inline(line)}</p>`)
    i++
  }

  return output.join('\n')
}

function inline(text) {
  return text
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g,     '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,         '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
}

function renderTable(lines) {
  const rows = lines
    .filter(l => !/^[\s|:-]+$/.test(l))
    .map((l, idx) => {
      const cells = l.split('|').filter((_, i, a) => i > 0 && i < a.length - 1)
      const tag   = idx === 0 ? 'th' : 'td'
      return '<tr>' + cells.map(c => `<${tag}>${inline(c.trim())}</${tag}>`).join('') + '</tr>'
    })
  return `<table>${rows.join('')}</table>`
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// -------------------------------------------------------

async function loadDoc(file) {
  error.value   = null
  content.value = ''
  const loader  = loaders.value[file]
  if (!loader) {
    error.value = `Document "${file}" not found.`
    return
  }
  const mod      = await loader()
  content.value  = renderMarkdown(mod.default)
}

watch(() => props.doc, loadDoc, { immediate: true })

</script>

<template>
  <div style="display: flex; min-height: 100vh; background: var(--bg-page);">

    <!-- Sidebar -->
    <div style="width: 200px; background: var(--bg-sidebar); padding: 1.5rem 1rem; border-right: 1px solid var(--border-color); flex-shrink: 0;">
      <div style="font-weight: bold; margin-bottom: 1rem; color: var(--color-accent);">Docs</div>
      <nav style="display: flex; flex-direction: column; gap: 0.5rem;">
        <a
          v-for="item in pages"
          :key="item.key"
          href="#"
          :style="{
            padding: '0.4rem 0.75rem',
            borderRadius: '6px',
            textDecoration: 'none',
            fontSize: '0.9rem',
            background: props.doc === item.key ? 'var(--color-accent-hover)' : 'transparent',
            color:      props.doc === item.key ? 'var(--color-accent)' : 'var(--text-secondary)',
            fontWeight: props.doc === item.key ? '600' : 'normal'
          }"
          @click.prevent="emit('go-doc', item.key)"
        >
          {{ item.label }}
        </a>
      </nav>
      <div style="margin-top: 2rem; border-top: 1px solid var(--border-color); padding-top: 1rem;">
        <a
          href="#"
          style="text-decoration: none; color: var(--text-muted); font-size: 0.85rem;"
          @click.prevent="emit('go-dashboard')"
        >
          ← Dashboard
        </a>
      </div>
    </div>

    <!-- Content -->
    <div style="flex: 1; padding: 2rem; max-width: 900px;">
      <div v-if="error" style="color: var(--color-danger);">{{ error }}</div>
      <div v-else class="markdown-body" v-html="content" />
    </div>

  </div>
</template>

<style>
.markdown-body h1 { font-size: 1.8rem; margin: 0 0 1rem; color: var(--text-primary); border-bottom: 2px solid var(--border-color); padding-bottom: 0.5rem; }
.markdown-body h2 { font-size: 1.3rem; margin: 2rem 0 0.75rem; color: var(--text-primary); }
.markdown-body h3 { font-size: 1.1rem; margin: 1.5rem 0 0.5rem; color: var(--text-secondary); }
.markdown-body h4 { font-size: 1rem;   margin: 1.25rem 0 0.4rem; color: var(--text-secondary); }
.markdown-body p  { line-height: 1.7; color: var(--text-secondary); margin-bottom: 1rem; }
.markdown-body hr { border: none; border-top: 1px solid var(--border-color); margin: 1.5rem 0; }
.markdown-body code { background: var(--bg-surface-hover); padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.875rem; color: var(--color-accent); }
.markdown-body pre { background: var(--bg-code); color: var(--text-code); padding: 1rem; border-radius: var(--radius-card); overflow-x: auto; margin-bottom: 1rem; }
.markdown-body pre code { background: none; color: inherit; padding: 0; font-size: 0.85rem; }
.markdown-body table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; }
.markdown-body th { background: var(--bg-surface-hover); padding: 0.6rem 1rem; text-align: left; border: 1px solid var(--border-color); font-weight: 600; color: var(--text-primary); }
.markdown-body td { padding: 0.6rem 1rem; border: 1px solid var(--border-color); color: var(--text-secondary); }
.markdown-body tr:nth-child(even) td { background: var(--bg-surface-alt); }
.markdown-body a  { color: var(--color-accent); }
.markdown-body ul, .markdown-body ol { padding-left: 1.5rem; margin-bottom: 1rem; }
.markdown-body li { line-height: 1.7; color: var(--text-secondary); margin-bottom: 0.25rem; }
.markdown-body blockquote { border-left: 4px solid var(--color-accent); padding-left: 1rem; color: var(--text-muted); margin: 1rem 0; }
.markdown-body strong { font-weight: 600; color: var(--text-primary); }
.markdown-body .checklist { list-style: none; padding-left: 0.5rem; }
.markdown-body .checklist li { display: flex; align-items: flex-start; gap: 0.5rem; }
.markdown-body .checklist input { margin-top: 0.3rem; flex-shrink: 0; }
</style>
