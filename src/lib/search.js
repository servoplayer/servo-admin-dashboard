// Pure helper so it can be unit-tested (tests/search.test.js).
const MAC_RE = /^([0-9a-f]{2}[:-]?){5}[0-9a-f]{2}$/i
const CODE_RE = /^[0-9][0-9 -]{4,24}$/

/**
 * Global search, routed by what was typed: a MAC address opens the device
 * check, an activation code opens the codes list, anything else searches the
 * devices list (which matches partial MAC addresses).
 */
export function searchTarget(raw) {
  const q = raw.trim()
  if (!q) return '/layout/customer?tab=devices'
  if (MAC_RE.test(q)) return `/layout/device-lookup?mac=${encodeURIComponent(q)}`
  if (CODE_RE.test(q)) return `/layout/codes?q=${encodeURIComponent(q.replace(/[\s-]/g, ''))}`
  return `/layout/customer?tab=devices&q=${encodeURIComponent(q)}`
}
