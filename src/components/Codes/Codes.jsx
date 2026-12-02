import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, KeyRound, MonitorSmartphone, Plus, RotateCw } from 'lucide-react'
import { Card, PageHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import StatTile from '../ui/StatTile'
import { Select, SearchInput } from '../ui/Field'
import { EmptyState, ErrorState } from '../ui/States'
import { Pagination, SkeletonRows, Table, TableMessage, Td, Th, Tr } from '../ui/Table'
import GenerateCodesDialog from './GenerateCodesDialog'
import CodeDetailsDialog from './CodeDetailsDialog'
import { CODE_STATUSES, durationLabel, statusMeta } from './codeStatus'
import { useResource } from '../../lib/resource'
import { codesApi, providerPlaylistsApi, resellersApi } from '../../lib/services'
import useDebouncedValue from '../../lib/useDebouncedValue'
import { formatDate, formatNumber } from '../../lib/format'

const PAGE_SIZE = 20

export default function Codes() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const status = params.get('status') ?? ''
  const playlistId = params.get('playlistId') ?? ''
  const ownerId = params.get('ownerId') ?? ''
  const [query, setQuery] = useState(params.get('q') ?? '')
  const q = useDebouncedValue(query.trim(), 350)
  const [openId, setOpenId] = useState(null)

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: true })
  }

  // Keep the search box in the URL (shareable, survives refresh).
  useEffect(() => {
    if ((params.get('q') ?? '') !== q) update({ q })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const generateOpen = params.get('new') === '1'
  const closeGenerate = () => update({ new: '' })

  const listParams = { page, pageSize: PAGE_SIZE, status, playlistId, ownerId, q }
  const list = useResource(`codes:list:${JSON.stringify(listParams)}`, () => codesApi.list(listParams))
  const stats = useResource('codes:stats', codesApi.stats)
  const playlists = useResource('playlists:usable', providerPlaylistsApi.usable)
  const resellers = useResource('resellers', resellersApi.list)

  const codes = list.data?.codes ?? []
  const filtersOn = Boolean(status || playlistId || ownerId || q)
  const ownerOptions = useMemo(() => resellers.data?.allResellers ?? [], [resellers.data])

  return (
    <>
      <PageHeader
        title="Activation codes"
        description="Codes deliver a protected playlist to the SERVO Player app. Customers never see the playlist details."
        actions={
          <>
            <Button variant="secondary" icon={RotateCw} onClick={() => { list.reload(); stats.reload() }}>Refresh</Button>
            <Button icon={Plus} onClick={() => update({ new: '1' })}>Generate codes</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {CODE_STATUSES.map((s) => (
          <StatTile
            key={s.value}
            label={s.label}
            icon={s.icon}
            tone={s.tone === 'neutral' ? 'neutral' : s.tone}
            value={formatNumber(stats.data?.[s.value] ?? 0)}
            sub={s.hint}
            loading={stats.loading}
            error={stats.error}
            active={status === s.value}
            onClick={() => update({ status: status === s.value ? '' : s.value })}
          />
        ))}
        <StatTile
          label="Active devices"
          icon={MonitorSmartphone}
          tone="electric"
          value={formatNumber(stats.data?.activeDevices ?? 0)}
          sub={`${formatNumber(stats.data?.total ?? 0)} codes in total`}
          loading={stats.loading}
          error={stats.error}
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:px-5 lg:flex-row lg:items-center">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search by code or MAC address"
            loading={list.loading && Boolean(q)}
            className="w-full lg:max-w-xs"
          />
          <div className="grid flex-1 gap-2 sm:grid-cols-3">
            <Select aria-label="Filter by status" value={status} onChange={(e) => update({ status: e.target.value })}>
              <option value="">All statuses</option>
              {CODE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
            <Select aria-label="Filter by playlist" value={playlistId} onChange={(e) => update({ playlistId: e.target.value })}>
              <option value="">All playlists</option>
              {(playlists.data?.playlists ?? []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </Select>
            <Select aria-label="Filter by owner" value={ownerId} onChange={(e) => update({ ownerId: e.target.value })}>
              <option value="">All owners</option>
              {ownerOptions.map((r) => <option key={r._id} value={r._id}>{r.userName || r.email}</option>)}
            </Select>
          </div>
          {filtersOn && (
            <Button variant="ghost" size="sm" onClick={() => { setQuery(''); setParams({}, { replace: true }) }}>Clear</Button>
          )}
        </div>

        <Table caption="Activation codes" minWidth={860}>
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Playlist</Th>
              <Th>Owner</Th>
              <Th>Status</Th>
              <Th align="right">Devices</Th>
              <Th>Service</Th>
              <Th>Created</Th>
              <Th align="right"><span className="sr-only">Open</span></Th>
            </tr>
          </thead>
          <tbody>
            {list.loading && !codes.length ? (
              <SkeletonRows cols={8} />
            ) : list.error ? (
              <TableMessage cols={8}><ErrorState message={list.error} onRetry={list.reload} /></TableMessage>
            ) : codes.length === 0 ? (
              <TableMessage cols={8}>
                <EmptyState
                  icon={KeyRound}
                  title={filtersOn ? 'No codes match these filters' : 'No activation codes yet'}
                  description={filtersOn ? 'Change or clear the filters.' : 'Generate codes for a protected playlist and hand them to customers or resellers.'}
                  action={!filtersOn && <Button icon={Plus} onClick={() => update({ new: '1' })}>Generate codes</Button>}
                />
              </TableMessage>
            ) : (
              codes.map((c) => {
                const meta = statusMeta(c.status)
                return (
                  <Tr key={c._id}>
                    <Td>
                      <button type="button" onClick={() => setOpenId(c._id)} className="font-mono text-[13px] font-semibold tracking-wider text-fg hover:text-brand">
                        {c.codeMasked}
                      </button>
                      {c.note && <p className="max-w-[180px] truncate text-xs text-muted" title={c.note}>{c.note}</p>}
                    </Td>
                    <Td>{c.playlistName || <span className="text-subtle">{c.kind === 'legacy' ? 'Legacy code' : '—'}</span>}</Td>
                    <Td>
                      <span className="text-[13px]">{c.ownerName || (c.generatedByType === 'admin' ? 'Administrators' : c.generatedByName || '—')}</span>
                      {c.ownerRole === 'subReseller' && <p className="text-xs text-muted">Sub-reseller</p>}
                    </Td>
                    <Td><Badge tone={meta.tone}>{meta.label}</Badge></Td>
                    <Td align="right" className="tabular">{c.activatedCount}/{c.deviceLimit}</Td>
                    <Td>
                      <span className="text-[13px]">{durationLabel(c.durationDays)}</span>
                      {c.serviceEndsAt && <p className="text-xs text-muted">ends {formatDate(c.serviceEndsAt)}</p>}
                    </Td>
                    <Td className="whitespace-nowrap text-[13px] text-muted">{formatDate(c.createdAt)}</Td>
                    <Td align="right">
                      <Button size="icon-sm" variant="ghost" onClick={() => setOpenId(c._id)} aria-label={`Open code ${c.codeMasked}`}>
                        <ChevronRight size={16} />
                      </Button>
                    </Td>
                  </Tr>
                )
              })
            )}
          </tbody>
        </Table>
        <Pagination
          page={page}
          totalPages={list.data?.totalPages ?? 0}
          onChange={(p) => update({ page: String(p) })}
          disabled={list.loading}
          summary={list.data ? `${formatNumber(list.data.totalItems ?? 0)} code${list.data.totalItems === 1 ? '' : 's'}` : undefined}
        />
      </Card>

      <GenerateCodesDialog open={generateOpen} onClose={closeGenerate} playlists={playlists} resellers={resellers} />
      <CodeDetailsDialog codeId={openId} onClose={() => setOpenId(null)} playlists={playlists} resellers={resellers} />
    </>
  )
}
