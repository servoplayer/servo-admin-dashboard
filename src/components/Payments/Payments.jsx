import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, RotateCcw, RotateCw, Wallet } from 'lucide-react'
import { Card, PageHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import Modal from '../ui/Modal'
import StatTile from '../ui/StatTile'
import { Select, SearchInput } from '../ui/Field'
import { Callout, EmptyState, ErrorState } from '../ui/States'
import { Pagination, SkeletonRows, Table, TableMessage, Td, Th, Tr } from '../ui/Table'
import { useResource, invalidate } from '../../lib/resource'
import { easykashApi } from '../../lib/services'
import useDebouncedValue from '../../lib/useDebouncedValue'
import { notify } from '../../lib/notify'
import { formatDate, formatNumber } from '../../lib/format'

const STATUSES = [
  { value: 'pending', label: 'Waiting for payment', tone: 'warning' },
  { value: 'paid', label: 'Paid', tone: 'success' },
  { value: 'review', label: 'Needs review', tone: 'danger' },
  { value: 'expired', label: 'Expired', tone: 'neutral' },
  { value: 'failed', label: 'Not created', tone: 'danger' },
  { value: 'creating', label: 'Creating', tone: 'neutral' },
]
const statusOf = (v) => STATUSES.find((s) => s.value === v) ?? { value: v, label: v, tone: 'neutral' }
const egp = (n) => `${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} EGP`

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-fg">{children ?? '—'}</dd>
    </div>
  )
}

