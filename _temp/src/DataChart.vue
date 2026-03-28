<!--
  File: src/DataChart.vue
  App Version: 1.2.0 | File Version: 1.3.0
  Last Modified: 2026-03-27
-->
<script setup>
import { computed, ref } from 'vue'
import Chart from 'primevue/chart'
import { siteConfig } from './siteConfig.js'

const props = defineProps({
  data:          { type: Array,  required: true },
  fieldMap:      { type: Object, required: true },
  measureFields: { type: Array,  required: true }
})

function label(key) {
  return props.fieldMap[key]?.label ?? key
}

const dateSource = computed(() => {
  const entry = Object.values(props.fieldMap).find(v => v.role === 'date')
  return entry?.sourceField ?? null
})

const colors = siteConfig.chartColors

// ── Time bucket ────────────────────────────────────────────────

const bucketOptions = [
  { label: 'Daily',   value: 'day' },
  { label: 'Weekly',  value: 'week' },
  { label: 'Monthly', value: 'month' }
]
const bucket = ref('month')

/**
 * Return the bucket key for a given ISO date string.
 *   month → "2024-01"
 *   week  → "2024-W03"  (ISO week)
 *   day   → "2024-01-15"
 */
function bucketKey(dateStr) {
  if (!dateStr) return null
  if (bucket.value === 'month') return dateStr.substring(0, 7)
  if (bucket.value === 'day')   return dateStr.substring(0, 10)

  // ISO week: Monday-based
  const d = new Date(dateStr + 'T00:00:00')
  const dayOfWeek = (d.getDay() + 6) % 7          // Mon=0 … Sun=6
  const thu = new Date(d)
  thu.setDate(d.getDate() - dayOfWeek + 3)         // nearest Thursday
  const jan1 = new Date(thu.getFullYear(), 0, 1)
  const weekNum = Math.ceil(((thu - jan1) / 86400000 + 1) / 7)
  return `${thu.getFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

const bucketLabel = computed(() =>
  bucketOptions.find(o => o.value === bucket.value)?.label ?? ''
)

// ── Chart data ─────────────────────────────────────────────────

const chartData = computed(() => {
  const dateSrc = dateSource.value
  if (!dateSrc) return { labels: [], datasets: [] }

  const buckets = {}

  for (const row of props.data) {
    const bk = bucketKey(row[dateSrc])
    if (!bk) continue
    if (!buckets[bk]) {
      buckets[bk] = {}
      for (const key of props.measureFields) buckets[bk][key] = 0
    }
    for (const key of props.measureFields) {
      const src = props.fieldMap[key]?.sourceField ?? key
      buckets[bk][key] += row[src] ?? 0
    }
  }

  const labels = Object.keys(buckets).sort()

  return {
    labels,
    datasets: props.measureFields.map((key, i) => ({
      label:           label(key),
      data:            labels.map(b => buckets[b]?.[key] ?? 0),
      borderColor:     colors[i % colors.length],
      backgroundColor: colors[i % colors.length],
      tension:         0.4,
      pointRadius:     3,
      fill:            false
    }))
  }
})

// ── Chart options ──────────────────────────────────────────────

const chartFont = {
  family: siteConfig.chartFontFamily,
  size:   siteConfig.chartFontSize
}

const chartOptions = computed(() => ({
  responsive:          true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      labels: { font: chartFont }
    }
  },
  scales: {
    x: {
      title: { display: true, text: bucketLabel.value, font: chartFont },
      ticks: { font: chartFont }
    },
    y: {
      title: { display: true, text: 'Count', font: chartFont },
      ticks: { stepSize: 1, font: chartFont }
    }
  }
}))
</script>

<template>
  <div style="background: var(--bg-card); padding: 1rem; border-radius: var(--radius-card); margin-bottom: 1rem;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
      <h2 style="margin: 0; color: var(--text-primary);">{{ bucketLabel }} Activity</h2>
      <div style="display: flex; gap: 0.25rem;">
        <button
          v-for="opt in bucketOptions"
          :key="opt.value"
          :style="{
            padding: '0.25rem 0.65rem',
            border: '1px solid ' + (bucket === opt.value ? 'var(--btn-active-border)' : 'var(--btn-border)'),
            borderRadius: 'var(--radius-sm)',
            background: bucket === opt.value ? 'var(--btn-active-bg)' : 'var(--btn-bg)',
            color: bucket === opt.value ? 'var(--btn-active-text)' : 'var(--btn-text)',
            fontSize: '0.78rem',
            cursor: 'pointer',
            fontWeight: bucket === opt.value ? '600' : '400'
          }"
          @click="bucket = opt.value"
        >{{ opt.label }}</button>
      </div>
    </div>
    <div :style="{ width: '100%', height: siteConfig.chartHeight + 'px' }">
      <Chart type="line" :data="chartData" :options="chartOptions" style="width: 100%; height: 100%;" />
    </div>
  </div>
</template>
