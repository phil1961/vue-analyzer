<!--
  File: src/RecordTable.vue
  App Version: 1.2.0 | File Version: 1.2.5
  Last Modified: 2026-03-27
-->
<script setup>
import { computed, ref } from 'vue'
import { FilterMatchMode } from '@primevue/core/api'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import { siteConfig } from './siteConfig.js'

const props = defineProps({
  data:          { type: Array,  required: true },
  fieldMap:      { type: Object, required: true },
  measureFields: { type: Array,  required: true },
  tableFields:   { type: Array,  required: true },
  selection:     { type: Object, default: null },
  showTotals:    { type: Boolean, default: true }
})

const emit = defineEmits(['update:selection'])

function label(key) {
  return props.fieldMap[key]?.label ?? key
}

// Resolve sourceField for a given fieldMap key
function src(key) {
  return props.fieldMap[key]?.sourceField ?? key
}

const tableFilters = ref({
  global: { value: '', matchMode: FilterMatchMode.CONTAINS }
})
const dt = ref()
const multiSortMeta = ref([])

function clearSort() {
  multiSortMeta.value = []
}

function onRowSelect(e) {
  emit('update:selection', e.data)
}

function onRowUnselect() {
  emit('update:selection', null)
}

// Build globalFilterFields dynamically — all string-type visible fields
const globalFilterFields = computed(() =>
  props.tableFields
    .filter(k => props.fieldMap[k]?.type === 'string')
    .map(k => src(k))
)

// Find the total-role field key
const totalKey = computed(() =>
  Object.keys(props.fieldMap).find(k => props.fieldMap[k].role === 'total') ?? null
)

const totalSource = computed(() =>
  totalKey.value ? src(totalKey.value) : null
)

const visibleMeasureFields = computed(() =>
  props.measureFields.filter(f => props.tableFields.includes(f))
)

function isMeasureOrTotal(fieldKey) {
  return visibleMeasureFields.value.includes(fieldKey) || fieldKey === totalKey.value
}

const columnTotals = computed(() => {
  const totals = {}
  for (const key of props.measureFields) {
    totals[key] = props.data.reduce((s, r) => s + (r[src(key)] ?? 0), 0)
  }
  if (totalKey.value) {
    totals[totalKey.value] = props.data.reduce((s, r) => s + (r[totalSource.value] ?? 0), 0)
  }
  return totals
})
</script>

<template>
  <div>
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; gap: 0.5rem;">
      <InputText v-model="tableFilters.global.value" placeholder="Search..." />
      <div style="display: flex; gap: 0.5rem;">
        <Button
          v-if="selection"
          label="Clear Selection"
          icon="pi pi-times"
          severity="secondary"
          text
          size="small"
          @click="emit('update:selection', null)"
        />
        <Button
          v-if="multiSortMeta.length"
          label="Clear Sort"
          icon="pi pi-sort-alt-slash"
          severity="secondary"
          text
          size="small"
          @click="clearSort"
        />
        <Button label="Export CSV" icon="pi pi-download" severity="secondary" @click="dt.exportCSV()" />
      </div>
    </div>

    <DataTable
      ref="dt"
      :value="props.data"
      v-model:filters="tableFilters"
      :globalFilterFields="globalFilterFields"
      :selection="selection"
      selectionMode="single"
      dataKey="id"
      :metaKeySelection="false"
      @row-select="onRowSelect"
      @row-unselect="onRowUnselect"
      paginator
      :rows="siteConfig.tableRowsDefault"
      :rowsPerPageOptions="siteConfig.tableRowsOptions"
      v-model:multiSortMeta="multiSortMeta"
      sortMode="multiple"
      removableSort
      resizableColumns
      columnResizeMode="fit"
      stripedRows
      showGridlines
    >
      <template v-for="fieldKey in tableFields" :key="fieldKey">
        <Column
          v-if="isMeasureOrTotal(fieldKey)"
          :field="src(fieldKey)"
          :header="label(fieldKey)"
          sortable
        >
          <template v-if="showTotals" #footer>
            <strong v-if="fieldKey === totalKey">{{ columnTotals[fieldKey] }}</strong>
            <span v-else>{{ columnTotals[fieldKey] }}</span>
          </template>
        </Column>
        <Column
          v-else
          :field="src(fieldKey)"
          :header="label(fieldKey)"
          sortable
        />
      </template>
    </DataTable>
  </div>
</template>
