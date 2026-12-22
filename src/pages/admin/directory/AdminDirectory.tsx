import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '@/components/PageHeading'
import PlayerAvatar from '@/components/PlayerAvatar'
import { useClub } from '@/lib/ClubContext'
import {
  DIRECTORY_CURRENT_STATUSES,
  directoryGroup,
  isFirstTeamStatus,
  useDirectoryGroupLabels,
  type DirectoryGroup,
} from '@/lib/directory'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { comparePlayersByPositionAndNumber, useStatusLabels, type Player, type SquadStatus } from '@/lib/players'
import { supabase } from '@/lib/supabaseClient'

type PlayerRecord = Pick<Player, 'id' | 'full_name' | 'is_public' | 'photo_url'>
type MembershipRecord = {
  player_id: string
  season_id: string
  status: SquadStatus
  position_main: string | null
  squad_number: number | null
}
type SeasonRecord = { id: string; label: string; start_date: string | null; is_current: boolean }

type Row = PlayerRecord & {
  group: DirectoryGroup | null
  currentStatus: SquadStatus | null
  position_main: string | null
  squad_number: number | null
}

type Confirming = 'clubOn' | 'overallOn' | 'publishCurrent' | 'unpublishAll' | null

const GROUP_ORDER: Record<DirectoryGroup, number> = { current: 0, on_loan: 1, alumni: 2 }

const primaryButton =
  'rounded-md bg-club-navy px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50'
const secondaryButton =
  'rounded-md border border-club-line px-3 py-1.5 text-xs font-semibold text-club-muted hover:border-club-navy hover:text-club-navy disabled:opacity-50'

function StatusBadge({ on, onLabel, offLabel }: { on: boolean; onLabel: string; offLabel: string }) {
  return (
    <span
      className={`rounded-sm px-2 py-0.5 text-xs font-semibold ${
        on ? 'bg-emerald-700 text-white' : 'bg-club-line/60 text-club-muted'
      }`}
    >
      {on ? onLabel : offLabel}
    </span>
  )
}

function ConfirmBar({
  message,
  confirmLabel,
  cancelLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  message: string
  confirmLabel: string
  cancelLabel: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="mt-3 rounded-md border border-club-gold/60 bg-club-gold/10 p-3">
      <p className="text-sm text-club-ink">{message}</p>
      <div className="mt-2 flex items-center gap-3 text-xs">
        <button type="button" disabled={busy} onClick={onConfirm} className={primaryButton}>
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel} className="text-club-muted hover:underline">
          {cancelLabel}
        </button>
      </div>
    </div>
  )
}

