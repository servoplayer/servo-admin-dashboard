import { useState } from 'react'
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { Card, CardHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import Modal, { ConfirmDialog } from '../ui/Modal'
import { Field, Input, PasswordInput } from '../ui/Field'
import { ErrorState, Skeleton } from '../ui/States'
import { useResource, invalidate } from '../../lib/resource'
import { adminsApi } from '../../lib/services'
import { notify } from '../../lib/notify'

const EMPTY = { userName: '', email: '', password: '', confirm: '' }

function AddAdminDialog({ open, onClose }) {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }
  const close = () => {
    setValues(EMPTY)
    setErrors({})
    onClose()
  }

  const submit = async () => {
    const e = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) e.email = 'Enter a valid email address.'
    if (values.password.length < 8) e.password = 'Use at least 8 characters.'
    if (values.password !== values.confirm) e.confirm = 'Passwords do not match.'
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const res = await adminsApi.create({ userName: values.userName.trim() || undefined, email: values.email.trim(), password: values.password })
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success('Administrator added')
    invalidate('admins')
    close()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      busy={busy}
      title="Add an administrator"
      description="Administrators have full access to this dashboard. Share the password with them securely."
      onSubmit={submit}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy} icon={UserPlus}>Add administrator</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">{(p) => <Input {...p} value={values.userName} onChange={set('userName')} maxLength={60} />}</Field>
        <Field label="Email" required error={errors.email}>{(p) => <Input {...p} type="email" value={values.email} onChange={set('email')} autoComplete="off" />}</Field>
        <Field label="Password" required error={errors.password} hint="At least 8 characters. Stored as a secure hash.">
          {(p) => <PasswordInput {...p} value={values.password} onChange={set('password')} autoComplete="new-password" />}
        </Field>
        <Field label="Confirm password" required error={errors.confirm}>
          {(p) => <PasswordInput {...p} value={values.confirm} onChange={set('confirm')} autoComplete="new-password" />}
        </Field>
      </div>
    </Modal>
  )
}

/** Administrator accounts: list, add (POST /admin/register) and remove. */
export default function Administrators() {
  const list = useResource('admins', adminsApi.list)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const admins = list.data?.admins ?? []

  const remove = async () => {
    setBusy(true)
    const res = await adminsApi.remove(removing._id)
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success('Administrator removed')
    setRemoving(null)
    invalidate('admins')
  }

  return (
    <Card>
      <CardHeader
        icon={ShieldCheck}
        title="Administrators"
        description="People who can sign in to this dashboard."
        actions={<Button size="sm" icon={UserPlus} onClick={() => setAdding(true)}>Add administrator</Button>}
      />
      {list.loading && !admins.length ? (
        <div className="space-y-2 p-5">{[0, 1].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : list.error ? (
        <div className="py-10"><ErrorState message={list.error} onRetry={list.reload} /></div>
      ) : (
        <ul className="divide-y divide-line">
          {admins.map((a) => (
            <li key={a._id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-[13px] font-bold uppercase text-white">
                {(a.userName || a.email || '?').charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-fg">
                  {a.userName || 'Administrator'} {a.isYou && <Badge tone="brand" className="ml-1">You</Badge>}
                </p>
                <p className="truncate text-xs text-muted">{a.email}</p>
              </div>
              {!a.isYou && admins.length > 1 && (
                <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => setRemoving(a)}>Remove</Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <AddAdminDialog open={adding} onClose={() => setAdding(false)} />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
        loading={busy}
        title="Remove this administrator?"
        description={`${removing?.email ?? ''} will no longer be able to sign in to the dashboard.`}
        confirmLabel="Remove administrator"
      />
    </Card>
  )
}
