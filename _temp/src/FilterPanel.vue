<!--
  File: src/FilterPanel.vue
  App Version: 1.2.0 | File Version: 1.2.2
  Last Modified: 2026-03-27
-->
<script setup>
import { reactive, watch, computed } from 'vue'
import DatePicker from 'primevue/datepicker'
import ListBox from 'primevue/listbox'
import Button from 'primevue/button'

const props = defineProps({
  filterableFields: { type: Array,  required: true },
  dynamicOptions:   { type: Object, default: () => ({}) },
  dateBounds:       { type: Object, default: () => ({}) },
  collapsed:        { type: Boolean, default: false }
})

const emit = defineEmits(['change', 'toggle-collapse'])

function buildFilters() {
  return Object.fromEntries(
    props.filterableFields.flatMap(f => {
      if (f.filterType === 'daterange')                                              return [[`${f.key}From`, null], [`${f.key}To`, null]]
      if (f.filterType === 'multiselect' || f.filterType === 'dynamic-multiselect') return [[f.key, []]]
      return [[f.key, null]]
    })
  )
}

const filters = reactive(buildFilters())

watch(() => props.filterableFields, () => {
  const fresh = buildFilters()
  for (const key of Object.keys(filters)) delete filters[key]
  Object.assign(filters, fresh)
  emit('change', { ...filters })
})

// When dateBounds arrive (data loaded), pre-populate empty date filters
watch(() => props.dateBounds, (bounds) => {
  for (const field of props.filterableFields) {
    if (field.filterType === 'daterange' && bounds[field.key]) {
      const fromKey = `${field.key}From`
      const toKey   = `${field.key}To`
      if (!filters[fromKey]) filters[fromKey] = new Date(bounds[field.key].min + 'T00:00:00')
      if (!filters[toKey])   filters[toKey]   = new Date(bounds[field.key].max + 'T00:00:00')
      emit('change', { ...filters })
    }
  }
}, { deep: true })

function onFilterChange() {
  emit('change', { ...filters })
}

function clearFilters() {
  for (const f of props.filterableFields) {
    if (f.filterType === 'daterange') {
      const bounds = props.dateBounds[f.key]
      if (bounds) {
        filters[`${f.key}From`] = new Date(bounds.min + 'T00:00:00')
        filters[`${f.key}To`]   = new Date(bounds.max + 'T00:00:00')
      } else {
        filters[`${f.key}From`] = null
        filters[`${f.key}To`]   = null
      }
    } else if (f.filterType === 'multiselect' || f.filterType === 'dynamic-multiselect') {
      filters[f.key] = []
    } else {
      filters[f.key] = null
    }
  }
  emit('change', { ...filters })
}

function clearField(f) {
  if (f.filterType === 'daterange') {
    const bounds = props.dateBounds[f.key]
    if (bounds) {
      filters[`${f.key}From`] = new Date(bounds.min + 'T00:00:00')
      filters[`${f.key}To`]   = new Date(bounds.max + 'T00:00:00')
    } else {
      filters[`${f.key}From`] = null
      filters[`${f.key}To`]   = null
    }
  } else if (f.filterType === 'multiselect' || f.filterType === 'dynamic-multiselect') {
    filters[f.key] = []
  } else {
    filters[f.key] = null
  }
  emit('change', { ...filters })
}

function isFieldDirty(f) {
  if (f.filterType === 'daterange') {
    const bounds = props.dateBounds[f.key]
    if (!bounds) return !!(filters[`${f.key}From`] || filters[`${f.key}To`])
    const fromVal = filters[`${f.key}From`]
    const toVal   = filters[`${f.key}To`]
    const fromDirty = fromVal && fromVal.toISOString().split('T')[0] !== bounds.min
    const toDirty   = toVal && toVal.toISOString().split('T')[0] !== bounds.max
    return !!(fromDirty || toDirty)
  }
  if (f.filterType === 'multiselect' || f.filterType === 'dynamic-multiselect') {
    return filters[f.key]?.length > 0
  }
  return filters[f.key] != null
}

function getOptions(f) {
  return f.filterOptions ?? props.dynamicOptions[f.key] ?? []
}
</script>

