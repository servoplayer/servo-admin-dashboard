import { useState } from 'react'
import { BellRing, CheckCircle2, CircleAlert, Send } from 'lucide-react'
import { Card, CardHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import { Callout, ErrorState, Skeleton } from '../ui/States'
import { useResource } from '../../lib/resource'
import { telegramApi } from '../../lib/services'
import { notify } from '../../lib/notify'

const EVENTS = [
  'Website card payments (after Stripe confirms them)',
  'New resellers, sub-resellers and distributor managers',
  'Credits added, deducted or moved to a sub-reseller',
  'Device activations and renewals (admin or reseller)',
  'Activation codes generated and redeemed on a device',
  'New devices registered and reseller applications',
]

/**
 * Telegram business notifications: whether the server is configured (the bot
 * token and group id stay on the server and are never shown) and a button
 * that sends one fixed test message to the group.
 */
export default function TelegramNotifications() {
  const status = useResource('telegram:status', telegramApi.status)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const s = status.data?.telegram

  const sendTest = async () => {
    setSending(true)
    setResult(null)
    const res = await telegramApi.test()
    setSending(false)
    setResult({ ok: res.ok, message: res.message })
    if (res.ok) notify.success('Test message sent')
    else notify.error(res.message)
  }

  return (
    <Card>
      <CardHeader
        icon={BellRing}
        title="Telegram notifications"
        description="Business events are posted to your team's Telegram group."
        actions={
          s && (
            <Badge tone={s.active ? 'success' : s.configured ? 'warning' : 'danger'}>
              {s.active ? 'On' : s.configured ? 'Turned off' : 'Not configured'}
            </Badge>
          )
        }
      />
      <div className="space-y-4 p-4 sm:p-5">
        {status.loading ? (
          <Skeleton className="h-16 w-full" />
        ) : status.error ? (
          <ErrorState message={status.error} onRetry={status.reload} />
        ) : (
          <>
            {!s.configured && (
              <Callout tone="warning" icon={CircleAlert} title="Not configured on the server">
                {(s.problems || []).join('. ')}. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID on the API (see docs/TELEGRAM_SETUP.md).
              </Callout>
            )}
            {s.configured && !s.enabled && (
              <Callout tone="info" title="Turned off">
                TELEGRAM_NOTIFICATIONS_ENABLED is false, so no business events are sent. A test message can still be sent.
              </Callout>
            )}
            {s.mutedEvents?.length > 0 && (
              <p className="text-[13px] text-muted">Muted events: {s.mutedEvents.join(', ')}</p>
            )}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Sent automatically</p>
              <ul className="space-y-1.5">
                {EVENTS.map((e) => (
                  <li key={e} className="flex items-start gap-2 text-[13px] text-fg">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-success" aria-hidden="true" /> {e}
                  </li>
                ))}
              </ul>
            </div>
            {result && (
              <Callout tone={result.ok ? 'success' : 'danger'}>{result.message}</Callout>
            )}
            <Button icon={Send} loading={sending} disabled={!s.configured} onClick={sendTest}>
              Send test message
            </Button>
          </>
        )}
      </div>
    </Card>
  )
}
