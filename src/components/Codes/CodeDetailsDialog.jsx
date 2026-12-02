import { useEffect, useState } from 'react'
import { Ban, ListVideo, MonitorSmartphone, Pause, Pencil, Play, RotateCcw, Send, Trash2 } from 'lucide-react'
import Modal, { ConfirmDialog } from '../ui/Modal'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { ErrorState, Skeleton } from '../ui/States'
import CopyButton from '../ui/CopyButton'
import { codesApi } from '../../lib/services'
import { invalidate } from '../../lib/resource'
import { notify } from '../../lib/notify'
import { formatDate, formatDeviceType } from '../../lib/format'
import { durationLabel, groupCode, statusMeta } from './codeStatus'
import { managerIdsOf, useManagers } from '../../lib/dashboardData'

const ACTION_TEXT = {
  'codes.generate': 'Generated',
  'codes.redeem': 'Redeemed on a device',
  'codes.revoke': 'Revoked',
  'codes.suspend': 'Suspended',
  'codes.reactivate': 'Reactivated',
  'codes.resetDevice': 'Device binding reset',
  'codes.removeDevice': 'Device removed',
  'codes.changePlaylist': 'Playlist changed',
  'codes.transfer': 'Assigned to another account',
  'codes.update': 'Settings changed',
  'codes.provision': 'Playlist delivered',
}

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-[13px]">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-fg">{children}</dd>
    </div>
  )
}

/**
 * Everything about one activation code and every action an administrator may
 * take on it. Each action calls the existing /admin/codes/:id/... endpoint;
 * the server enforces the state rules and records an audit entry.
 */
