import EmptyState from '@/components/EmptyState'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '@/components/PublicPageHeading'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { supabase } from '@/lib/supabaseClient'
import { useHomeAwayLabels, type Match } from '@/lib/matches'

type MatchRow = Match & { competition_name: string }

export default function Schedule() {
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
        .is('home_score', null)
        .is('away_score', null)
        .order('match_date', { ascending: true })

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
      <PageHeading title={t('schedule.title')} description={t('schedule.desc')} variant="band" />

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : !hasCurrentSeason ? (
        <EmptyState name="noSeason" to="/admin/seasons" />
      ) : matches.length === 0 ? (
        <EmptyState name="schedule" to="/admin/matches" />
      ) : (
        <div className="divide-y divide-club-line rounded-lg border border-club-line bg-white">
          {matches.map((match) => (
            <Link
              key={match.id}
              to={`/matches/${match.id}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-club-bg"
            >
              <div className="w-20 shrink-0 text-xs text-club-muted">
                <div className="font-display text-sm font-bold text-club-navy">{match.match_date}</div>
                {match.kickoff_time && <div>{match.kickoff_time.slice(0, 5)} KO</div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-bold text-club-navy">
                  vs {match.opponent_name}{' '}
                  <span className="rounded-full bg-club-bg px-1.5 py-0.5 text-[9px] font-semibold text-club-muted">
                    {homeAwayLabels[match.home_away]}
                  </span>
                </div>
                <div className="text-xs text-club-muted">
                  {match.competition_name}
                  {match.round_label ? ` ・ ${match.round_label}` : ''}
                  {match.venue ? ` ・ ${match.venue}` : ''}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
