import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import logo from '../../assets/Image/servo-mark.png'
import { NAV } from './navigation'
import { useShell } from '../Layout/ShellContext'
import { cx } from '../ui/cx'
import { logOut } from '../../lib/api'

const GROUPS_KEY = 'servo-sidebar-groups'

const readClosedGroups = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(GROUPS_KEY)) || [])
  } catch {
    return new Set()
  }
}

export default function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }) {
  const { pathname, search } = useLocation()
  const [params] = useSearchParams()
  const { admin, alerts } = useShell()
  const unreadIds = new Set(alerts.alerts.filter((a) => !a.read).map((a) => a.id))
  const [closed, setClosed] = useState(readClosedGroups)

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    onCloseMobile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e) => e.key === 'Escape' && onCloseMobile()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen, onCloseMobile])

  const toggleGroup = (section) => {
    setClosed((prev) => {
      const next = new Set(prev)
      if (next.has(section)) next.delete(section)
      else next.add(section)
      try {
        localStorage.setItem(GROUPS_KEY, JSON.stringify([...next]))
      } catch {
        // Preference only.
      }
      return next
    })
  }

  // On mobile the drawer is always shown expanded.
  const compact = collapsed && !mobileOpen

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 animate-fade-in bg-black/60 backdrop-blur-[2px] lg:hidden" onClick={onCloseMobile} aria-hidden="true" />
      )}
      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        className={cx(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-navy-line bg-navy text-sidebar-fg transition-[width,transform] duration-200',
          'w-[272px] lg:translate-x-0',
          mobileOpen ? 'translate-x-0 shadow-pop' : '-translate-x-full',
          compact ? 'lg:w-[76px]' : 'lg:w-[256px]',
        )}
      >
        <div className={cx('flex h-16 shrink-0 items-center gap-3 border-b border-navy-line', compact ? 'justify-center px-2' : 'px-5')}>
          <Link to="/layout" className="flex min-w-0 items-center gap-3 rounded-lg" aria-label="SERVO dashboard home">
            <img src={logo} alt="" className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_4px_14px_rgba(0,184,241,0.35)]" />
            {!compact && (
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-[15px] font-bold tracking-tight">SERVO Player</span>
                <span className="block text-2xs font-semibold uppercase tracking-[0.22em] text-electric">Feel the flow</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-sidebar-fg/70 hover:bg-white/10 hover:text-sidebar-fg lg:hidden"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
          {NAV.map((group) => {
            const groupActive = group.items.some((item) => item.match(pathname, params))
            // The group holding the current page is always open.
            const open = compact || groupActive || !closed.has(group.section)
            const listId = `nav-${group.section.toLowerCase()}`
            return (
              <div key={group.section} className="mb-3 last:mb-0">
                {compact ? (
                  <div className="mx-auto mb-2 h-px w-7 bg-navy-line" aria-hidden="true" />
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.section)}
                    aria-expanded={open}
                    aria-controls={listId}
                    disabled={groupActive}
                    className="mb-1 flex w-full items-center justify-between rounded-md px-3 py-1 text-2xs font-semibold uppercase tracking-[0.16em] text-sidebar-fg/45 transition-colors hover:text-sidebar-fg/80 disabled:cursor-default disabled:hover:text-sidebar-fg/45"
                  >
                    {group.section}
                    <ChevronDown size={13} className={cx('transition-transform', !open && '-rotate-90')} aria-hidden="true" />
                  </button>
                )}
                {open && (
                  <ul id={listId} className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = item.match(pathname, params)
                      const Icon = item.icon
                      const hasAlert = item.alertIds?.some((id) => unreadIds.has(id))
                      return (
                        <li key={item.label}>
                          <Link
                            to={item.to}
                            aria-current={active ? 'page' : undefined}
                            title={compact ? item.label : undefined}
                            aria-label={compact ? item.label : undefined}
                            className={cx(
                              'group relative flex h-10 items-center gap-3 rounded-lg text-[13.5px] font-medium transition-colors',
                              compact ? 'justify-center' : 'px-3',
                              active
                                ? 'bg-gradient-to-r from-brand/25 to-electric/10 text-sidebar-fg ring-1 ring-inset ring-electric/25'
                                : 'text-sidebar-fg/65 hover:bg-navy-2 hover:text-sidebar-fg',
                            )}
                          >
                            {active && <span className="absolute -left-3 bottom-2 top-2 w-1 rounded-r bg-electric shadow-glow" aria-hidden="true" />}
                            <Icon size={18} className={cx('shrink-0', active ? 'text-electric' : 'text-sidebar-fg/55 group-hover:text-sidebar-fg/90')} aria-hidden="true" />
                            {!compact && <span className="truncate">{item.label}</span>}
                            {hasAlert && (
                              <span
                                className={cx('h-2 w-2 rounded-full bg-attention ring-2 ring-navy', compact ? 'absolute right-2 top-2' : 'ml-auto')}
                                aria-label="Needs attention"
                              />
                            )}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </nav>

        <div className="shrink-0 border-t border-navy-line p-3">
          {!compact && admin && (
            <div className="mb-2 flex items-center gap-3 rounded-lg bg-navy-2 px-2.5 py-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-[13px] font-bold uppercase text-white">
                {(admin.userName || admin.email || '?').charAt(0)}
              </span>
              <div className="min-w-0 text-[13px] leading-tight">
                <p className="truncate font-semibold">{admin.userName || 'Administrator'}</p>
                <p className="truncate text-sidebar-fg/55">{admin.email}</p>
              </div>
            </div>
          )}
          <div className={cx('flex gap-1', compact && 'flex-col')}>
            <button
              type="button"
              onClick={logOut}
              title={compact ? 'Log out' : undefined}
              aria-label="Log out"
              className={cx(
                'flex h-10 items-center gap-3 rounded-lg text-[13.5px] font-medium text-sidebar-fg/65 transition-colors hover:bg-navy-2 hover:text-sidebar-fg',
                compact ? 'justify-center' : 'flex-1 px-3',
              )}
            >
              <LogOut size={18} aria-hidden="true" />
              {!compact && 'Log out'}
            </button>
            <button
              type="button"
              onClick={onToggleCollapsed}
              className={cx(
                'hidden h-10 items-center gap-2 rounded-lg text-[13px] font-medium text-sidebar-fg/60 hover:bg-navy-2 hover:text-sidebar-fg lg:flex',
                compact ? 'w-full justify-center' : 'px-3',
              )}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              {!compact && 'Collapse'}
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
