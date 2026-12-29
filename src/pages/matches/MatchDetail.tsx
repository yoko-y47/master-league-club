import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useClub } from '@/lib/ClubContext'
import { supabase } from '@/lib/supabaseClient'
import {
  matchResult,
  resultColors,
  resultLabels,
  useHomeAwayLabels,
  TEAM_STAT_KEYS,
  type Match,
  type MatchPlayerStat,
  type MatchSubstitution,
  type MatchTeamStats,
} from '@/lib/matches'

type StatRow = MatchPlayerStat & { player_name: string; player_id: string }

export default function MatchDetail() {
  const { matchId } = useParams()
  const { t } = useLanguage()
  const { club } = useClub()
  const homeAwayLabels = useHomeAwayLabels()
  const [match, setMatch] = useState<(Match & { competition_name: string; season_label: string }) | null>(null)
  const [stats, setStats] = useState<StatRow[]>([])
  const [teamStats, setTeamStats] = useState<MatchTeamStats | null>(null)
  const [substitutions, setSubstitutions] = useState<MatchSubstitution[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!matchId) return
    setLoading(true)

    async function load() {
      const [{ data: matchData }, { data: statData }, { data: teamStatData }, { data: subData }] = await Promise.all([
        supabase.from('matches').select('*, competitions(name), seasons(label)').eq('id', matchId).maybeSingle(),
        supabase
          .from('match_player_stats')
          .select('*, players(full_name)')
          .eq('match_id', matchId)
          .order('is_starting', { ascending: false }),
        supabase.from('match_team_stats').select('*').eq('match_id', matchId).maybeSingle(),
        supabase.from('match_substitutions').select('*').eq('match_id', matchId).order('minute', { ascending: true }),
      ])
      setSubstitutions((subData as MatchSubstitution[] | null) ?? [])
      setTeamStats((teamStatData as MatchTeamStats | null) ?? null)

      if (matchData) {
        const { competitions: competitionRel, seasons: seasonRel, ...rest } = matchData as Match & {
          competitions: { name: string } | null
          seasons: { label: string } | null
        }
        setMatch({ ...rest, competition_name: competitionRel?.name ?? '?', season_label: seasonRel?.label ?? '?' })
      } else {
        setMatch(null)
      }

      setStats(
        (statData ?? []).map((row) => {
          const { players: playerRel, ...rest } = row as MatchPlayerStat & { players: { full_name: string } | null }
          return { ...rest, player_name: playerRel?.full_name ?? '?' }
        }),
      )
      setLoading(false)
    }

    load()
  }, [matchId])

  if (loading) return <p className="text-sm text-club-muted">{t('common.loading')}</p>
  if (!match) return <p className="text-sm text-club-muted">{t('common.notFound.match')}</p>

  const result = matchResult(match)
  const starters = stats.filter((s) => s.is_starting)
  const bench = stats.filter((s) => !s.is_starting)
  const playerNames = new Map(stats.map((s) => [s.player_id, s.player_name]))
  const teamStatRows = TEAM_STAT_KEYS.filter(
    (key) => teamStats && (teamStats.own[key] !== undefined || teamStats.opponent[key] !== undefined),
  )

  return (
    <>
      <div className="mb-10 bg-club-navy text-white">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/15 px-5 py-3 text-sm md:px-10">
          <span className="font-bold text-club-gold">{match.competition_name}</span>
          {match.round_label && <span>{match.round_label}</span>}
          <span className="text-white/60">
            {match.match_date} ・ {match.season_label}
          </span>
          {result && (
            <span
              className={`ml-auto inline-flex h-6 w-6 items-center justify-center rounded-sm text-xs font-black ${resultColors[result]}`}
            >
              {resultLabels[result]}
            </span>
          )}
        </div>
        <h1 className="sr-only">
          {match.home_away === 'home' ? club?.name : match.opponent_name} vs{' '}
          {match.home_away === 'home' ? match.opponent_name : club?.name}
        </h1>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-8 md:gap-8 md:px-10 md:py-12">
          <div className="text-right font-display text-2xl font-black leading-tight md:text-5xl">
            {match.home_away === 'home' ? club?.name : match.opponent_name}
          </div>
          <div className="scoreboard-digit text-7xl md:text-[10rem]">
            {match.home_score !== null && match.away_score !== null ? (
              <>
                {match.home_score}
                <span className="px-1 text-club-gold md:px-3">–</span>
                {match.away_score}
              </>
            ) : (
              <span className="text-3xl md:text-5xl">{t('common.unplayed')}</span>
            )}
          </div>
          <div className="text-left font-display text-2xl font-black leading-tight md:text-5xl">
            {match.home_away === 'home' ? match.opponent_name : club?.name}
          </div>
        </div>
        <div className="border-t border-white/15 px-5 py-2.5 text-xs text-white/60 md:px-10">
          {homeAwayLabels[match.home_away]}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
            {t('matches.startingXI')}
          </h2>
          {starters.length === 0 ? (
            <p className="text-sm text-club-muted">{t('matches.startingEmpty')}</p>
          ) : (
            <div className="divide-y divide-club-line">
              {starters.map((stat) => (
                <Link
                  key={stat.id}
                  to={`/players/${stat.player_id}`}
                  className="flex items-center justify-between gap-3 px-1 py-2.5 hover:bg-white"
                >
                  <div>
                    <span className="text-sm font-medium text-club-navy">{stat.player_name}</span>
                    {stat.position_played && (
                      <span className="ml-2 text-xs text-club-muted">{stat.position_played}</span>
                    )}
                  </div>
                  <div className="shrink-0 text-xs text-club-muted">
                    {stat.goals > 0 ? `⚽${stat.goals} ` : ''}
                    {stat.assists > 0 ? `🅰${stat.assists} ` : ''}
                    {stat.yellow_cards > 0 ? `🟨${stat.yellow_cards} ` : ''}
                    {stat.red_cards > 0 ? `🟥${stat.red_cards}` : ''}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
            {t('matches.bench')}
          </h2>
          {bench.length === 0 ? (
            <p className="text-sm text-club-muted">{t('matches.benchEmpty')}</p>
          ) : (
            <div className="divide-y divide-club-line">
              {bench.map((stat) => (
                <Link
                  key={stat.id}
                  to={`/players/${stat.player_id}`}
                  className="flex items-center justify-between gap-3 px-1 py-2.5 hover:bg-white"
                >
                  <span className="text-sm font-medium text-club-navy">{stat.player_name}</span>
                  <div className="shrink-0 text-xs text-club-muted">
                    {stat.minutes_played > 0 ? `${stat.minutes_played}${t('matches.minutesPlayedSuffix')} ` : ''}
                    {stat.goals > 0 ? `⚽${stat.goals} ` : ''}
                    {stat.assists > 0 ? `🅰${stat.assists}` : ''}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {substitutions.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
            {t('matches.substitutions')}
          </h2>
          <ul className="divide-y divide-club-line">
            {substitutions.map((change) => (
              <li key={change.id} className="flex items-center gap-4 px-1 py-2.5">
                <span className="w-12 shrink-0 font-display text-2xl font-black leading-none text-club-navy">
                  {change.minute}'
                </span>
                <div className="grid min-w-0 flex-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                  {(
                    [
                      ['OUT', change.player_off_id],
                      ['IN', change.player_on_id],
                    ] as const
                  ).map(([direction, playerId]) => (
                    <Link
                      key={direction}
                      to={`/players/${playerId}`}
                      className="flex min-w-0 items-baseline gap-2 hover:underline"
                    >
                      <span
                        className={`w-7 shrink-0 text-xs font-bold ${direction === 'IN' ? 'text-club-navy' : 'text-club-muted'}`}
                      >
                        {direction}
                      </span>
                      <span className="min-w-0 break-words text-sm font-medium text-club-navy">
                        {playerNames.get(playerId) ?? '?'}
                      </span>
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {teamStats && teamStatRows.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
            {t('matches.teamStats.heading')}
          </h2>
          <div className="py-2">
            <div className="mb-3 flex items-center justify-between gap-4 text-sm font-bold text-club-navy">
              <span className="truncate">{club?.name ?? ''}</span>
              <span className="truncate text-right">{match.opponent_name}</span>
            </div>
            <div className="space-y-3">
              {teamStatRows.map((key) => {
                const own = teamStats.own[key] ?? 0
                const opp = teamStats.opponent[key] ?? 0
                const total = own + opp
                const ownRatio = total > 0 ? (own / total) * 100 : 50
                return (
                  <div key={key}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="w-12 font-display text-2xl font-black text-club-navy">{teamStats.own[key] ?? '-'}</span>
                      <span className="text-xs text-club-muted">{t(`matches.teamStat.${key}`)}</span>
                      <span className="w-12 text-right font-display text-2xl font-black text-club-navy">{teamStats.opponent[key] ?? '-'}</span>
                    </div>
                    <div className="mt-1 flex h-2 gap-0.5 overflow-hidden">
                      <div className="bg-club-gold" style={{ width: `${ownRatio}%` }} />
                      <div className="bg-club-line" style={{ width: `${100 - ownRatio}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