function PaymentDetails({ payment, onClose }) {
  const [busy, setBusy] = useState(false)
  if (!payment) return null
  const st = statusOf(payment.status)
  const retry = async () => {
    setBusy(true)
    const res = await easykashApi.retry(payment._id)
    setBusy(false)
    if (!res.ok) return notify.error(res.message)
    notify.success(res.data?.message || 'Activated')
    invalidate('payments')
    onClose()
  }
  const canRetry = payment.status === 'paid' && payment.fulfillment?.status !== 'done'
  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      size="lg"
      title={<span className="font-mono">{payment.easykashRef || payment._id}</span>}
      description={payment.title}
      footer={
        <>
          {canRetry && <Button icon={RotateCcw} loading={busy} onClick={retry}>Retry activation</Button>}
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={st.tone}>{st.label}</Badge>
          {payment.fulfillment?.status && <Badge tone={payment.fulfillment.status === 'done' ? 'success' : payment.fulfillment.status === 'failed' ? 'danger' : 'neutral'}>Activation: {payment.fulfillment.status}</Badge>}
        </div>
        {payment.status === 'review' && (
          <Callout tone="danger" title="Not activated">{payment.failureReason}. Check the payment with EasyKash before acting.</Callout>
        )}
        {payment.fulfillment?.error && <Callout tone="danger" title="Activation error">{payment.fulfillment.error}</Callout>}
        <dl className="divide-y divide-line rounded-lg border border-line px-3.5">
          <Row label="Purchase">{payment.purpose === 'subscription' ? 'Subscription (1 year)' : `${formatNumber(payment.credits)} credits · ${payment.packageName || ''}`}</Row>
          <Row label={payment.purpose === 'subscription' ? 'Device' : 'Reseller'}>{payment.purpose === 'subscription' ? <span className="font-mono">{payment.macAddress}</span> : payment.resellerName}</Row>
          <Row label="Payer">{[payment.payer?.name, payment.payer?.email, payment.payer?.mobile].filter(Boolean).join(' · ')}</Row>
          <Row label="Amount">{egp(payment.amount)}</Row>
          <Row label="Provider">{payment.provider}</Row>
          <Row label="Reference (voucher)"><span className="font-mono">{payment.voucher}</span></Row>
          <Row label="Created">{formatDate(payment.createdAt, { withTime: true })}</Row>
          <Row label="Voucher expiry">{payment.expiresAt ? formatDate(payment.expiresAt, { withTime: true }) : null}</Row>
          <Row label="Confirmed">{payment.paidAt ? formatDate(payment.paidAt, { withTime: true }) : null}</Row>
          {payment.callback && <Row label="Callbacks">{`${payment.callback.count} · ${payment.callback.paymentMethod || ''} · ${payment.callback.amount || ''}`}</Row>}
          {payment.endDate && <Row label="Subscription until">{payment.endDate}</Row>}
          {payment.balanceAfter !== undefined && <Row label="Credit balance after">{formatNumber(payment.balanceAfter)}</Row>}
          {payment.failureReason && payment.status === 'failed' && <Row label="Reason">{payment.failureReason}</Row>}
        </dl>
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">History</h3>
          <ol className="space-y-1">
            {(payment.history || []).map((h, i) => (
              <li key={i} className="text-[13px]">
                <span className="font-medium text-fg">{statusOf(h.status).label}</span>
                <span className="text-xs text-muted"> — {formatDate(h.at, { withTime: true })}{h.note ? ` · ${h.note}` : ''}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Modal>
  )
}

/** EasyKash payments: customers' subscriptions and resellers' credit purchases. */
export default function Payments() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const status = params.get('status') ?? ''
  const purpose = params.get('purpose') ?? ''
  const [query, setQuery] = useState(params.get('q') ?? '')
  const q = useDebouncedValue(query.trim(), 350)
  const [open, setOpen] = useState(null)

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: true })
  }
  useEffect(() => {
    if ((params.get('q') ?? '') !== q) update({ q })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const listParams = { page, status, purpose, q }
  const list = useResource(`payments:${JSON.stringify(listParams)}`, () => easykashApi.list(listParams))
  const rows = list.data?.payments ?? []
  const sum = list.data?.summary ?? {}
  const gateway = list.data?.gateway

  return (
    <>
      <PageHeader
        title="Online payments"
        description="Cash payments through EasyKash (Fawry / Aman). Purchases are activated only after EasyKash confirms the payment."
        actions={<Button variant="secondary" icon={RotateCw} onClick={list.reload}>Refresh</Button>}
      />
      {gateway && !gateway.available && (
        <Callout tone="warning" className="mb-4" title="EasyKash is not fully configured">{gateway.problems?.join(' · ')}</Callout>
      )}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Paid" icon={Wallet} tone="success" value={egp(sum.paid?.amount)} sub={`${formatNumber(sum.paid?.count || 0)} payments`} loading={list.loading && !list.data} onClick={() => update({ status: status === 'paid' ? '' : 'paid' })} active={status === 'paid'} />
        <StatTile label="Waiting" icon={Wallet} tone="warning" value={formatNumber(sum.pending?.count || 0)} sub="Vouchers not paid yet" loading={list.loading && !list.data} onClick={() => update({ status: status === 'pending' ? '' : 'pending' })} active={status === 'pending'} />
        <StatTile label="Needs review" icon={Wallet} tone="danger" value={formatNumber(sum.review?.count || 0)} sub="Amount did not match" loading={list.loading && !list.data} onClick={() => update({ status: status === 'review' ? '' : 'review' })} active={status === 'review'} />
        <StatTile label="Expired / failed" icon={Wallet} tone="neutral" value={formatNumber((sum.expired?.count || 0) + (sum.failed?.count || 0))} sub="Never paid" loading={list.loading && !list.data} />
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:px-5 lg:flex-row lg:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Reference, voucher, MAC, payer or reseller" className="w-full lg:max-w-sm" loading={list.loading && Boolean(q)} />
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <Select aria-label="Filter by status" value={status} onChange={(e) => update({ status: e.target.value })}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
            <Select aria-label="Filter by purchase" value={purpose} onChange={(e) => update({ purpose: e.target.value })}>
              <option value="">Subscriptions and credits</option>
              <option value="subscription">Subscriptions</option>
              <option value="credits">Credits</option>
            </Select>
          </div>
        </div>
        <Table caption="Online payments" minWidth={860}>
          <thead>
            <tr>
              <Th>Created</Th>
              <Th>Purchase</Th>
              <Th>Customer / reseller</Th>
              <Th align="right">Amount</Th>
              <Th>Provider</Th>
              <Th>Status</Th>
              <Th>Confirmed</Th>
              <Th align="right"><span className="sr-only">Open</span></Th>
            </tr>
          </thead>
          <tbody>
            {list.loading && !rows.length ? (
              <SkeletonRows cols={8} />
            ) : list.error ? (
              <TableMessage cols={8}><ErrorState message={list.error} onRetry={list.reload} /></TableMessage>
            ) : rows.length === 0 ? (
              <TableMessage cols={8}><EmptyState icon={Wallet} title="No payments found" description={status || purpose || q ? 'Change the filters.' : 'Cash payments appear here when customers or resellers create them.'} /></TableMessage>
            ) : (
              rows.map((p) => {
                const st = statusOf(p.status)
                return (
                  <Tr key={p._id}>
                    <Td className="whitespace-nowrap text-[13px] text-muted">{formatDate(p.createdAt, { withTime: true })}</Td>
                    <Td className="text-[13px]">{p.purpose === 'subscription' ? 'Subscription' : `${formatNumber(p.credits)} credits`}</Td>
                    <Td>
                      <span className="text-[13px]">{p.purpose === 'subscription' ? <span className="font-mono">{p.macAddress}</span> : p.resellerName}</span>
                      <p className="text-xs text-muted">{p.payer?.name}</p>
                    </Td>
                    <Td align="right" className="tabular">{egp(p.amount)}</Td>
                    <Td className="text-[13px]">{p.provider || '—'}</Td>
                    <Td><Badge tone={st.tone}>{st.label}</Badge></Td>
                    <Td className="whitespace-nowrap text-[13px] text-muted">{p.paidAt ? formatDate(p.paidAt, { withTime: true }) : '—'}</Td>
                    <Td align="right">
                      <Button size="icon-sm" variant="ghost" onClick={() => setOpen(p)} aria-label="Open payment"><ChevronRight size={16} /></Button>
                    </Td>
                  </Tr>
                )
              })
            )}
          </tbody>
        </Table>
        <Pagination page={page} totalPages={list.data?.totalPages ?? 0} onChange={(n) => update({ page: String(n) })} disabled={list.loading} summary={list.data ? `${formatNumber(list.data.totalItems ?? 0)} payments` : undefined} />
      </Card>
      <PaymentDetails payment={open} onClose={() => setOpen(null)} />
    </>
  )
}
