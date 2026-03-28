<!--
  File: src/KpiCards.vue
  App Version: 1.2.0 | File Version: 1.2.0
  Last Modified: 2026-03-27
-->
<script setup>
import { computed } from 'vue'

const props = defineProps({
  data:          { type: Array,  required: true },
  fieldMap:      { type: Object, required: true },
  measureFields: { type: Array,  required: true },
  labels:        { type: Object, default: () => ({}) }
})

const kpi = {
  totalRecords: props.labels.totalRecords ?? 'Total Records',
  grandTotal:   props.labels.grandTotal   ?? 'Grand Total',
  avgPerRecord: props.labels.avgPerRecord ?? 'Avg / Record',
  topMeasure:   props.labels.topMeasure   ?? 'Top Measure'
}

function label(key) {
  return props.fieldMap[key]?.label ?? key
}

// Find the total-role field's sourceField name from the map
const totalSource = computed(() => {
  const entry = Object.values(props.fieldMap).find(v => v.role === 'total')
  return entry?.sourceField ?? null
})

const totalRecords = computed(() => props.data.length)

const totalMeasures = computed(() => {
  const src = totalSource.value
  if (!src) return 0
  return props.data.reduce((s, r) => s + (r[src] ?? 0), 0)
})

const avgPerRecord = computed(() =>
  props.data.length ? (totalMeasures.value / props.data.length).toFixed(1) : 0
)

const topMeasure = computed(() => {
  if (!props.data.length) return '—'
  const sums = {}
  for (const key of props.measureFields) {
    const src = props.fieldMap[key]?.sourceField ?? key
    sums[key] = props.data.reduce((s, r) => s + (r[src] ?? 0), 0)
  }
  const top = Object.entries(sums).sort((a, b) => b[1] - a[1])[0][0]
  return label(top)
})
</script>

<template>
  <div v-if="data.length" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1rem;">

    <div style="background: var(--bg-card); padding: 1.25rem; border-radius: var(--radius-card); border-left: 4px solid var(--kpi-color-1);">
      <div style="font-size: 0.85rem; color: var(--text-muted);">{{ kpi.totalRecords }}</div>
      <div style="font-size: 2rem; font-weight: bold; color: var(--text-primary);">{{ totalRecords }}</div>
    </div>

    <div style="background: var(--bg-card); padding: 1.25rem; border-radius: var(--radius-card); border-left: 4px solid var(--kpi-color-2);">
      <div style="font-size: 0.85rem; color: var(--text-muted);">{{ kpi.grandTotal }}</div>
      <div style="font-size: 2rem; font-weight: bold; color: var(--text-primary);">{{ totalMeasures.toLocaleString() }}</div>
    </div>

    <div style="background: var(--bg-card); padding: 1.25rem; border-radius: var(--radius-card); border-left: 4px solid var(--kpi-color-3);">
      <div style="font-size: 0.85rem; color: var(--text-muted);">{{ kpi.avgPerRecord }}</div>
      <div style="font-size: 2rem; font-weight: bold; color: var(--text-primary);">{{ avgPerRecord }}</div>
    </div>

    <div style="background: var(--bg-card); padding: 1.25rem; border-radius: var(--radius-card); border-left: 4px solid var(--kpi-color-4);">
      <div style="font-size: 0.85rem; color: var(--text-muted);">{{ kpi.topMeasure }}</div>
      <div style="font-size: 2rem; font-weight: bold; color: var(--text-primary);">{{ topMeasure }}</div>
    </div>

  </div>
</template>
