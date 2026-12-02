import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, KeyRound } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { Callout } from '../ui/States'
import CopyButton from '../ui/CopyButton'
import { codesApi } from '../../lib/services'
import { invalidate } from '../../lib/resource'
import { notify } from '../../lib/notify'
import { downloadText, toCsv } from '../../lib/download'
import { DURATION_PRESETS, groupCode } from './codeStatus'
import { managerIdsOf, useManagers } from '../../lib/dashboardData'

const EMPTY = { providerPlaylistId: '', ownerId: '', count: '1', deviceLimit: '1', durationDays: '365', expiresInDays: '', note: '' }

function validate(v) {
  const e = {}
  const int = (x) => /^\d+$/.test(String(x).trim())
  if (!v.providerPlaylistId) e.providerPlaylistId = 'Choose the playlist these codes deliver.'
  if (!int(v.count) || +v.count < 1 || +v.count > 500) e.count = 'From 1 to 500 codes.'
  if (!int(v.deviceLimit) || +v.deviceLimit < 1 || +v.deviceLimit > 100) e.deviceLimit = 'From 1 to 100 devices.'
  if (!int(v.durationDays) || +v.durationDays < 1 || +v.durationDays > 3650) e.durationDays = 'From 1 to 3650 days.'
  if (v.expiresInDays !== '' && (!int(v.expiresInDays) || +v.expiresInDays < 1 || +v.expiresInDays > 365)) e.expiresInDays = 'From 1 to 365 days, or leave blank.'
  return e
}

/**
 * Generates protected activation codes (POST /admin/codes). Administrators
 * have no credit balance; a code may be given to a reseller, which then sees
 * and manages it in its own dashboard. The playlist is chosen by name only.
 */
export default function GenerateCodesDialog({ open, onClose, playlists, resellers }) {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (open) {
      setValues(EMPTY)
      setErrors({})
      setResult(null)
    }
  }, [open])

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }

  const playlistList = playlists.data?.playlists ?? []
  const managers = useManagers()
  // Codes can belong to resellers and sub-resellers only (not distributor managers).
  const owners = useMemo(() => {
    const ids = managerIdsOf(managers)
    return (resellers.data?.allResellers ?? []).filter((r) => !r.block && !ids.has(r._id))
  }, [resellers.data, managers])

  const submit = async () => {
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    const res = await codesApi.generate({
      providerPlaylistId: values.providerPlaylistId,
      ownerId: values.ownerId || undefined,
      count: Number(values.count),
      deviceLimit: Number(values.deviceLimit),
      durationDays: Number(values.durationDays),
      expiresInDays: values.expiresInDays === '' ? undefined : Number(values.expiresInDays),
      note: values.note.trim() || undefined,
    })
    setBusy(false)
    if (!res.ok) {
      notify.error(res.message)
      return
    }
    invalidate('codes')
    notify.success(res.data?.message || 'Codes generated')
    setResult(res.data)
  }

  const items = result?.items ?? []
  const csv = () =>
    downloadText(
      `servo-codes-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(
        ['Code', 'Playlist', 'Devices', 'Duration (days)', 'Valid until', 'Note'],
        items.map((i) => [i.code, i.playlistName, i.deviceLimit, i.durationDays, i.expiresAt ? new Date(i.expiresAt).toISOString().slice(0, 10) : '', i.note]),
      ),
    )

  if (result) {
    const all = items.map((i) => i.code).join('\n')
    return (
      <Modal
        open={open}
        onClose={onClose}
        size="lg"
        title={items.length === 1 ? 'Code generated' : `${items.length} codes generated`}
        description="Share each code with one customer. It is entered in the SERVO Player app; the playlist details are never shown."
        footer={
          <>
            <Button variant="secondary" icon={Download} onClick={csv}>Download CSV</Button>
            <Button onClick={onClose}>Done</Button>
          </>
        }
      >
        {result.partial && (
          <Callout tone="warning" className="mb-3" title="Some codes could not be created">
            {result.partial.created} of {result.partial.requested} were created. Generate the rest again.
          </Callout>
        )}
        <div className="flex items-center justify-between pb-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-subtle">Codes</p>
          <CopyButton value={all} label="Copy all" showLabel />
        </div>
        <ul className="scrollbar-thin max-h-[45vh] space-y-1.5 overflow-y-auto">
          {items.map((i) => (
            <li key={i._id} className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
              <KeyRound size={15} className="shrink-0 text-electric" aria-hidden="true" />
              <span className="flex-1 font-mono text-[15px] font-semibold tracking-wider text-fg">{groupCode(i.code)}</span>
              <span className="hidden text-xs text-muted sm:inline">{i.playlistName}</span>
              <CopyButton value={i.code} label="Copy code" />
            </li>
          ))}
        </ul>
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title="Generate activation codes"
      description="Each code delivers one protected playlist to the devices that redeem it."
      onSubmit={submit}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy} icon={KeyRound}>
            Generate {Number(values.count) > 1 ? `${values.count} codes` : 'code'}
          </Button>
        </>
      }
    >
      {!playlists.loading && playlistList.length === 0 ? (
        <Callout tone="warning" title="No usable playlist yet">
          Codes deliver a protected playlist. <Link to="/layout/playlists?new=1" className="font-semibold underline" onClick={onClose}>Add a playlist</Link> first.
        </Callout>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Playlist" required error={errors.providerPlaylistId} className="sm:col-span-2" hint="Only the name is shown; connection details stay encrypted.">
            {(p) => (
              <Select {...p} value={values.providerPlaylistId} onChange={set('providerPlaylistId')} disabled={playlists.loading}>
                <option value="">{playlists.loading ? 'Loading playlists…' : 'Choose a playlist'}</option>
                {playlistList.map((pl) => (
                  <option key={pl._id} value={pl._id}>{pl.name} ({pl.type === 'xtream' ? 'Xtream' : 'M3U'})</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Give the codes to" className="sm:col-span-2" hint="A reseller can only receive codes for playlists shared with it.">
            {(p) => (
              <Select {...p} value={values.ownerId} onChange={set('ownerId')} disabled={resellers.loading}>
                <option value="">Keep with administrators</option>
                {owners.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.userName || r.email}{r.createdBy ? ' (sub-reseller)' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Number of codes" required error={errors.count}>
            {(p) => <Input {...p} inputMode="numeric" value={values.count} onChange={set('count')} />}
          </Field>
          <Field label="Devices per code" required error={errors.deviceLimit}>
            {(p) => <Input {...p} inputMode="numeric" value={values.deviceLimit} onChange={set('deviceLimit')} />}
          </Field>
          <Field label="Service period" required error={errors.durationDays} hint="Starts at the first activation.">
            {(p) => (
              <Select {...p} value={values.durationDays} onChange={set('durationDays')}>
                {DURATION_PRESETS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Must be used within (days)" error={errors.expiresInDays} hint="Blank: the code never expires unused.">
            {(p) => <Input {...p} inputMode="numeric" placeholder="e.g. 30" value={values.expiresInDays} onChange={set('expiresInDays')} />}
          </Field>
          <Field label="Note" className="sm:col-span-2" hint="Visible to administrators and the code's owner. Max 120 characters.">
            {(p) => <Textarea {...p} rows={2} maxLength={120} value={values.note} onChange={set('note')} />}
          </Field>
        </div>
      )}
    </Modal>
  )
}
