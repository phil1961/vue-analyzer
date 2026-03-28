// Path:    src/main.js
// Date:    2026-03-24
// Version: v1.1
import { createApp } from 'vue'
import App from './App.vue'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'

import { siteConfig } from './siteConfig.js'

document.title = siteConfig.siteTitle

const app = createApp(App)
app.use(PrimeVue, { theme: { preset: Aura } })
app.mount('#app')
