/* -----------------------------------------
   File: src/useAuth.js
   App Version: 1.2.0 | File Version: 1.1.0
   Last Modified: 2026-03-28
   ----------------------------------------- */
// Authentication composable.
// On mount, attempts to verify the user.  Currently uses a mock
// controlled by siteConfig.authMockResult.  Replace the mock with
// a real fetch to siteConfig.authUrl when ready.

import { ref } from 'vue'
import { siteConfig } from './siteConfig.js'

export function useAuth() {
  const user       = ref(null)    // { name, team, org } on success
  const denied     = ref(false)
  const loggedOut  = ref(false)
  const checking   = ref(true)
  const denyReason = ref('')

  async function verify() {
    checking.value   = true
    denied.value     = false
    loggedOut.value  = false
    user.value       = null
    denyReason.value = ''

    try {
      // ── Mock implementation ──────────────────────────────
      // Replace this block with a real fetch when auth is ready:
      //   const res = await fetch(siteConfig.authUrl, { credentials: 'include' })
      //   if (!res.ok) throw new Error(`HTTP ${res.status}`)
      //   const data = await res.json()
      //   if (!data.name) throw new Error('Invalid response')
      //   user.value = data

      const mock = siteConfig.authMockResult

      if (mock === 'error') {
        throw new Error('HTTP 403 Forbidden')
      }

      if (mock === 'denied') {
        // Simulates a 200 with empty/invalid body
        throw new Error('Authentication failed: no valid user in response')
      }

      // mock === 'success'
      const mockUser = siteConfig.authMockUser
      if (!mockUser?.name) {
        throw new Error('Authentication failed: empty user data')
      }
      user.value = { ...mockUser }
      // ── End mock ─────────────────────────────────────────

    } catch (err) {
      denied.value     = true
      denyReason.value = err.message
      user.value       = null
    }

    checking.value = false
  }

  function logout() {
    // ── Mock implementation ──────────────────────────────
    // Replace with a real logout when auth is ready:
    //   await fetch(siteConfig.authUrl + '/logout', { method: 'POST', credentials: 'include' })
    user.value      = null
    denied.value    = false
    loggedOut.value = true
    // ── End mock ─────────────────────────────────────────
  }

  return { user, denied, loggedOut, checking, denyReason, verify, logout }
}
