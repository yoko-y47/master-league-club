import EmptyState from '@/components/EmptyState'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '@/components/PublicPageHeading'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { supabase } from '@/lib/supabaseClient'
import { matchResult, resultColors, resultLabels, useHomeAwayLabels, type Match } from '@/lib/matches'

type MatchRow = Match & { competition_name: string }

export default function MatchList() {
  const { club } = useClub()
  const { t } = useLanguage()
  const homeAwayLabels = useHomeAwayLabels()
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [loading, setLoading] = useState(true)
  const [hasCurrentSeason, setHasCurrentSeason] = useState(true)

  useEffect(() => {
    if (!club) return

    async function load() {
      setLoading(true)
      const { data: season } = await supabase
        .from('seasons')
        .select('id')
        .eq('club_id', club!.id)
        .eq('is_current', true)
        .maybeSingle()

      if (!season) {
        setHasCurrentSeason(false)
        setMatches([])
        setLoading(false)
        return
      }

      setHasCurrentSeason(true)
      const { data } = await supabase
        .from('matches')
        .select('*, competitions(name)')
        .eq('season_id', season.id)
        .order('match_date', { ascending: false })

      setMatches(
        (data ?? []).map((row) => {
          const { competitions: competitionRel, ...rest } = row as Match & { competitions: { name: string } | null }
          return { ...rest, competition_name: competitionRel?.name ?? '?' }
        }),
      )
      setLoading(false)
    }

    load()
  }, [club])

  return (
    <>
      <PageHeading title={t('matches.pageTitle')} description={t('matches.pageDesc.public')} variant="band" />

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : !hasCurrentSeason ? (
        <EmptyState name="noSeason" to="/admin/seasons" />
      ) : matches.length === 0 ? (
        <EmptyState name="matches" to="/admin/matches" />
      ) : (
        <div className="divide-y divide-club-line border-t border-club-line">
          {matches.map((match) => {
            const result = matchResult(match)
            return (
              <Link
                key={match.id}
                to={`/matches/${match.id}`}
                className="flex items-center gap-4 px-1 py-3.5 hover:bg-white"
              >
                {result ? (
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-xs font-black ${resultColors[result]}`}
                  >
                    {resultLabels[result]}
                  </span>
                ) : (
                  <span className="w-7 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xl font-extrabold leading-tight text-club-navy">
                    vs {match.opponent_name}{' '}
                    <span className="rounded-full bg-club-bg px-1.5 py-0.5 text-[9px] font-semibold text-club-muted">
                      {homeAwayLabels[match.home_away]}
                    </span>
                  </div>
                  <div className="text-xs text-club-muted">
                    {match.match_date} ・ {match.competition_name}
                    {match.round_label ? ` ・ ${match.round_label}` : ''}
                  </div>
                </div>
                <div className="scoreboard-digit shrink-0 text-4xl text-club-navy">
                  {match.home_score !== null && match.away_score !== null
                    ? `${match.home_score}-${match.away_score}`
                    : t('common.unplayed')}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}
