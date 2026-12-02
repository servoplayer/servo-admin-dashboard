import { Link } from 'react-router-dom'
import { Activity, Coins, KeyRound, ListVideo, MonitorSmartphone, ReceiptText, ShieldCheck, Users } from 'lucide-react'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState, ErrorState, Skeleton } from '../ui/States'
import { useResource } from '../../lib/resource'
import { activityApi } from '../../lib/services'
import { cx } from '../ui/cx'

const KIND = {
  device: { icon: MonitorSmartphone, tone: 'bg-info-soft text-info' },
  subscription: { icon: ReceiptText, tone: 'bg-success-soft text-success' },
  reseller: { icon: Users, tone: 'bg-brand-soft text-brand' },
  credits: { icon: Coins, tone: 'bg-warning-soft text-warning' },
  code: { icon: KeyRound, tone: 'bg-brand-soft text-brand' },
  playlist: { icon: ListVideo, tone: 'bg-info-soft text-info' },
  admin: { icon: ShieldCheck, tone: 'bg-surface-2 text-muted ring-1 ring-inset ring-line' },
  system: { icon: Activity, tone: 'bg-surface-2 text-muted ring-1 ring-inset ring-line' },
}

function timeAgo(value) {
  const t = new Date(value).getTime()
  if (!Number.isFinite(t)) return ''
  const s = Math.max(0, Math.round((Date.now() - t) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  if (d === 1) return 'Yesterday'
  if (d < 30) return `${d} days ago`
  return new Date(t).toLocaleDateString()
}

const linkFor = (item) => {
  if (item.resellerId) return `/layout/reseller/${item.resellerId}`
  if (item.mac) return `/layout/device-lookup?mac=${encodeURIComponent(item.mac)}`
  if (item.kind === 'code') return '/layout/codes'
  if (item.kind === 'playlist') return '/layout/playlists'
  return null
}

/** Latest events across devices, resellers, credits, codes and playlists (GET /admin/activity). */
export default function RecentActivity() {
  const feed = useResource('activity', () => activityApi.recent(12))
  const items = feed.data?.items ?? []

  return (
    <Card>
      <CardHeader icon={Activity} title="Recent activity" description="Live from your SERVO network." />
      {feed.loading && !items.length ? (
        <div className="space-y-3 p-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      ) : feed.error ? (
        <ErrorState message={feed.error} onRetry={feed.reload} className="py-8" />
      ) : items.length === 0 ? (
        <EmptyState icon={Activity} title="No activity yet" description="New devices, codes and credit changes appear here." className="py-8" />
      ) : (
        <ol className="relative px-4 py-3 sm:px-5">
          <span className="absolute bottom-5 left-[33px] top-5 w-px bg-line sm:left-[37px]" aria-hidden="true" />
          {items.map((item) => {
            const kind = KIND[item.kind] ?? KIND.system
            const Icon = kind.icon
            const to = linkFor(item)
            const body = (
              <>
                <span className={cx('relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-surface', kind.tone)}>
                  <Icon size={15} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-fg">{item.title}</span>
                  {item.detail && <span className="block truncate text-xs text-muted">{item.detail}</span>}
                </span>
                <time className="shrink-0 text-2xs font-medium text-subtle" dateTime={item.at}>{timeAgo(item.at)}</time>
              </>
            )
            return (
              <li key={item.id}>
                {to ? (
                  <Link to={to} className="flex items-center gap-3 rounded-lg py-2 hover:bg-surface-2/60">{body}</Link>
                ) : (
                  <div className="flex items-center gap-3 py-2">{body}</div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
