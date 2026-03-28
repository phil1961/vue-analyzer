<!--
  File: src/DashboardShell.vue
  App Version: 1.2.0 | File Version: 1.2.2
  Last Modified: 2026-03-27
-->
<script setup>
import { ref, computed, onMounted } from 'vue'
import FilterPanel from './FilterPanel.vue'
import KpiCards from './KpiCards.vue'
import DataChart from './DataChart.vue'
import RecordTable from './RecordTable.vue'
import Button from 'primevue/button'

const props = defineProps({
  allData:          { type: Array,    default: () => [] },
  loading:          { type: Boolean,  default: false },
  error:            { type: String,   default: null },
  dataSource:       { type: String,   default: null },
  cachedAt:         { type: String,   default: null },
  fetchAll:         { type: Function, required: true },
  fieldMap:         { type: Object,   required: true },
  measureFields:    { type: Array,    required: true },
  tableFields:      { type: Array,    required: true },
  filterableFields: { type: Array,    required: true },
  showKpiCards:     { type: Boolean,  default: true },
  showChart:        { type: Boolean,  default: true },
  showTable:        { type: Boolean,  default: true },
  showTableTotals:  { type: Boolean,  default: true },
  kpiLabels:        { type: Object,   default: () => ({}) },
  autoLoad:         { type: Boolean,  default: false },
  dashboardIcon:    { type: String,   default: '' }
})

const emit = defineEmits(['go-docs'])

const activeFilters = ref({})

onMounted(() => {
  if (props.autoLoad) props.fetchAll()
})
const filtersCollapsed = ref(false)
const selectedRow = ref(null)

// Find the first visible string dimension field — used for row-selection filtering
const primaryDimension = computed(() => {
  for (const key of props.tableFields) {
    const f = props.fieldMap[key]
    if (f && f.type === 'string' && f.role === 'dimension') return f.sourceField
  }
  return null
})

// Label for the selection banner
const selectionLabel = computed(() => {
  if (!selectedRow.value || !primaryDimension.value) return null
  return selectedRow.value[primaryDimension.value]
})

// Chart data: if a row is selected, show all filtered records matching that dimension value
const chartData = computed(() => {
  if (!selectedRow.value || !primaryDimension.value) return filteredData.value
  const dimValue = selectedRow.value[primaryDimension.value]
  return filteredData.value.filter(r => r[primaryDimension.value] === dimValue)
})

function onFiltersChanged(filters) {
  activeFilters.value = filters
}

// Build dynamic option lists from loaded data for all filterable fields
// (multiselect, dynamic-multiselect, select) — keyed by field key
const dynamicOptions = computed(() => {
  const result = {}
  for (const field of props.filterableFields) {
    if (field.filterType === 'multiselect' || field.filterType === 'dynamic-multiselect' || field.filterType === 'select') {
      const sourceField = field.sourceField
      const unique = [...new Set(
        props.allData
          .map(r => r[sourceField])
          .filter(v => v != null && v !== '')
      )].sort()
      result[field.key] = unique
    }
  }
  return result
})

// Compute min/max dates from data for date-role fields
const dateBounds = computed(() => {
  const result = {}
  for (const field of props.filterableFields) {
    if (field.filterType === 'daterange') {
      const src = field.sourceField
      const dates = props.allData.map(r => r[src]).filter(Boolean).sort()
      if (dates.length) {
        result[field.key] = { min: dates[0], max: dates[dates.length - 1] }
      }
    }
  }
  return result
})

const filteredData = computed(() => {
  let data = props.allData
  const f  = activeFilters.value

  for (const field of props.filterableFields) {

    if (field.filterType === 'daterange') {
      const fromKey = `${field.key}From`
      const toKey   = `${field.key}To`
      if (f[fromKey]) {
        const from = f[fromKey].toISOString().split('T')[0]
        data = data.filter(r => r[field.sourceField] >= from)
      }
      if (f[toKey]) {
        const to = f[toKey].toISOString().split('T')[0]
        data = data.filter(r => r[field.sourceField] <= to)
      }
    }

    else if (field.filterType === 'multiselect' || field.filterType === 'dynamic-multiselect') {
      if (f[field.key]?.length) {
        data = data.filter(r => f[field.key].includes(r[field.sourceField]))
      }
    }

    else if (field.filterType === 'select') {
      if (f[field.key]) {
        data = data.filter(r => r[field.sourceField] === f[field.key])
      }
    }
  }

  return data
})
</script>

<template>
  <div style="display: flex; flex-direction: column; flex: 1; background: var(--bg-page);">

    <!-- Dashboard toolbar -->
    <div style="
      display: flex;
      justify-content: flex-end;
      align-items: center;
      padding: 0 2rem;
      height: 52px;
      background: var(--bg-toolbar);
      border-bottom: 1px solid var(--border-color);
      flex-shrink: 0;
      gap: 1rem;
    ">
      <span v-if="dataSource === 'cache'" style="font-size: 0.8rem; color: var(--color-warning);">
        ⚠ Offline — cached data from {{ cachedAt }}
      </span>
      <span v-else-if="dataSource === 'api'" style="font-size: 0.8rem; color: var(--color-success);">
        ✓ Live data
      </span>
      <Button
        label="Load Data"
        icon="pi pi-refresh"
        :loading="loading"
        @click="fetchAll"
      />
    </div>

    <!-- Body: filter sidebar + main content -->
    <div style="display: flex; flex: 1; overflow: hidden;">

      <FilterPanel
        :filterable-fields="filterableFields"
        :dynamic-options="dynamicOptions"
        :date-bounds="dateBounds"
        :collapsed="filtersCollapsed"
        @change="onFiltersChanged"
        @toggle-collapse="filtersCollapsed = !filtersCollapsed"
      />

      <div style="flex: 1; padding: 1.5rem; overflow: auto;">
        <div v-if="error" style="padding: 1rem; color: var(--color-danger);">
          {{ error }}
        </div>
        <div v-else-if="!allData.length && !loading" style="padding: 2rem; text-align: center; color: var(--text-faint); font-size: 0.95rem;">
          Click <strong style="color: var(--text-secondary);">Load Data</strong> to begin.
        </div>
        <template v-else>
          <KpiCards
            v-if="showKpiCards"
            :data="filteredData"
            :field-map="fieldMap"
            :measure-fields="measureFields"
            :labels="kpiLabels"
          />

          <div
            v-if="showChart && selectionLabel"
            style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; padding: 0.5rem 0.75rem; background: var(--bg-selection-banner); border: 1px solid var(--border-selection); border-radius: 6px; font-size: 0.85rem; color: var(--color-accent-dark);"
          >
            <span>Chart filtered to: <strong>{{ selectionLabel }}</strong></span>
            <a
              href="#"
              style="color: var(--color-accent); text-decoration: none; font-size: 0.8rem;"
              @click.prevent="selectedRow = null"
            >Clear</a>
          </div>

          <DataChart
            v-if="showChart"
            :data="chartData"
            :field-map="fieldMap"
            :measure-fields="measureFields"
          />
          <RecordTable
            v-if="showTable"
            :data="filteredData"
            :field-map="fieldMap"
            :measure-fields="measureFields"
            :table-fields="tableFields"
            :show-totals="showTableTotals"
            :selection="selectedRow"
            @update:selection="selectedRow = $event"
          />
        </template>
      </div>

    </div>

  </div>
</template>
