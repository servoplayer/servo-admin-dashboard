import { Link } from 'react-router-dom'
import { Skeleton } from './States'
import { cx } from './cx'

const TONES = {
  brand: 'bg-brand-soft text-brand',
  electric: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-2 text-muted ring-1 ring-inset ring-line',
}

/**
 * Statistic tile (reference: SERVO panel overview cards). Renders a link when
 * `to` is given, a toggle button when `onClick` is given, otherwise a card.
 */
export default function StatTile({ label, value, sub, icon: Icon, tone = 'brand', loading, error, to, onClick, active, className }) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="truncate text-[13px] font-medium text-muted">{label}</p>
        {Icon && (
          <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', TONES[tone])}>
            <Icon size={17} aria-hidden="true" />
          </span>
        )}
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-2 h-7 w-20" />
          <Skeleton className="mt-2 h-3 w-28" />
        </>
      ) : error ? (
        <p className="mt-2 text-[13px] text-danger">Unavailable</p>
      ) : (
        <>
          <p className="mt-1 truncate font-display text-2xl font-bold tracking-tight text-fg tabular sm:text-[28px]">{value}</p>
          {sub && <p className="mt-1 truncate text-xs text-muted">{sub}</p>}
        </>
      )}
    </>
  )
  const cls = cx(
    'block min-w-0 rounded-xl border bg-gradient-card p-4 text-left shadow-card transition-all',
    active ? 'border-brand ring-2 ring-brand/25' : 'border-line',
    (to || onClick) && 'hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-glow',
    className,
  )
  if (to) return <Link to={to} className={cls}>{body}</Link>
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={cls}>
        {body}
      </button>
    )
  }
  return <div className={cls}>{body}</div>
}
