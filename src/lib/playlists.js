// A device playlist delivered through an activation code is stored with the
// placeholder URL "managed:<id>"; the real connection details stay encrypted
// on the server and are never shown in the dashboard tables.
export const isManagedUrl = (url) => typeof url === 'string' && url.startsWith('managed:')

export const PLAYLIST_TYPES = [
  { value: 'xtream', label: 'Xtream Codes (server + username + password)' },
  { value: 'm3u', label: 'M3U URL' },
]

/** Empty connection form for a playlist type. */
export const emptyConfig = (type) =>
  type === 'xtream' ? { host: '', username: '', password: '', epgUrl: '' } : { url: '', epgUrl: '' }

/** Only the fields the API accepts for the type, trimmed, without blanks. */
export function cleanConfig(type, config) {
  const keys = type === 'xtream' ? ['host', 'username', 'password', 'epgUrl'] : ['url', 'epgUrl']
  const out = {}
  keys.forEach((k) => {
    const v = (config?.[k] ?? '').trim()
    if (v) out[k] = v
  })
  return out
}

export function validateConfig(type, config) {
  const errors = {}
  const url = /^https?:\/\/\S+$/i
  if (type === 'xtream') {
    if (!url.test((config.host || '').trim())) errors.host = 'Enter the server address, starting with http:// or https://'
    if (!(config.username || '').trim()) errors.username = 'Username is required.'
    if (!(config.password || '').trim()) errors.password = 'Password is required.'
  } else if (!url.test((config.url || '').trim())) {
    errors.url = 'Enter a playlist URL starting with http:// or https://'
  }
  if ((config.epgUrl || '').trim() && !url.test(config.epgUrl.trim())) errors.epgUrl = 'Enter an EPG URL starting with http:// or https://'
  return errors
}
