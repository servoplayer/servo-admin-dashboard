import { useEffect, useState } from 'react'
import { Eye, Lock } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Input, PasswordInput, Select } from '../ui/Field'
import { Callout } from '../ui/States'
import { providerPlaylistsApi } from '../../lib/services'
import { invalidate } from '../../lib/resource'
import { notify } from '../../lib/notify'
import { cleanConfig, emptyConfig, PLAYLIST_TYPES, validateConfig } from '../../lib/playlists'
import { cx } from '../ui/cx'
import { managerIdsOf, useManagers } from '../../lib/dashboardData'

/**
 * Create or edit a protected playlist. When editing, the connection details
 * are left untouched unless the administrator chooses to replace them (or
 * explicitly loads the current values, which the server audits).
 */
export function PlaylistFormDialog({ open, playlist, onClose }) {
  const isEdit = Boolean(playlist)
  const [name, setName] = useState('')
  const [type, setType] = useState('xtream')
  const [status, setStatus] = useState('active')
  const [validUntil, setValidUntil] = useState('')
  const [config, setConfig] = useState(emptyConfig('xtream'))
  const [replaceDetails, setReplaceDetails] = useState(true)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [revealing, setRevealing] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(playlist?.name ?? '')
    setType(playlist?.type ?? 'xtream')
    setStatus(playlist?.status ?? 'active')
    setValidUntil(playlist?.validUntil ? String(playlist.validUntil).slice(0, 10) : '')
    setConfig(emptyConfig(playlist?.type ?? 'xtream'))
    setReplaceDetails(!playlist)
    setErrors({})
  }, [open, playlist])

  const changeType = (next) => {
    setType(next)
    setConfig(emptyConfig(next))
    setErrors({})
  }

  const setField = (key) => (e) => {
    setConfig((c) => ({ ...c, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }

  const loadCurrent = async () => {
    setRevealing(true)
    const res = await providerPlaylistsApi.reveal(playlist._id)
    setRevealing(false)
    if (!res.ok) return notify.error(res.message)
    setType(res.data.type)
    setConfig({ ...emptyConfig(res.data.type), ...res.data.config })
    setReplaceDetails(true)
  }

  const submit = async () => {
    const found = {}
    if (!name.trim() || name.trim().length > 60) found.name = 'Enter a name of at most 60 characters.'
    if (replaceDetails) Object.assign(found, validateConfig(type, config))
    setErrors(found)
    if (Object.keys(found).length) return

    const body = { name: name.trim(), status, validUntil: validUntil || null }
    if (replaceDetails) Object.assign(body, { type, config: cleanConfig(type, config) })
    setBusy(true)
    const res = isEdit ? await providerPlaylistsApi.update(playlist._id, body) : await providerPlaylistsApi.create(body)
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success(res.data?.message || 'Saved')
    invalidate('playlists')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={isEdit ? 'Edit playlist' : 'Add a protected playlist'}
      description="Connection details are encrypted on the server. Customers and devices only ever see the playlist name."
      onSubmit={submit}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy} icon={Lock}>{isEdit ? 'Save changes' : 'Add playlist'}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required error={errors.name} className="sm:col-span-2" hint="Shown to resellers and on the customer's device.">
          {(p) => <Input {...p} maxLength={60} value={name} onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })) }} placeholder="e.g. Family Pack" />}
        </Field>
        <Field label="Status">
          {(p) => (
            <Select {...p} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option>
              <option value="disabled">Disabled (no new codes, devices refused)</option>
            </Select>
          )}
        </Field>
        <Field label="Valid until" hint="Optional. After this date no new codes can use it.">
          {(p) => <Input {...p} type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />}
        </Field>
      </div>

      <div className="mt-5 rounded-xl border border-line bg-surface-2/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-fg">
            <Lock size={15} className="text-electric" aria-hidden="true" /> Connection details
          </p>
          {isEdit && !replaceDetails && (
            <div className="flex gap-1.5">
              <Button size="sm" variant="ghost" icon={Eye} loading={revealing} onClick={loadCurrent}>Load current</Button>
              <Button size="sm" variant="secondary" onClick={() => setReplaceDetails(true)}>Replace</Button>
            </div>
          )}
        </div>

        {isEdit && !replaceDetails ? (
          <p className="text-[13px] text-muted">
            Stored encrypted ({playlist.type === 'xtream' ? 'Xtream Codes' : 'M3U'}{playlist.hasEpg ? ', with EPG' : ''}). They stay unchanged unless you replace them.
            Loading the current values is recorded in the audit log.
          </p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Playlist type">
              {PLAYLIST_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={type === t.value}
                  onClick={() => changeType(t.value)}
                  className={cx(
                    'rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors',
                    type === t.value ? 'bg-brand text-brand-fg' : 'bg-surface text-muted ring-1 ring-inset ring-line hover:text-fg',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {type === 'xtream' ? (
                <>
                  <Field label="Server address" required error={errors.host} className="sm:col-span-2">
                    {(p) => <Input {...p} value={config.host} onChange={setField('host')} placeholder="http://server.example.com:8080" autoComplete="off" />}
                  </Field>
                  <Field label="Username" required error={errors.username}>
                    {(p) => <Input {...p} value={config.username} onChange={setField('username')} autoComplete="off" />}
                  </Field>
                  <Field label="Password" required error={errors.password}>
                    {(p) => <PasswordInput {...p} value={config.password} onChange={setField('password')} autoComplete="new-password" />}
                  </Field>
                </>
              ) : (
                <Field label="M3U URL" required error={errors.url} className="sm:col-span-2">
                  {(p) => <Input {...p} value={config.url} onChange={setField('url')} placeholder="https://example.com/playlist.m3u" autoComplete="off" />}
                </Field>
              )}
              <Field label="EPG URL" error={errors.epgUrl} className="sm:col-span-2" hint="Optional programme guide.">
                {(p) => <Input {...p} value={config.epgUrl} onChange={setField('epgUrl')} placeholder="https://example.com/epg.xml" autoComplete="off" />}
              </Field>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

/**
 * Which resellers / sub-resellers may generate codes with a playlist
 * (POST /admin/playlists/:id/assign replaces the full list).
 */
export function AssignDialog({ playlist, resellers, onClose }) {
  const [selected, setSelected] = useState(new Set())
  const [filter, setFilter] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (playlist) setSelected(new Set((playlist.assignedTo ?? []).map((a) => a._id)))
    setFilter('')
  }, [playlist])

  // Distributor managers cannot use playlists; the API would refuse them.
  const managers = managerIdsOf(useManagers())
  const all = (resellers.data?.allResellers ?? []).filter((r) => !managers.has(r._id))
  const shown = all.filter((r) => `${r.userName ?? ''} ${r.email ?? ''}`.toLowerCase().includes(filter.trim().toLowerCase()))
  const toggle = (id) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = async () => {
    setBusy(true)
    const res = await providerPlaylistsApi.assign(playlist._id, [...selected])
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success(res.data?.message || 'Access updated')
    invalidate('playlists')
    onClose()
  }

  return (
    <Modal
      open={Boolean(playlist)}
      onClose={onClose}
      busy={busy}
      title={`Share “${playlist?.name ?? ''}”`}
      description="Selected accounts can generate activation codes for this playlist. They never see its connection details."
      onSubmit={submit}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy}>Save access ({selected.size})</Button>
        </>
      }
    >
      {all.length === 0 && !resellers.loading ? (
        <Callout tone="info">There are no reseller accounts yet.</Callout>
      ) : (
        <>
          <Input aria-label="Filter resellers" placeholder="Filter by name or email" value={filter} onChange={(e) => setFilter(e.target.value)} className="mb-3 h-10" />
          <ul className="scrollbar-thin max-h-[45vh] space-y-1 overflow-y-auto">
            {shown.map((r) => (
              <li key={r._id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-2">
                  <input type="checkbox" checked={selected.has(r._id)} onChange={() => toggle(r._id)} className="h-4 w-4 rounded" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-fg">{r.userName || r.email}</span>
                    <span className="block truncate text-xs text-muted">{r.email}{r.createdBy ? ' · sub-reseller' : ''}{r.block ? ' · blocked' : ''}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}
