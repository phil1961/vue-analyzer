<!--
  File: src/AccessDenied.vue
  App Version: 1.2.0 | File Version: 1.1.0
  Last Modified: 2026-03-28
-->
<script setup>
import { siteConfig } from './siteConfig.js'

defineProps({
  reason: { type: String, default: '' }
})
</script>

<template>
  <div style="
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: var(--bg-page);
    padding: 2rem;
  ">
    <div :style="{
      background: 'var(--bg-surface)',
      borderRadius: 'var(--radius-card)',
      padding: '3rem',
      maxWidth: '480px',
      width: '100%',
      textAlign: 'center',
      boxShadow: 'var(--shadow-card)'
    }">
      <div style="font-size: 3rem; margin-bottom: 1rem; color: var(--color-danger);">
        &#9888;
      </div>
      <h1 style="margin: 0 0 0.5rem; font-size: 1.5rem; color: var(--text-primary);">
        Access Denied
      </h1>
      <p style="color: var(--text-muted); margin-bottom: 2rem; line-height: 1.6;">
        You do not have permission to access this application.
        Please contact the support team below for assistance.
      </p>

      <div style="
        background: var(--bg-surface-alt);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-card);
        padding: 1.25rem;
        text-align: left;
      ">
        <div style="font-weight: 600; color: var(--text-secondary); margin-bottom: 0.75rem;">
          {{ siteConfig.authContactName }}
        </div>
        <div style="color: var(--text-muted); font-size: 0.9rem; line-height: 1.8;">
          <div>
            <strong>Email:</strong>
            <a :href="'mailto:' + siteConfig.authContactEmail" style="color: var(--color-accent); text-decoration: none;">
              {{ siteConfig.authContactEmail }}
            </a>
          </div>
          <div>
            <strong>Phone:</strong> {{ siteConfig.authContactPhone }}
          </div>
        </div>
      </div>

      <p v-if="reason" style="color: var(--text-faint); font-size: 0.75rem; margin-top: 1.5rem;">
        {{ reason }}
      </p>
    </div>
  </div>
</template>
