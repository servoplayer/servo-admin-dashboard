import { Ban, CheckCircle2, Clock3, KeyRound, PauseCircle } from 'lucide-react'

// Effective states computed by the API (src/services/activationCodes.js).
export const CODE_STATUSES = [
  { value: 'unused', label: 'Unused', tone: 'brand', icon: KeyRound, hint: 'Ready to activate' },
  { value: 'activated', label: 'Activated', tone: 'success', icon: CheckCircle2, hint: 'In service on a device' },
  { value: 'expired', label: 'Expired', tone: 'warning', icon: Clock3, hint: 'Validity or service period over' },
  { value: 'suspended', label: 'Suspended', tone: 'neutral', icon: PauseCircle, hint: 'Devices refused until reactivated' },
  { value: 'revoked', label: 'Revoked', tone: 'danger', icon: Ban, hint: 'Permanently cancelled' },
]

export const statusMeta = (value) => CODE_STATUSES.find((s) => s.value === value) ?? { value, label: value || 'Unknown', tone: 'neutral' }

/** 1234567890 -> 1234-5678-90 for reading out loud. */
export const groupCode = (code = '') => String(code).replace(/(.{4})(?=.)/g, '$1-')

export const DURATION_PRESETS = [
  { value: 30, label: '1 month' },
  { value: 90, label: '3 months' },
  { value: 180, label: '6 months' },
  { value: 365, label: '1 year' },
  { value: 730, label: '2 years' },
]

export const durationLabel = (days) => {
  const preset = DURATION_PRESETS.find((p) => p.value === Number(days))
  return preset ? preset.label : days ? `${days} days` : '—'
}
