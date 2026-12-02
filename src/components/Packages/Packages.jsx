import { useEffect, useState } from 'react'
import { ExternalLink, Package, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { Card, PageHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import Modal, { ConfirmDialog } from '../ui/Modal'
import { Field, Input, Select } from '../ui/Field'
import { EmptyState, ErrorState, Skeleton } from '../ui/States'
import { useResource, invalidate } from '../../lib/resource'
import { packagesApi } from '../../lib/services'
import { notify } from '../../lib/notify'
import { formatNumber } from '../../lib/format'
import { cx } from '../ui/cx'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'EGP', 'AED', 'SAR']
const EMPTY = { name: '', credits: '', price: '', currency: 'USD', badge: '', highlighted: false, active: true, sortOrder: '0' }

const money = (value, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value)
  } catch {
    return `${value} ${currency}`
  }
}

function validate(v) {
  const e = {}
  if (!v.name.trim() || v.name.trim().length > 40) e.name = 'Enter a name of at most 40 characters.'
  if (!/^\d+$/.test(String(v.credits).trim()) || +v.credits < 1) e.credits = 'Whole number of credits, at least 1.'
  if (String(v.price).trim() === '' || !Number.isFinite(+v.price) || +v.price < 0) e.price = 'Enter a price of 0 or more.'
  if (v.badge.trim().length > 30) e.badge = 'At most 30 characters.'
  if (!/^\d+$/.test(String(v.sortOrder).trim()) || +v.sortOrder > 999) e.sortOrder = '0 to 999.'
  return e
}

function PackageDialog({ open, pkg, onClose }) {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setValues(
      pkg
        ? { name: pkg.name, credits: String(pkg.credits), price: String(pkg.price), currency: pkg.currency, badge: pkg.badge ?? '', highlighted: pkg.highlighted, active: pkg.active, sortOrder: String(pkg.sortOrder ?? 0) }
        : EMPTY,
    )
  }, [open, pkg])

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }

  const submit = async () => {
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return
    const body = {
      name: values.name.trim(),
      credits: Number(values.credits),
      price: Number(values.price),
      currency: values.currency,
      badge: values.badge.trim(),
      highlighted: values.highlighted,
      active: values.active,
      sortOrder: Number(values.sortOrder),
    }
    setBusy(true)
    const res = pkg ? await packagesApi.update(pkg._id, body) : await packagesApi.create(body)
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success(res.data?.message || 'Saved')
    invalidate('packages')
    onClose()
  }

  const perCredit = Number(values.credits) > 0 && values.price !== '' ? Number(values.price) / Number(values.credits) : null

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      title={pkg ? 'Edit package' : 'Add credit package'}
      description="Shown in the Pricing section of servoplayer.com while it is visible."
      onSubmit={submit}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy}>{pkg ? 'Save changes' : 'Add package'}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required error={errors.name} className="sm:col-span-2">
          {(p) => <Input {...p} maxLength={40} placeholder="e.g. Starter" value={values.name} onChange={set('name')} />}
        </Field>
        <Field label="Credits" required error={errors.credits}>
          {(p) => <Input {...p} inputMode="numeric" value={values.credits} onChange={set('credits')} />}
        </Field>
        <Field label="Price" required error={errors.price} hint={perCredit !== null && Number.isFinite(perCredit) ? `${money(perCredit, values.currency)} per credit` : undefined}>
          {(p) => <Input {...p} inputMode="decimal" value={values.price} onChange={set('price')} />}
        </Field>
        <Field label="Currency">
          {(p) => (
            <Select {...p} value={values.currency} onChange={set('currency')}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Display order" error={errors.sortOrder} hint="Lower numbers come first.">
          {(p) => <Input {...p} inputMode="numeric" value={values.sortOrder} onChange={set('sortOrder')} />}
        </Field>
        <Field label="Badge" error={errors.badge} className="sm:col-span-2" hint="Optional ribbon, e.g. “Most popular” or “Best value”.">
          {(p) => <Input {...p} maxLength={30} value={values.badge} onChange={set('badge')} />}
        </Field>
        <label className="flex items-center gap-2.5 text-[13px] font-medium text-fg">
          <input type="checkbox" checked={values.highlighted} onChange={set('highlighted')} className="h-4 w-4 rounded" />
          Highlight this package
        </label>
        <label className="flex items-center gap-2.5 text-[13px] font-medium text-fg">
          <input type="checkbox" checked={values.active} onChange={set('active')} className="h-4 w-4 rounded" />
          Visible on the website
        </label>
      </div>
    </Modal>
  )
}

/** Reseller credit packages (pricing shown on the public website). */
export default function Packages() {
  const list = useResource('packages', packagesApi.list)
  const [editing, setEditing] = useState(null) // pkg | 'new'
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const packages = list.data?.packages ?? []

  const remove = async () => {
    setBusy(true)
    const res = await packagesApi.remove(deleting._id)
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success('Package deleted')
    setDeleting(null)
    invalidate('packages')
  }

  return (
    <>
      <PageHeader
        title="Credit packages"
        description="The reseller credit packages listed in the Pricing section of servoplayer.com. The section is hidden while no package is visible."
        actions={
          <>
            <a href="https://servoplayer.com/#pricing" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line-strong px-4 text-sm font-semibold text-fg hover:bg-surface-2">
              <ExternalLink size={16} aria-hidden="true" /> View on website
            </a>
            <Button icon={Plus} onClick={() => setEditing('new')}>Add package</Button>
          </>
        }
      />

      {list.loading && !packages.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      ) : list.error ? (
        <Card className="py-12"><ErrorState message={list.error} onRetry={list.reload} /></Card>
      ) : packages.length === 0 ? (
        <Card className="py-14">
          <EmptyState
            icon={Package}
            title="No credit packages yet"
            description="Add the packages resellers can buy. They appear on the website as soon as one is visible."
            action={<Button icon={Plus} onClick={() => setEditing('new')}>Add package</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {packages.map((p) => (
            <Card key={p._id} className={cx('relative flex flex-col p-5', p.highlighted && 'border-brand ring-2 ring-brand/20', !p.active && 'opacity-70')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-semibold text-fg">{p.name}</p>
                  <p className="text-[13px] text-muted">{formatNumber(p.credits)} credits</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p.active ? <Badge tone="success">Visible</Badge> : <Badge tone="neutral">Hidden</Badge>}
                  {p.badge && <Badge tone="brand" dot={false}><Star size={11} aria-hidden="true" /> {p.badge}</Badge>}
                </div>
              </div>
              <p className="mt-4 font-display text-3xl font-bold tracking-tight text-fg">{money(p.price, p.currency)}</p>
              <p className="text-xs text-muted">{p.pricePerCredit !== null ? `${money(p.pricePerCredit, p.currency)} per credit` : ''} · order {p.sortOrder}</p>
              <div className="mt-5 flex gap-2 border-t border-line pt-4">
                <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(p)}>Edit</Button>
                <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => setDeleting(p)}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PackageDialog open={Boolean(editing)} pkg={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete this package?"
        description={`“${deleting?.name ?? ''}” is removed from the website immediately. To hide it temporarily, edit it and untick “Visible on the website”.`}
        confirmLabel="Delete package"
      />
    </>
  )
}
