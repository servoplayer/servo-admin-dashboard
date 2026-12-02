import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { KeyRound, ListVideo, Lock, Pencil, Plus, Share2 } from 'lucide-react'
import { Card, PageHeader } from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import { Select, SearchInput } from '../ui/Field'
import { Callout, EmptyState, ErrorState } from '../ui/States'
import { Pagination, SkeletonRows, Table, TableMessage, Td, Th, Tr } from '../ui/Table'
import { AssignDialog, PlaylistFormDialog } from './PlaylistDialogs'
import { useResource } from '../../lib/resource'
import { providerPlaylistsApi, resellersApi } from '../../lib/services'
import useDebouncedValue from '../../lib/useDebouncedValue'
import { formatDate, formatNumber } from '../../lib/format'

function statusBadge(p) {
  if (p.status === 'disabled') return <Badge tone="neutral">Disabled</Badge>
  if (p.expired) return <Badge tone="warning">Expired</Badge>
  return <Badge tone="success">Active</Badge>
}

/**
 * Protected provider playlists: the only place playlists are created for
 * activation codes. Connection details are encrypted at rest and never shown
 * in this list.
 */
export default function ProviderPlaylists() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const status = params.get('status') ?? ''
  const [query, setQuery] = useState('')
  const q = useDebouncedValue(query.trim(), 350)
  const [editing, setEditing] = useState(null) // playlist | 'new' | null
  const [sharing, setSharing] = useState(null)

  useEffect(() => {
    if (params.get('new') === '1') setEditing('new')
  }, [params])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: true })
  }

  const listParams = { page, status, q }
  const list = useResource(`playlists:list:${JSON.stringify(listParams)}`, () => providerPlaylistsApi.list(listParams))
  const resellers = useResource('resellers', resellersApi.list)
  const rows = list.data?.playlists ?? []
  const closeEditor = () => {
    setEditing(null)
    if (params.get('new')) update({ new: '' })
  }

  return (
    <>
      <PageHeader
        title="Playlists"
        description="Protected playlists delivered through activation codes. The URL and credentials stay encrypted and are never shown to customers."
        actions={<Button icon={Plus} onClick={() => setEditing('new')}>Add playlist</Button>}
      />

      {list.data && list.data.encryptionConfigured === false && (
        <Callout tone="danger" className="mb-4" title="Encryption is not configured on the server">
          Set PLAYLIST_SECRET_KEY on the API before adding playlists. Until then, protected playlists cannot be created or delivered.
        </Callout>
      )}

      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name" className="w-full sm:max-w-xs" loading={list.loading && Boolean(q)} />
          <Select aria-label="Filter by status" value={status} onChange={(e) => update({ status: e.target.value })} className="sm:w-48">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </Select>
          <p className="text-xs text-muted sm:ml-auto">
            <Lock size={12} className="mr-1 inline" aria-hidden="true" />AES-256-GCM at rest
          </p>
        </div>

        <Table caption="Protected playlists" minWidth={820}>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Type</Th>
              <Th>Status</Th>
              <Th>Shared with</Th>
              <Th>Valid until</Th>
              <Th>Updated</Th>
              <Th align="right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {list.loading && !rows.length ? (
              <SkeletonRows cols={7} />
            ) : list.error ? (
              <TableMessage cols={7}><ErrorState message={list.error} onRetry={list.reload} /></TableMessage>
            ) : rows.length === 0 ? (
              <TableMessage cols={7}>
                <EmptyState
                  icon={ListVideo}
                  title={q || status ? 'No playlists match' : 'No protected playlists yet'}
                  description={q || status ? 'Change the search or filter.' : 'Add a playlist, share it with resellers, then generate activation codes for it.'}
                  action={!q && !status && <Button icon={Plus} onClick={() => setEditing('new')}>Add playlist</Button>}
                />
              </TableMessage>
            ) : (
              rows.map((p) => (
                <Tr key={p._id}>
                  <Td>
                    <p className="font-semibold text-fg">{p.name}</p>
                    <p className="text-xs text-muted">{p.ownerName || (p.ownerType === 'admin' ? 'Administrator' : 'Reseller')}{p.hasEpg ? ' · EPG' : ''}</p>
                  </Td>
                  <Td className="text-[13px]">{p.type === 'xtream' ? 'Xtream Codes' : 'M3U'}</Td>
                  <Td>{statusBadge(p)}</Td>
                  <Td className="max-w-[220px]">
                    {p.assignedTo?.length ? (
                      <span className="line-clamp-2 text-[13px]" title={p.assignedTo.map((a) => a.name).join(', ')}>
                        {p.assignedTo.map((a) => a.name || 'Account').join(', ')}
                      </span>
                    ) : (
                      <span className="text-[13px] text-subtle">Administrators only</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-[13px] text-muted">{p.validUntil ? formatDate(p.validUntil) : 'No limit'}</Td>
                  <Td className="whitespace-nowrap text-[13px] text-muted">{formatDate(p.updatedAt)}</Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/layout/codes?playlistId=${p._id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-muted hover:bg-surface-2 hover:text-fg"
                        title="Codes for this playlist"
                      >
                        <KeyRound size={15} aria-hidden="true" /> Codes
                      </Link>
                      <Button size="sm" variant="ghost" icon={Share2} onClick={() => setSharing(p)}>Share</Button>
                      {p.canManage && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(p)}>Edit</Button>}
                    </div>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
        <Pagination
          page={page}
          totalPages={list.data?.totalPages ?? 0}
          onChange={(p) => update({ page: String(p) })}
          disabled={list.loading}
          summary={list.data ? `${formatNumber(list.data.totalItems ?? 0)} playlist${list.data.totalItems === 1 ? '' : 's'}` : undefined}
        />
      </Card>

      <PlaylistFormDialog open={Boolean(editing)} playlist={editing === 'new' ? null : editing} onClose={closeEditor} />
      <AssignDialog playlist={sharing} resellers={resellers} onClose={() => setSharing(null)} />
    </>
  )
}