export default function AdminDirectory() {
  const { club, refresh } = useClub()
  const { t } = useLanguage()
  const groupLabels = useDirectoryGroupLabels()
  const statusLabels = useStatusLabels()
  const [players, setPlayers] = useState<PlayerRecord[]>([])
  const [memberships, setMemberships] = useState<MembershipRecord[]>([])
  const [seasons, setSeasons] = useState<SeasonRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<Confirming>(null)

  useEffect(() => {
    if (!club) return
    const clubId = club.id

    async function load() {
      setLoading(true)
      const [{ data: playerData }, { data: membershipData }, { data: seasonData }] = await Promise.all([
        supabase.from('players').select('id, full_name, is_public, photo_url').eq('club_id', clubId).order('full_name'),
        supabase
          .from('squad_memberships')
          .select('player_id, season_id, status, position_main, squad_number')
          .eq('club_id', clubId),
        supabase.from('seasons').select('id, label, start_date, is_current').eq('club_id', clubId),
      ])
      setPlayers((playerData ?? []) as PlayerRecord[])
      setMemberships((membershipData ?? []) as MembershipRecord[])
      setSeasons((seasonData ?? []) as SeasonRecord[])
      setLoading(false)
    }

    load()
  }, [club])

  const currentSeason = seasons.find((s) => s.is_current) ?? null

  const { rows, missingCurrent } = useMemo(() => {
    const startBySeason = new Map(seasons.map((s) => [s.id, s.start_date ?? '']))
    const byPlayer = new Map<string, MembershipRecord[]>()
    for (const m of memberships) {
      const list = byPlayer.get(m.player_id)
      if (list) list.push(m)
      else byPlayer.set(m.player_id, [m])
    }

    const missing: string[] = []
    const built: Row[] = players.map((player) => {
      const own = [...(byPlayer.get(player.id) ?? [])].sort((a, b) =>
        (startBySeason.get(b.season_id) ?? '').localeCompare(startBySeason.get(a.season_id) ?? ''),
      )
      const current = currentSeason ? own.find((m) => m.season_id === currentSeason.id) ?? null : null
      const hasFirstTeamHistory = own.some((m) => isFirstTeamStatus(m.status))
      const group = directoryGroup(current?.status ?? null, hasFirstTeamHistory)
      const shown = current ?? own[0] ?? null

      // 前のシーズンは現役だったのに、今シーズンの所属行がない（入力漏れの可能性）
      if (currentSeason && !current && own[0] && DIRECTORY_CURRENT_STATUSES.includes(own[0].status)) {
        missing.push(player.full_name)
      }

      return {
        ...player,
        group,
        currentStatus: current?.status ?? null,
        position_main: shown?.position_main ?? null,
        squad_number: shown?.squad_number ?? null,
      }
    })

    built.sort((a, b) => {
      const groupDiff = (a.group ? GROUP_ORDER[a.group] : 3) - (b.group ? GROUP_ORDER[b.group] : 3)
      return groupDiff !== 0 ? groupDiff : comparePlayersByPositionAndNumber(a, b)
    })
    return { rows: built, missingCurrent: missing }
  }, [players, memberships, seasons, currentSeason])

  if (!club) return null

  const count = (group: DirectoryGroup | null) => rows.filter((r) => r.group === group).length
  const publicRows = rows.filter((r) => r.is_public)
  const hiddenButPublic = publicRows.filter((r) => r.group === null)
  const unpublishedCurrent = rows.filter((r) => r.group === 'current' && !r.is_public)

  async function setClubFlag(field: 'directory_public' | 'directory_show_overall', value: boolean) {
    if (!club) return
    setBusy(true)
    setError(null)
    const { error: updateError } = await supabase.from('clubs').update({ [field]: value }).eq('id', club.id)
    setBusy(false)
    setConfirming(null)
    if (updateError) {
      // 公開できるクラブは1つだけ（部分ユニークインデックス）
      setError(
        field === 'directory_public' && updateError.code === '23505'
          ? t('directory.admin.clubConflict')
          : updateError.message,
      )
      return
    }
    await refresh()
  }

  async function setPlayersPublic(ids: string[], value: boolean) {
    if (ids.length === 0) return
    setBusy(true)
    setError(null)
    const { error: updateError } = await supabase.from('players').update({ is_public: value }).in('id', ids)
    setBusy(false)
    setConfirming(null)
    if (updateError) {
      setError(updateError.message)
      return
    }
    const idSet = new Set(ids)
    setPlayers((current) => current.map((p) => (idSet.has(p.id) ? { ...p, is_public: value } : p)))
  }

  const warnings: string[] = []
  if (!loading && !currentSeason) warnings.push(t('directory.admin.warnNoSeason'))
  if (!loading && publicRows.length > 0 && !club.directory_public) warnings.push(t('directory.admin.warnClubOff'))
  if (hiddenButPublic.length > 0) {
    warnings.push(t('directory.admin.warnHidden', { names: hiddenButPublic.map((r) => r.full_name).join('、') }))
  }
  if (missingCurrent.length > 0) {
    warnings.push(t('directory.admin.warnMissing', { names: missingCurrent.join('、') }))
  }

  return (
    <>
      <PageHeading title={t('directory.admin.title')} description={t('directory.admin.desc')} />

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <section className="mb-6 rounded-lg border border-club-line bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-sm font-semibold text-club-navy">{t('directory.admin.clubHeading')}</h2>
            <StatusBadge
              on={club.directory_public}
              onLabel={t('directory.admin.on')}
              offLabel={t('directory.admin.off')}
            />
          </div>
          {club.directory_public ? (
            <button type="button" disabled={busy} onClick={() => setClubFlag('directory_public', false)} className={secondaryButton}>
              {t('directory.admin.clubUnpublish')}
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => setConfirming('clubOn')} className={primaryButton}>
              {t('directory.admin.clubPublish')}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-club-muted">
          {club.name}。{t('directory.admin.clubHelp')}
        </p>
        <p className="mt-2 text-xs text-club-muted">
          {t('directory.admin.publicUrlHelp')}{' '}
          <Link to="/directory" target="_blank" className="font-medium text-club-navy underline">
            {t('directory.admin.openPublic')}
          </Link>
        </p>
        {confirming === 'clubOn' && (
          <ConfirmBar
            busy={busy}
            cancelLabel={t('common.cancel')}
            onCancel={() => setConfirming(null)}
            message={t('directory.admin.clubConfirm', { name: club.name })}
            confirmLabel={t('directory.admin.clubPublish')}
            onConfirm={() => setClubFlag('directory_public', true)}
          />
        )}
      </section>

      <section className="mb-8 rounded-lg border border-club-line bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-sm font-semibold text-club-navy">{t('directory.admin.overallHeading')}</h2>
            <StatusBadge
              on={club.directory_show_overall}
              onLabel={t('directory.admin.shown')}
              offLabel={t('directory.admin.hidden')}
            />
          </div>
          {club.directory_show_overall ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setClubFlag('directory_show_overall', false)}
              className={secondaryButton}
            >
              {t('directory.admin.overallHide')}
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => setConfirming('overallOn')} className={secondaryButton}>
              {t('directory.admin.overallShow')}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-club-muted">{t('directory.admin.overallHelp')}</p>
        {confirming === 'overallOn' && (
          <ConfirmBar
            busy={busy}
            cancelLabel={t('common.cancel')}
            onCancel={() => setConfirming(null)}
            message={t('directory.admin.overallConfirm')}
            confirmLabel={t('directory.admin.overallShow')}
            onConfirm={() => setClubFlag('directory_show_overall', true)}
          />
        )}
      </section>

      {warnings.length > 0 && (
        <section className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <h2 className="mb-2 font-display text-sm font-semibold">{t('directory.admin.warningsHeading')}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {warnings.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-club-navy">{t('directory.admin.playersHeading')}</h2>
            {!loading && (
              <p className="text-xs text-club-muted">
                {t('directory.admin.summary', {
                  current: count('current'),
                  onLoan: count('on_loan'),
                  alumni: count('alumni'),
                  excluded: count(null),
                  public: publicRows.length,
                })}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || unpublishedCurrent.length === 0}
              onClick={() => setConfirming('publishCurrent')}
              className={secondaryButton}
            >
              {t('directory.admin.publishCurrent')}
            </button>
            <button
              type="button"
              disabled={busy || publicRows.length === 0}
              onClick={() => setConfirming('unpublishAll')}
              className={secondaryButton}
            >
              {t('directory.admin.unpublishAll')}
            </button>
          </div>
        </div>

        {confirming === 'publishCurrent' && (
          <div className="mb-3">
            <ConfirmBar
            busy={busy}
            cancelLabel={t('common.cancel')}
            onCancel={() => setConfirming(null)}
              message={t('directory.admin.publishCurrentConfirm', { count: unpublishedCurrent.length })}
              confirmLabel={t('directory.admin.publishCurrent')}
              onConfirm={() => setPlayersPublic(unpublishedCurrent.map((r) => r.id), true)}
            />
          </div>
        )}
        {confirming === 'unpublishAll' && (
          <div className="mb-3">
            <ConfirmBar
            busy={busy}
            cancelLabel={t('common.cancel')}
            onCancel={() => setConfirming(null)}
              message={t('directory.admin.unpublishAllConfirm', { count: publicRows.length })}
              confirmLabel={t('directory.admin.unpublishAll')}
              onConfirm={() => setPlayersPublic(publicRows.map((r) => r.id), false)}
            />
          </div>
        )}

        {loading ? (
          <p className="text-sm text-club-muted">{t('common.loading')}</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-club-muted">{t('directory.admin.empty')}</p>
        ) : (
          <div className="divide-y divide-club-line rounded-lg border border-club-line bg-white">
            {rows.map((row) => (
              <div key={row.id} className="flex items-center gap-3 px-4 py-2.5">
                <input
                  type="checkbox"
                  aria-label={t('directory.admin.publicColumn')}
                  checked={row.is_public}
                  disabled={busy}
                  onChange={(e) => setPlayersPublic([row.id], e.target.checked)}
                  className="h-4 w-4 shrink-0"
                />
                <Link to={`/admin/players/${row.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <PlayerAvatar name={row.full_name} photoUrl={row.photo_url} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-semibold text-club-navy">
                      {row.squad_number !== null ? `${row.squad_number}  ` : ''}
                      {row.full_name}
                    </div>
                    <div className="text-xs text-club-muted">
                      {[row.position_main, row.currentStatus ? statusLabels[row.currentStatus] : null]
                        .filter(Boolean)
                        .join(' ・ ')}
                    </div>
                  </div>
                </Link>
                <span
                  className={`shrink-0 text-xs font-medium ${row.group ? 'text-club-ink' : 'text-club-muted'}`}
                >
                  {groupLabels[row.group ?? 'excluded']}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
