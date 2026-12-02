import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import { Field, Input } from '../ui/Field'
import { Skeleton } from '../ui/States'
import { useResource, invalidate } from '../../lib/resource'
import { easykashApi } from '../../lib/services'
import { notify } from '../../lib/notify'
import { usePrice } from '../../lib/dashboardData'

/** EasyKash: integration status (never the keys) and the yearly price in EGP. */
export default function EasyKashCard() {
  const status = useResource('easykash:status', easykashApi.status)
  const price = usePrice()
  const saved = price.data?.subscriptionPrice?.priceEgp
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (saved !== undefined && saved !== null) setValue(String(saved))
  }, [saved])

  const submit = async (e) => {
    e.preventDefault()
    if (value === '' || !(Number(value) > 0)) return setError('Enter a price greater than 0.')
    setSaving(true)
    const res = await easykashApi.setPriceEgp(Number(value))
    setSaving(false)
    if (!res.ok) return notify.error(res.message)
    notify.success('Cash price saved.')
    invalidate('price')
  }

  const s = status.data
  return (
    <Card className="lg:col-span-2">
      <CardHeader
        icon={Wallet}
        title="Cash payments (EasyKash)"
        description="Customers renew and resellers buy credits by paying cash at Fawry or Aman. Activation happens only after EasyKash confirms the payment."
        actions={<Link to="/layout/payments" className="text-[13px] font-semibold text-brand hover:underline">View payments</Link>}
      />
      <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-2">
        <div>
          {status.loading ? (
            <Skeleton className="h-20 w-full" />
          ) : status.error ? (
            <p className="text-[13px] text-danger">Status unavailable: {status.error}</p>
          ) : (
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-fg">
                {s.available ? <CheckCircle2 size={16} className="text-success" /> : <CircleAlert size={16} className="text-warning" />}
                {s.available ? 'Ready: cash payments are offered' : 'Not available yet'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={s.canCreate ? 'success' : 'warning'}>API key {s.canCreate ? 'set' : 'missing'}</Badge>
                <Badge tone={s.canConfirm ? 'success' : 'danger'}>HMAC secret {s.canConfirm ? 'set' : 'missing'}</Badge>
                <Badge tone={s.callbackUrlSet ? 'success' : 'warning'}>Callback URL {s.callbackUrlSet ? 'set' : 'missing'}</Badge>
                <Badge tone="neutral">Vouchers valid {s.expiryHours} h</Badge>
              </div>
              {s.problems?.length > 0 && (
                <ul className="list-disc space-y-0.5 ps-5 text-xs text-muted">
                  {s.problems.map((p) => <li key={p}>{p}</li>)}
                </ul>
              )}
              <p className="text-xs text-muted">
                Callback URL to set in EasyKash: <span className="font-mono text-fg">{`<API address>${s.callbackPath}`}</span>
              </p>
            </div>
          )}
        </div>
        <form onSubmit={submit} noValidate>
          <Field label="Yearly price for cash payment (EGP)" error={error} hint="Customers see this price for the Fawry / Aman option. Leave unset to hide the option.">
            {(p) => (
              <Input {...p} type="number" min="1" step="any" inputMode="decimal" value={value} onChange={(e) => { setValue(e.target.value); setError('') }} className="max-w-xs tabular" />
            )}
          </Field>
          <Button type="submit" className="mt-3" loading={saving} disabled={price.loading || value === String(saved ?? '')}>Save cash price</Button>
          <p className="mt-3 text-xs text-muted">
            Credit packages priced in EGP can be bought online by resellers. Set them in <Link to="/layout/packages" className="font-semibold text-brand hover:underline">Credit packages</Link>.
          </p>
        </form>
      </div>
    </Card>
  )
}
