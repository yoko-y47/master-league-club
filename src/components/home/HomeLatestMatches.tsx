import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { matchResult, resultColors, resultLabels, type Match } from '@/lib/matches'

export default function HomeLatestMatches({ clubName, matches }: { clubName: string; matches: Match[] }) {
  const { t } = useLanguage()
  if (matches.length === 0) return null

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between border-l-4 border-club-gold pl-3">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-club-navy md:text-3xl">
          {t('home.latestMatches')}
        </h2>
        <Link
          to="/matches"
          className="text-xs font-bold uppercase tracking-wider text-club-muted hover:text-club-navy"
        >
          {t('home.viewAll')}
        </Link>
      </div>

      <div className="divide-y divide-club-line rounded-lg border border-club-line bg-white">
        {matches.map((match) => {
          const [home, away] =
            match.home_away === 'home' ? [clubName, match.opponent_name] : [match.opponent_name, clubName]
          const { home_score: homeScore, away_score: awayScore } = match
          const result = matchResult(match)
          return (
            <Link key={match.id} to={`/matches/${match.id}`} className="block px-4 py-4 hover:bg-club-bg">
              {/* Mobile: stacked two-line layout so team names aren't truncated */}
              <div className="flex flex-col gap-1 md:hidden">
                <div className="flex items-center justify-between text-sm text-club-muted">
                  <span>{match.match_date.slice(5)}</span>
                  {result && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${resultColors[result]}`}
                    >
                      {resultLabels[result]}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-3 text-center text-base font-semibold text-club-navy">
                  <span className="flex-1 text-right">{home}</span>
                  <span className="shrink-0 font-display text-2xl font-bold text-club-navy">
                    {homeScore} - {awayScore}
                  </span>
                  <span className="flex-1 text-left">{away}</span>
                </div>
              </div>

              {/* Desktop: single-row layout */}
              <div className="hidden items-center gap-3 md:flex">
                <span className="w-16 shrink-0 text-sm text-club-muted">{match.match_date.slice(5)}</span>
                <span className="flex-1 truncate text-right text-lg font-semibold text-club-navy">{home}</span>
                <span className="shrink-0 font-display text-2xl font-bold text-club-navy">
                  {homeScore} - {awayScore}
                </span>
                <span className="flex-1 truncate text-lg font-semibold text-club-navy">{away}</span>
                {result && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${resultColors[result]}`}
                  >
                    {resultLabels[result]}
                  </span>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
