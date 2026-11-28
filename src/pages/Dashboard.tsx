import { useEffect, useState } from 'react'
import HomeHero from '@/components/home/HomeHero'
import HomeNextMatch from '@/components/home/HomeNextMatch'
import HomeLatestResult from '@/components/home/HomeLatestResult'
import HomeLatestNews from '@/components/home/HomeLatestNews'
import HomeQuickLinks from '@/components/home/HomeQuickLinks'
import HomeSquad from '@/components/home/HomeSquad'
import HomeLatestMatches from '@/components/home/HomeLatestMatches'
import HomeUpcomingMatches from '@/components/home/HomeUpcomingMatches'
import HomeClub from '@/components/home/HomeClub'
import HomeTopScorers, { type TopScorer } from '@/components/home/HomeTopScorers'
import { useClub } from '@/lib/ClubContext'
import { supabase } from '@/lib/supabaseClient'
import { matchResult, type Match, type MatchResult } from '@/lib/matches'
import type { News } from '@/lib/news'
import type { Player, SquadMembership } from '@/lib/players'

type MatchRow = Match & { competition_name: string }
type SquadRow = SquadMembership & { players: Player }

export default function Dashboard() {
  const { club } = useClub()
  const [newsArticles, setNewsArticles] = useState<News[]>([])
  const [nextMatch, setNextMatch] = useState<MatchRow | null>(null)
  const [latestResult, setLatestResult] = useState<MatchRow | null>(null)
  const [latestMatches, setLatestMatches] = useState<Match[]>([])
  const [upcomingMatches, setUpcomingMatches] = useState<MatchRow[]>([])
  const [squad, setSquad] = useState<SquadRow[]>([])
  const [scorers, setScorers] = useState<TopScorer[]>([])

  useEffect(() => {
    if (!club) return

    async function load() {
      const { data: articleData } = await supabase
        .from('news')
        .select('*')
        .eq('club_id', club!.id)
        .not('published_at', 'is', null)
        .order('published_at', { ascending: false })
        .limit(5)
      setNewsArticles(articleData ?? [])

      const { data: season } = await supabase
        .from('seasons')
        .select('id')
        .eq('club_id', club!.id)
        .eq('is_current', true)
        .maybeSingle()

      if (!season) {
        setNextMatch(null)
        setLatestResult(null)
        setLatestMatches([])
        setUpcomingMatches([])
        setSquad([])
        setScorers([])
        return
      }

      const [{ data: nextData }, { data: upcomingData }, { data: resultData }, { data: recentData }, { data: squadData }] =
        await Promise.all([
          supabase
            .from('matches')
            .select('*, competitions(name)')
            .eq('season_id', season.id)
            .is('home_score', null)
            .is('away_score', null)
            .order('match_date', { ascending: true })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('matches')
            .select('*, competitions(name)')
            .eq('season_id', season.id)
            .is('home_score', null)
            .is('away_score', null)
            .order('match_date', { ascending: true })
            .limit(5),
          supabase
            .from('matches')
            .select('*, competitions(name)')
            .eq('season_id', season.id)
            .not('home_score', 'is', null)
            .not('away_score', 'is', null)
            .order('match_date', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('matches')
            .select('*')
            .eq('season_id', season.id)
            .not('home_score', 'is', null)
            .not('away_score', 'is', null)
            .order('match_date', { ascending: false })
            .limit(5),
          supabase
            .from('squad_memberships')
            .select('*, players(*)')
            .eq('season_id', season.id)
            .eq('status', 'active')
            .order('overall_rating', { ascending: false, nullsFirst: false })
            .limit(4),
        ])

      function withCompetitionName(row: unknown): MatchRow | null {
        if (!row) return null
        const { competitions: competitionRel, ...rest } = row as Match & { competitions: { name: string } | null }
        return { ...rest, competition_name: competitionRel?.name ?? '?' }
      }

      setNextMatch(withCompetitionName(nextData))
      setUpcomingMatches(((upcomingData ?? []) as (Match & { competitions: { name: string } | null })[]).map(
        (row) => withCompetitionName(row) as MatchRow,
      ))
      setLatestResult(withCompetitionName(resultData))
      setLatestMatches(recentData ?? [])
      setSquad((squadData ?? []) as SquadRow[])

      // 得点ランキング上位3名（今シーズンの出場記録から集計）
      const [{ data: allMatches }, { data: allSquad }] = await Promise.all([
        supabase.from('matches').select('id').eq('season_id', season.id),
        supabase.from('squad_memberships').select('player_id, squad_number, players(full_name)').eq('season_id', season.id),
      ])
      const matchIds = (allMatches ?? []).map((m) => m.id)
      if (matchIds.length === 0) {
        setScorers([])
      } else {
        const { data: statData } = await supabase.from('match_player_stats').select('player_id, goals').in('match_id', matchIds)
        const goalsByPlayer = new Map<string, number>()
        for (const row of (statData ?? []) as { player_id: string; goals: number }[]) {
          goalsByPlayer.set(row.player_id, (goalsByPlayer.get(row.player_id) ?? 0) + row.goals)
        }
        const squadRows = (allSquad ?? []) as unknown as {
          player_id: string
          squad_number: number | null
          players: { full_name: string } | null
        }[]
        setScorers(
          squadRows
            .map((r) => ({
              playerId: r.player_id,
              name: r.players?.full_name ?? '?',
              squadNumber: r.squad_number,
              goals: goalsByPlayer.get(r.player_id) ?? 0,
            }))
            .filter((r) => r.goals > 0)
            .sort((a, b) => b.goals - a.goals)
            .slice(0, 3),
        )
      }
    }

    load()
  }, [club])

  if (!club) return null

  const slides = newsArticles.slice(0, 3)

  const form = latestMatches
    .map((m) => matchResult(m))
    .filter((r): r is MatchResult => r !== null)
    .reverse()

  return (
    <div>
      <HomeHero clubName={club.name} slides={slides} />
      <HomeQuickLinks />

      {(nextMatch || latestResult) && (
        <section className="bg-club-deep text-white">
          <div className="mx-auto grid max-w-7xl md:grid-cols-2 md:divide-x md:divide-white/15 [&>div:nth-child(2)]:border-t [&>div:nth-child(2)]:border-white/15 md:[&>div:nth-child(2)]:border-t-0">
            <HomeNextMatch clubName={club.name} match={nextMatch} />
            <HomeLatestResult clubName={club.name} match={latestResult} form={form} />
          </div>
        </section>
      )}

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 md:px-8 md:py-14 lg:grid-cols-[minmax(0,1fr)_320px]">
        <HomeLatestNews articles={newsArticles} />
        <HomeTopScorers scorers={scorers} />
      </div>

      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <HomeSquad rows={squad} />
        <div className="grid gap-x-10 md:grid-cols-2">
          <HomeUpcomingMatches matches={upcomingMatches} />
          <HomeLatestMatches clubName={club.name} matches={latestMatches} />
        </div>
        <HomeClub club={club} />
      </div>
    </div>
  )
}
