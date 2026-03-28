<!--
  File: src/DashboardWrapper.vue
  App Version: 1.2.0 | File Version: 1.1.0
  Last Modified: 2026-03-28
-->
<script setup>
import DashboardShell from './DashboardShell.vue'
import { useDashboardData } from './useDashboardData.js'
import { resolveFieldMap, measureFields, tableFields, filterableFields } from './fieldMapUtils.js'

const props = defineProps({
  config: { type: Object, required: true }
})

const emit = defineEmits(['go-docs'])

const c = props.config
const fm = resolveFieldMap(c.fieldMap)

const { allData, loading, error, dataSource, cachedAt, fetchAll } =
  useDashboardData(c.cacheUrl, c.apiUrl, c.dashboardLabel, fm)
</script>

<template>
  <DashboardShell
    :all-data="allData"
    :loading="loading"
    :error="error"
    :data-source="dataSource"
    :cached-at="cachedAt"
    :fetch-all="fetchAll"
    :field-map="fm"
    :measure-fields="measureFields(fm)"
    :table-fields="tableFields(fm)"
    :filterable-fields="filterableFields(fm)"
    :show-kpi-cards="c.showKpiCards ?? true"
    :show-chart="c.showChart ?? true"
    :show-table="c.showTable ?? true"
    :show-table-totals="c.showTableTotals ?? true"
    :kpi-labels="c.kpiLabels ?? {}"
    :auto-load="c.autoLoad ?? false"
    :dashboard-icon="c.dashboardIcon ?? ''"
    @go-docs="emit('go-docs', $event)"
  />
</template>
