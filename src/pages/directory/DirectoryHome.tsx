import { useEffect, useMemo, useState } from 'react'
import PageHeading from '@/components/PublicPageHeading'
import PlayerCard from '@/components/PlayerCard'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { groupPlayersByPosition } from '@/lib/players'
import { pubPlayerPhotoUrl, usePublicClub, type PubPlayer, type PubPlayerSeason } from '@/lib/publicDirectory'
import { supabase } from '@/lib/supabaseClient'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function sortByName(a: PubPlayer, b: PubPlayer) {
  return (a.name_kana || a.full_name).localeCompare(b.name_kana || b.full_name, 'ja')
}

export default function DirectoryHome() {
  const { club } = usePublicClub()
  const { t } = useLanguage()
  const [players, setPlayers] = useState<PubPlayer[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  // 選手ごとの最後に所属したシーズン（歴代・期限付き移籍中の表示用）
  const [lastSeason, setLastSeason] = useState<Record<string, string>>({})

  useDocumentTitle(club ? `${t('directory.public.siteName')} | ${club.name}` : null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      supabase.from('pub_players').select('*'),
      supabase.from('pub_player_seasons').select('player_id, season_label, season_start_date'),
    ]).then(([p, s]) => {
      if (cancelled) return
      setPlayers(p.error ? [] : ((p.data ?? []) as PubPlayer[]))
      setFailed(!!p.error)
      // 季節の取得に失敗しても一覧は出す（最終シーズンの表示だけ省く）
      const latest: Record<string, { start: string; label: string }> = {}
      for (const row of (s.error ? [] : (s.data ?? [])) as Pick<
        PubPlayerSeason,
        'player_id' | 'season_label' | 'season_start_date'
      >[]) {
        const start = row.season_start_date ?? ''
        if (!latest[row.player_id] || start > latest[row.player_id].start) {
          latest[row.player_id] = { start, label: row.season_label }
        }
      }
      setLastSeason(Object.fromEntries(Object.entries(latest).map(([id, v]) => [id, v.label])))
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const { current, onLoan, alumni } = useMemo(
    () => ({
      current: players.filter((p) => p.directory_group === 'current'),
      onLoan: players.filter((p) => p.directory_group === 'on_loan').sort(sortByName),
      alumni: players.filter((p) => p.directory_group === 'alumni').sort(sortByName),
    }),
    [players],
  )

  function card(player: PubPlayer, showNumber: boolean) {
    // 歴代・期限付き移籍中は、今の年齢ではなく最後に所属したシーズンを出す
    const season = lastSeason[player.id]
    const subtitle = [
      player.position_main,
      showNumber
        ? player.age !== null
          ? `${player.age}${t('players.age')}`
          : null
        : season
          ? t('directory.public.lastSeason', { season })
          : null,
    ]
      .filter(Boolean)
      .join(' ・ ')
    return (
      <PlayerCard
        player={{ ...player, photo_url: pubPlayerPhotoUrl(player) }}
        squadNumber={showNumber ? player.squad_number : null}
        to={`/directory/players/${player.id}`}
        subtitle={subtitle || null}
        footer={
          player.overall_rating !== null && (
            <span className="font-display text-sm font-semibold text-club-navy">{player.overall_rating}</span>
          )
        }
      />
    )
  }

  const gridClass = 'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'

  return (
    <>
      <PageHeading
        title={t('directory.public.title')}
        description={club ? t('directory.public.desc', { name: club.name }) : undefined}
        variant="count"
        count={loading ? undefined : current.length}
      />

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : failed ? (
        <p className="text-sm text-red-600">{t('directory.public.errorBody')}</p>
      ) : players.length === 0 ? (
        <div className="border-y border-club-line py-10 md:py-14">
          <p className="font-display text-3xl font-black leading-tight text-club-navy md:text-4xl">
            {t('directory.public.emptyTitle')}
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-club-muted">{t('directory.public.emptyBody')}</p>
        </div>
      ) : (
        <div className="space-y-12">
          {current.length > 0 && (
            <section>
              <h2 className="mb-4 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
                {t('directory.group.current')}
              </h2>
              <div className="space-y-6">
                {groupPlayersByPosition(current, t('players.positionOther')).map((group) => (
                  <div key={group.label}>
                    <h3 className="mb-3 border-b border-club-line pb-1 font-display text-base font-bold text-club-muted">
                      {group.label}
                    </h3>
                    <div className={gridClass}>
                      {group.rows.map((player) => (
                        <div key={player.id} className="min-w-0">
                          {card(player, true)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {onLoan.length > 0 && (
            <section>
              <h2 className="mb-4 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
                {t('directory.group.onLoan')}
              </h2>
              <div className={gridClass}>
                {onLoan.map((player) => (
                  <div key={player.id} className="min-w-0">
                    {card(player, false)}
                  </div>
                ))}
              </div>
            </section>
          )}

          {alumni.length > 0 && (
            <section>
              <h2 className="mb-4 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
                {t('directory.group.alumni')}
              </h2>
              <div className={gridClass}>
                {alumni.map((player) => (
                  <div key={player.id} className="min-w-0">
                    {card(player, false)}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  )
}