<template>
  <div :style="{
    width: collapsed ? '40px' : '220px',
    flexShrink: 0,
    background: 'var(--bg-sidebar)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 110px)',
    transition: 'width 0.2s ease',
    overflow: 'hidden'
  }">

    <!-- Header with collapse toggle -->
    <div style="
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.6rem 0.5rem;
      flex-shrink: 0;
      border-bottom: 1px solid var(--border-color);
      min-height: 42px;
    ">
      <span
        v-if="!collapsed"
        style="font-weight: 600; color: var(--text-secondary); font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; padding-left: 0.5rem;"
      >Filters</span>
      <button
        :title="collapsed ? 'Show filters' : 'Hide filters'"
        style="
          background: var(--btn-bg);
          border: 1px solid var(--btn-border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          color: var(--btn-text);
          font-size: 0.85rem;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto;
        "
        @click="emit('toggle-collapse')"
      >{{ collapsed ? '›' : '‹' }}</button>
    </div>

    <!-- Scrollable filter body -->
    <div v-if="!collapsed" style="
      flex: 1;
      overflow-y: auto;
      padding: 1rem 1rem 0.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    ">

    <template v-for="f in filterableFields" :key="f.key">

      <!-- Date range -->
      <template v-if="f.filterType === 'daterange'">
        <div style="display: flex; flex-direction: column; gap: 0.35rem;">
          <label style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">{{ f.label }} From</label>
          <DatePicker
            v-model="filters[`${f.key}From`]"
            dateFormat="yy-mm-dd"
            placeholder="Start date"
            showIcon
            iconDisplay="input"
            style="width: 100%"
            @date-select="onFilterChange"
          />
        </div>
        <div style="display: flex; flex-direction: column; gap: 0.35rem;">
          <label style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">{{ f.label }} To</label>
          <DatePicker
            v-model="filters[`${f.key}To`]"
            dateFormat="yy-mm-dd"
            placeholder="End date"
            showIcon
            iconDisplay="input"
            style="width: 100%"
            @date-select="onFilterChange"
          />
        </div>
        <a
          v-if="isFieldDirty(f)"
          href="#"
          style="font-size: 0.75rem; color: var(--text-muted); text-decoration: none;"
          @click.prevent="clearField(f)"
        >Clear dates</a>
      </template>

      <!-- Dynamic multiselect — searchable, scrollable, for large lists -->
      <div
        v-else-if="f.filterType === 'dynamic-multiselect'"
        style="display: flex; flex-direction: column; gap: 0.35rem;"
      >
        <label style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">
          {{ f.label }}
          <span v-if="filters[f.key]?.length" style="color: var(--color-accent); margin-left: 0.25rem;">
            ({{ filters[f.key].length }} selected)
          </span>
          <span
            v-if="!getOptions(f).length"
            style="color: var(--text-faint); margin-left: 0.25rem; font-style: italic;"
          >
            — load data first
          </span>
        </label>
        <ListBox
          v-model="filters[f.key]"
          :options="getOptions(f)"
          multiple
          filter
          filterPlaceholder="Search..."
          style="width: 100%"
          :listStyle="{ maxHeight: '180px' }"
          @change="onFilterChange"
        />
        <a
          v-if="isFieldDirty(f)"
          href="#"
          style="font-size: 0.75rem; color: var(--text-muted); text-decoration: none;"
          @click.prevent="clearField(f)"
        >Clear</a>
      </div>

      <!-- Multiselect — populated from data -->
      <div
        v-else-if="f.filterType === 'multiselect'"
        style="display: flex; flex-direction: column; gap: 0.35rem;"
      >
        <label style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">
          {{ f.label }}
          <span v-if="filters[f.key]?.length" style="color: var(--color-accent); margin-left: 0.25rem;">
            ({{ filters[f.key].length }} selected)
          </span>
          <span
            v-if="!getOptions(f).length"
            style="color: var(--text-faint); margin-left: 0.25rem; font-style: italic;"
          >
            — load data first
          </span>
        </label>
        <ListBox
          v-model="filters[f.key]"
          :options="getOptions(f)"
          multiple
          style="width: 100%"
          :listStyle="{ maxHeight: 'none' }"
          @change="onFilterChange"
        />
        <a
          v-if="isFieldDirty(f)"
          href="#"
          style="font-size: 0.75rem; color: var(--text-muted); text-decoration: none;"
          @click.prevent="clearField(f)"
        >Clear</a>
      </div>

      <!-- Single select — populated from data -->
      <div v-else-if="f.filterType === 'select'" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">
          {{ f.label }}
          <span v-if="filters[f.key]" style="color: var(--color-accent); margin-left: 0.25rem;">(1 selected)</span>
          <span
            v-if="!getOptions(f).length"
            style="color: var(--text-faint); margin-left: 0.25rem; font-style: italic;"
          >
            — load data first
          </span>
        </label>
        <ListBox
          v-model="filters[f.key]"
          :options="getOptions(f)"
          style="width: 100%"
          :listStyle="{ maxHeight: 'none' }"
          @change="onFilterChange"
        />
        <a
          v-if="filters[f.key]"
          href="#"
          style="font-size: 0.75rem; color: var(--text-muted); text-decoration: none;"
          @click.prevent="filters[f.key] = null; onFilterChange()"
        >Clear</a>
      </div>

    </template>

    </div><!-- end scrollable body -->

    <!-- Fixed footer -->
    <div v-if="!collapsed" style="padding: 0.5rem 1rem; border-top: 1px solid var(--border-color); flex-shrink: 0;">
      <Button
        label="Clear Filters"
        severity="secondary"
        text
        size="small"
        icon="pi pi-times"
        style="width: 100%"
        @click="clearFilters"
      />
    </div>

  </div>
</template>
