import EmptyState from '@/components/EmptyState'
import { useEffect, useState } from 'react'
import PageHeading from '@/components/PublicPageHeading'
import PlayerCard from '@/components/PlayerCard'
import PositionGroupedPlayers from '@/components/PositionGroupedPlayers'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { supabase } from '@/lib/supabaseClient'
import { isContractExpiringSoon, type Player, type SquadMembership } from '@/lib/players'

type SquadRow = SquadMembership & { players: Player }

export default function PlayerList() {
  const { club } = useClub()
  const { t } = useLanguage()
  const [rows, setRows] = useState<SquadRow[]>([])
  const [seasonEndDate, setSeasonEndDate] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasCurrentSeason, setHasCurrentSeason] = useState(true)

  useEffect(() => {
    if (!club) return

    async function load() {
      setLoading(true)
      const { data: season } = await supabase
        .from('seasons')
        .select('id, end_date')
        .eq('club_id', club!.id)
        .eq('is_current', true)
        .maybeSingle()

      if (!season) {
        setHasCurrentSeason(false)
        setRows([])
        setLoading(false)
        return
      }

      setHasCurrentSeason(true)
      setSeasonEndDate(season.end_date)
      const { data } = await supabase
        .from('squad_memberships')
        .select('*, players(*)')
        .eq('season_id', season.id)
        .neq('status', 'retired') // 退団・引退した選手は、記録を残したまま一覧から外す

      setRows((data ?? []) as SquadRow[])
      setLoading(false)
    }

    load()
  }, [club])

  return (
    <>
      <PageHeading
        title={t('players.pageTitle')}
        description={t('players.pageDesc.public')}
        variant="count"
        count={loading ? undefined : rows.length}
      />

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : !hasCurrentSeason ? (
        <EmptyState name="noSeason" to="/admin/seasons" />
      ) : rows.length === 0 ? (
        <EmptyState name="players" to="/admin/players" />
      ) : (
        <PositionGroupedPlayers
          rows={rows}
          renderCard={(row) => {
            const expiringSoon = isContractExpiringSoon(row, seasonEndDate)
            return (
              <PlayerCard
                player={row.players}
                squadNumber={row.squad_number}
                to={`/players/${row.players.id}`}
                subtitle={row.players.age !== null ? `${row.players.age}${t('players.age')}` : null}
                badge={
                  expiringSoon && (
                    <span
                      aria-label={t('players.contractExpiringSoon')}
                      title={t('players.contractExpiringSoon')}
                      className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700"
                    >
                      {t('players.contractShort')}
                    </span>
                  )
                }
                footer={
                  <span className="font-display text-sm font-semibold text-club-navy">
                    {row.overall_rating ?? '—'}
                  </span>
                }
              />
            )
          }}
        />
      )}
    </>
  )
}