export default function CodeDetailsDialog({ codeId, onClose, playlists, resellers }) {
  const [state, setState] = useState({ loading: true, error: '', data: null })
  const [mode, setMode] = useState(null) // 'playlist' | 'transfer' | 'edit'
  const [confirm, setConfirm] = useState(null) // { kind, userId? }
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({})
  const [version, setVersion] = useState(0)
  const managers = useManagers()

  useEffect(() => {
    if (!codeId) return
    let alive = true
    setState((s) => ({ ...s, loading: true, error: '' }))
    codesApi.details(codeId).then((res) => {
      if (!alive) return
      setState({ loading: false, error: res.ok ? '' : res.message, data: res.ok ? res.data : null })
    })
    return () => {
      alive = false
    }
  }, [codeId, version])

  useEffect(() => {
    setMode(null)
    setConfirm(null)
  }, [codeId])

  const code = state.data?.code
  const logs = state.data?.logs ?? []
  const meta = statusMeta(code?.status)

  const done = (res, fallback) => {
    setBusy(false)
    if (!res.ok) {
      notify.error(res.message)
      return false
    }
    notify.success(res.data?.message || fallback)
    invalidate('codes')
    setVersion((v) => v + 1)
    setMode(null)
    setConfirm(null)
    return true
  }

  const runConfirm = async () => {
    if (!confirm) return
    setBusy(true)
    const id = code._id
    const map = {
      revoke: () => codesApi.revoke(id),
      suspend: () => codesApi.suspend(id),
      reactivate: () => codesApi.reactivate(id),
      resetDevice: () => codesApi.resetDevice(id, confirm.userId),
      removeDevice: () => codesApi.removeDevice(id, confirm.userId),
    }
    done(await map[confirm.kind](), 'Done')
  }

  const submitMode = async () => {
    setBusy(true)
    if (mode === 'playlist') {
      if (!form.providerPlaylistId) return setBusy(false) || notify.error('Choose a playlist.')
      return done(await codesApi.changePlaylist(code._id, form.providerPlaylistId), 'Playlist changed')
    }
    if (mode === 'transfer') {
      if (!form.ownerId) return setBusy(false) || notify.error('Choose an account.')
      return done(await codesApi.transfer(code._id, form.ownerId), 'Code assigned')
    }
    const body = {}
    if (String(form.deviceLimit) !== String(code.deviceLimit)) body.deviceLimit = Number(form.deviceLimit)
    if ((form.note ?? '') !== (code.note ?? '')) body.note = form.note
    if (form.serviceEndsAt && form.serviceEndsAt !== (code.serviceEndsAt || '').slice(0, 10)) body.serviceEndsAt = form.serviceEndsAt
    if (!Object.keys(body).length) {
      setBusy(false)
      setMode(null)
      return
    }
    return done(await codesApi.update(code._id, body), 'Code updated')
  }

  const openMode = (next) => {
    setForm({
      providerPlaylistId: '',
      ownerId: '',
      deviceLimit: code.deviceLimit,
      note: code.note ?? '',
      serviceEndsAt: code.serviceEndsAt ? String(code.serviceEndsAt).slice(0, 10) : '',
    })
    setMode(next)
  }

  const final = code?.status === 'revoked'
  const managerIds = managerIdsOf(managers)
  const owners = (resellers.data?.allResellers ?? []).filter((r) => !r.block && !managerIds.has(r._id))

  const CONFIRM_TEXT = {
    revoke: { title: 'Revoke this code?', body: 'It can never be used again and every device it activated loses the playlist.', label: 'Revoke code' },
    suspend: { title: 'Suspend this code?', body: 'Its devices are refused until you reactivate it.', label: 'Suspend', tone: 'primary' },
    reactivate: { title: 'Reactivate this code?', body: 'Its devices get access again.', label: 'Reactivate', tone: 'primary' },
    resetDevice: { title: 'Reset this device?', body: 'Use after the app was reinstalled. The same code must be entered on the device again. No slot is used.', label: 'Reset device', tone: 'primary' },
    removeDevice: { title: 'Remove this device?', body: 'The device loses the playlist and its slot becomes free for another device.', label: 'Remove device' },
  }
  const ct = confirm ? CONFIRM_TEXT[confirm.kind] : null

  return (
    <>
      <Modal
        open={Boolean(codeId)}
        onClose={onClose}
        busy={busy}
        size="lg"
        title={code ? <span className="font-mono tracking-wider">{groupCode(code.code)}</span> : 'Activation code'}
        description={code ? `${code.kind === 'protected' ? 'Protected' : 'Legacy'} code · created ${formatDate(code.createdAt, { withTime: true })}` : undefined}
        onSubmit={mode ? submitMode : undefined}
        footer={
          mode ? (
            <>
              <Button variant="secondary" onClick={() => setMode(null)} disabled={busy}>Back</Button>
              <Button type="submit" loading={busy}>Save</Button>
            </>
          ) : (
            <Button variant="secondary" onClick={onClose}>Close</Button>
          )
        }
      >
        {state.loading && !code ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : state.error ? (
          <ErrorState message={state.error} onRetry={() => setVersion((v) => v + 1)} />
        ) : mode === 'playlist' ? (
          <Field label="New playlist" required hint="Devices already activated load it the next time the app starts.">
            {(p) => (
              <Select {...p} value={form.providerPlaylistId} onChange={(e) => setForm({ ...form, providerPlaylistId: e.target.value })}>
                <option value="">Choose a playlist</option>
                {(playlists.data?.playlists ?? [])
                  .filter((pl) => pl._id !== code.providerPlaylistId)
                  .map((pl) => <option key={pl._id} value={pl._id}>{pl.name}</option>)}
              </Select>
            )}
          </Field>
        ) : mode === 'transfer' ? (
          <Field label="Assign to" required hint="Only unused codes can be reassigned.">
            {(p) => (
              <Select {...p} value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
                <option value="">Choose a reseller</option>
                {owners.map((r) => <option key={r._id} value={r._id}>{r.userName || r.email}{r.createdBy ? ' (sub-reseller)' : ''}</option>)}
              </Select>
            )}
          </Field>
        ) : mode === 'edit' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Devices per code" hint={`At least ${code.activatedCount} (already activated).`}>
              {(p) => <Input {...p} inputMode="numeric" value={form.deviceLimit} onChange={(e) => setForm({ ...form, deviceLimit: e.target.value })} />}
            </Field>
            <Field label="Service ends" hint={code.serviceEndsAt ? 'Devices follow this date.' : 'Set after the first activation.'}>
              {(p) => <Input {...p} type="date" disabled={!code.serviceEndsAt} value={form.serviceEndsAt} onChange={(e) => setForm({ ...form, serviceEndsAt: e.target.value })} />}
            </Field>
            <Field label="Note" className="sm:col-span-2">
              {(p) => <Textarea {...p} rows={2} maxLength={120} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />}
            </Field>
          </div>
        ) : (
          code && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={meta.tone}>{meta.label}</Badge>
                <CopyButton value={code.code} label="Copy code" showLabel />
                <div className="ml-auto flex flex-wrap gap-1.5">
                  {code.status === 'suspended' ? (
                    <Button size="sm" variant="secondary" icon={Play} onClick={() => setConfirm({ kind: 'reactivate' })}>Reactivate</Button>
                  ) : (
                    !final && <Button size="sm" variant="secondary" icon={Pause} onClick={() => setConfirm({ kind: 'suspend' })}>Suspend</Button>
                  )}
                  {!final && <Button size="sm" variant="danger-ghost" icon={Ban} onClick={() => setConfirm({ kind: 'revoke' })}>Revoke</Button>}
                </div>
              </div>

              <dl className="divide-y divide-line rounded-lg border border-line px-3.5">
                <Row label="Playlist">{code.playlistName || (code.kind === 'legacy' ? 'Stored on the code (legacy)' : '—')}</Row>
                <Row label="Owner">{code.ownerName || (code.generatedByType === 'admin' ? 'Administrators' : code.generatedByName || '—')}</Row>
                <Row label="Generated by">{code.generatedByName || '—'}</Row>
                <Row label="Devices">{code.activatedCount} of {code.deviceLimit}</Row>
                <Row label="Service period">{durationLabel(code.durationDays)}</Row>
                <Row label="Service ends">{code.serviceEndsAt ? formatDate(code.serviceEndsAt) : 'Starts at first activation'}</Row>
                <Row label="Use before">{code.expiresAt ? formatDate(code.expiresAt) : 'No limit'}</Row>
                {code.note && <Row label="Note">{code.note}</Row>}
              </dl>

              {!final && (
                <div className="flex flex-wrap gap-2">
                  {code.kind === 'protected' && <Button size="sm" variant="secondary" icon={ListVideo} onClick={() => openMode('playlist')}>Change playlist</Button>}
                  {code.status === 'unused' && <Button size="sm" variant="secondary" icon={Send} onClick={() => openMode('transfer')}>Assign to reseller</Button>}
                  <Button size="sm" variant="secondary" icon={Pencil} onClick={() => openMode('edit')}>Edit settings</Button>
                </div>
              )}

              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Devices</h3>
                {code.devices?.length ? (
                  <ul className="space-y-1.5">
                    {code.devices.map((d) => (
                      <li key={d.userId} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
                        <MonitorSmartphone size={15} className="text-electric" aria-hidden="true" />
                        <span className="font-mono text-[13px] text-fg">{d.macAddress || '—'}</span>
                        <span className="text-xs text-muted">{formatDeviceType(d.deviceType)} · since {formatDate(d.activatedAt)}{d.lastSeenAt ? ` · seen ${formatDate(d.lastSeenAt)}` : ''}</span>
                        {!final && (
                          <span className="ml-auto flex gap-1">
                            <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setConfirm({ kind: 'resetDevice', userId: d.userId })}>Reset</Button>
                            <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => setConfirm({ kind: 'removeDevice', userId: d.userId })}>Remove</Button>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-muted">No device has redeemed this code yet.</p>
                )}
              </section>

              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">History</h3>
                {logs.length ? (
                  <ol className="space-y-1.5">
                    {logs.map((l) => (
                      <li key={l._id} className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                        <span className={l.result === 'succeeded' ? 'font-medium text-fg' : 'font-medium text-danger'}>
                          {ACTION_TEXT[l.action] || l.action}{l.result !== 'succeeded' ? ' (refused)' : ''}
                        </span>
                        <span className="text-xs text-muted">
                          {[l.actorRole, l.macAddress, l.reason].filter(Boolean).join(' · ')} — {formatDate(l.createdAt, { withTime: true })}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[13px] text-muted">No recorded events.</p>
                )}
              </section>
            </div>
          )
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={busy}
        title={ct?.title}
        description={ct?.body}
        confirmLabel={ct?.label}
        tone={ct?.tone === 'primary' ? 'primary' : 'danger'}
      />
    </>
  )
}
