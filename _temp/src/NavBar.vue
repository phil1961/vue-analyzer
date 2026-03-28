<!--
  File: src/NavBar.vue
  App Version: 1.2.0 | File Version: 1.6.0
  Last Modified: 2026-03-28
-->
<script setup>
import { siteConfig } from './siteConfig.js'

const props = defineProps({
  dashboards:  Array,
  docs:        { type: Object, default: null },
  current:     String,
  currentView: { type: String, default: 'dashboard' },
  user:        { type: Object, default: null }
})

const emit = defineEmits(['switch', 'go-docs', 'logout'])

function isActiveTab(key) {
  return props.currentView === 'dashboard' && props.current === key
}
</script>

<template>
  <div style="
    display: flex;
    align-items: stretch;
    height: 56px;
    padding: 0 2rem;
    gap: 0;
    flex-shrink: 0;
    background: var(--bg-nav);
    border-bottom: 1px solid var(--border-color);
  ">
    <!-- Site image + title -->
    <div style="
      display: flex;
      align-items: center;
      font-weight: 700;
      font-size: 1rem;
      color: var(--text-primary);
      margin-right: 2rem;
      white-space: nowrap;
    ">
      <img
        v-if="siteConfig.siteImage"
        :src="siteConfig.siteImage"
        alt=""
        style="height: 32px; margin-right: 0.5rem; object-fit: contain;"
      />
      <i v-if="siteConfig.siteIcon" :class="siteConfig.siteIcon" style="margin-right: 0.4rem;" />
      {{ siteConfig.siteTitle }}
    </div>

    <!-- Dashboard tabs + Documentation -->
    <div style="display: flex; align-items: stretch; gap: 0.25rem;">
      <button
        v-for="d in dashboards"
        :key="d.key"
        :style="{
          padding: '0 1.25rem',
          border: 'none',
          borderBottom: isActiveTab(d.key) ? '3px solid var(--color-accent)' : '3px solid transparent',
          background: 'transparent',
          color: isActiveTab(d.key) ? 'var(--color-accent)' : 'var(--text-muted)',
          fontWeight: isActiveTab(d.key) ? '600' : '400',
          fontSize: '0.9rem',
          cursor: 'pointer',
          transition: 'all 0.15s',
          whiteSpace: 'nowrap'
        }"
        @click="emit('switch', d.key)"
      >
        <img
          v-if="d.icon"
          :src="d.icon"
          alt=""
          style="height: 24px; margin-right: 0.35rem; object-fit: contain; vertical-align: middle;"
        />{{ d.label }}
      </button>
      <button
        v-if="siteConfig.showDocumentation !== false && docs"
        :style="{
          padding: '0 1.25rem',
          border: 'none',
          borderBottom: currentView === 'docs' ? '3px solid var(--color-accent)' : '3px solid transparent',
          background: 'transparent',
          color: currentView === 'docs' ? 'var(--color-accent)' : 'var(--text-muted)',
          fontWeight: currentView === 'docs' ? '600' : '400',
          fontSize: '0.9rem',
          cursor: 'pointer',
          transition: 'all 0.15s',
          whiteSpace: 'nowrap'
        }"
        @click="emit('go-docs')"
      >
        <img
          v-if="docs.icon"
          :src="docs.icon"
          alt=""
          style="height: 24px; margin-right: 0.35rem; object-fit: contain; vertical-align: middle;"
        />{{ docs.label }}
      </button>
    </div>

    <!-- Spacer -->
    <div style="flex: 1;" />

    <!-- User badge + logout -->
    <div v-if="user" style="display: flex; align-items: center; gap: 0.6rem; white-space: nowrap;">
      <div style="
        width: 32px; height: 32px; border-radius: var(--radius-round);
        background: var(--badge-bg); color: var(--badge-text);
        display: flex; align-items: center; justify-content: center;
        font-weight: 600; font-size: 0.8rem; flex-shrink: 0;
      ">{{ user.name?.split(' ').map(w => w[0]).join('').substring(0, 2) }}</div>
      <div style="display: flex; flex-direction: column; line-height: 1.3;">
        <span style="font-size: 0.82rem; font-weight: 600; color: var(--text-primary);">{{ user.name }}</span>
        <span style="font-size: 0.7rem; color: var(--text-muted);">{{ user.team }} · {{ user.org }}</span>
      </div>
      <button
        style="
          margin-left: 0.5rem;
          padding: 0.3rem 0.7rem;
          border: 1px solid var(--border-color);
          border-radius: var(--radius-card, 6px);
          background: transparent;
          color: var(--text-muted);
          font-size: 0.75rem;
          cursor: pointer;
          transition: all 0.15s;
        "
        @mouseenter="$event.target.style.color = 'var(--color-danger, #ef4444)'; $event.target.style.borderColor = 'var(--color-danger, #ef4444)'"
        @mouseleave="$event.target.style.color = 'var(--text-muted)'; $event.target.style.borderColor = 'var(--border-color)'"
        @click="emit('logout')"
      >
        Log out
      </button>
    </div>
  </div>
</template>
