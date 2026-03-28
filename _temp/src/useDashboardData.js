/* -----------------------------------------
   File: src/useDashboardData.js
   App Version: 1.2.0 | File Version: 1.0.0
   Last Modified: 2026-03-27
   ----------------------------------------- */
// Shared composable — loads data for any dashboard given its
// cacheUrl, apiUrl, and label (from its fieldMap).

import { ref } from 'vue'
import { loadData } from './dataLoader.js'

export function useDashboardData(cacheUrl, apiUrl, dashboardLabel, fieldMap) {
  const allData    = ref([])
  const loading    = ref(false)
  const error      = ref(null)
  const dataSource = ref(null)
  const cachedAt   = ref(null)

  async function fetchAll() {
    loading.value = true
    error.value   = null

    if (cacheUrl) {
      try {
        const result     = await loadData(cacheUrl, fieldMap)
        allData.value    = result.records
        dataSource.value = 'cache'
        cachedAt.value   = result.cachedAt
        loading.value    = false
        return
      } catch (cacheErr) {
        console.warn(`${dashboardLabel} cache failed:`, cacheErr.message, '— trying API')
      }
    }

    if (apiUrl) {
      try {
        const result     = await loadData(apiUrl, fieldMap)
        allData.value    = result.records
        dataSource.value = 'api'
        cachedAt.value   = null
        loading.value    = false
        return
      } catch (apiErr) {
        console.warn(`${dashboardLabel} API failed:`, apiErr.message)
      }
    }

    error.value   = `${dashboardLabel}: No data available. Check cache file or API.`
    allData.value = []
    loading.value = false
  }

  return { allData, loading, error, dataSource, cachedAt, fetchAll }
}
