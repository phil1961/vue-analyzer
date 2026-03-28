<!--
  File: src/App.vue
  App Version: 1.2.0 | File Version: 1.5.0
  Last Modified: 2026-03-28
-->
<script setup>
import { ref, computed, onMounted } from 'vue'
import NavBar from './NavBar.vue'
import DocsViewer from './DocsViewer.vue'
import DashboardWrapper from './DashboardWrapper.vue'
import AccessDenied from './AccessDenied.vue'
import LoggedOut from './LoggedOut.vue'
import { useAuth } from './useAuth.js'
import { useTheme } from './useTheme.js'
import { siteConfig, dashboards, docs } from './siteConfig.js'

// --- Theme ---
const { init: initTheme } = useTheme()
onMounted(() => initTheme())

// --- Auth ---
const authEnabled = siteConfig.showAuth !== false
const { user, denied, loggedOut, checking, denyReason, verify, logout } = useAuth()
onMounted(() => { if (authEnabled) verify() })

// --- Navigation ---
const currentView      = ref('dashboard')
const currentDashboard = ref('dashboard1')
const currentDoc       = ref(docs.default)

function switchDashboard(key) {
  currentDashboard.value = key
  currentView.value      = 'dashboard'
}

function goToDocs(doc = 'README') {
  currentDoc.value  = doc
  currentView.value = 'docs'
}

function goToDashboard() {
  currentView.value = 'dashboard'
}

const activeConfig = computed(() =>
  dashboards.find(d => d.key === currentDashboard.value)?.config ?? null
)

</script>

<template>
  <!-- Loading spinner while auth check runs -->
  <div v-if="authEnabled && checking" style="
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: var(--bg-page);
    color: var(--text-muted);
    font-size: 0.95rem;
  ">
    Verifying access...
  </div>

  <!-- Logged out (friendly goodbye) -->
  <LoggedOut v-else-if="authEnabled && loggedOut" @login="verify" />

  <!-- Access denied -->
  <AccessDenied v-else-if="authEnabled && denied" :reason="denyReason" />

  <!-- Authenticated — full app -->
  <div v-else style="display: flex; flex-direction: column; min-height: 100vh;">

    <!-- Top nav bar — always visible -->
    <NavBar
      :dashboards="dashboards"
      :docs="docs"
      :current="currentDashboard"
      :current-view="currentView"
      :user="authEnabled ? user : null"
      @switch="switchDashboard"
      @go-docs="goToDocs()"
      @logout="logout"
    />

    <!-- Docs viewer -->
    <DocsViewer
      v-if="currentView === 'docs'"
      :doc="currentDoc"
      :pages="docs.pages"
      @go-dashboard="goToDashboard"
      @go-doc="goToDocs"
    />

    <!-- Dashboard panels — keep-alive preserves state across tab switches -->
    <keep-alive v-if="currentView !== 'docs'">
      <DashboardWrapper
        :key="currentDashboard"
        :config="activeConfig"
        @go-docs="goToDocs"
      />
    </keep-alive>

  </div>
</template>
