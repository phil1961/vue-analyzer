<!--
  File: src/LoggedOut.vue
  App Version: 1.2.0 | File Version: 1.0.0
  Last Modified: 2026-03-28
-->
<script setup>
import { siteConfig } from './siteConfig.js'

const emit = defineEmits(['login'])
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
    <div style="
      background: var(--bg-surface);
      border-radius: var(--radius-card);
      padding: 3rem;
      max-width: 440px;
      width: 100%;
      text-align: center;
      box-shadow: var(--shadow-card);
    ">
      <div style="font-size: 3rem; margin-bottom: 1rem;">
        &#128075;
      </div>
      <h1 style="margin: 0 0 0.5rem; font-size: 1.5rem; color: var(--text-primary);">
        You're signed out
      </h1>
      <p style="color: var(--text-muted); margin-bottom: 2rem; line-height: 1.6;">
        Thanks for using {{ siteConfig.siteTitle }}. See you next time!
      </p>
      <button
        style="
          padding: 0.6rem 1.5rem;
          border: none;
          border-radius: var(--radius-card, 6px);
          background: var(--color-accent);
          color: #fff;
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.15s;
        "
        @mouseenter="$event.target.style.opacity = '0.85'"
        @mouseleave="$event.target.style.opacity = '1'"
        @click="emit('login')"
      >
        Sign back in
      </button>
    </div>
  </div>
</template>
