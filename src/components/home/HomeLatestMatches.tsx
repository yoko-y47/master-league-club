import { Link } from 'react-router-dom'
import SectionTitle from '@/components/SectionTitle'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { matchResult, resultColors, resultLabels, type Match } from '@/lib/matches'

export default function HomeLatestMatches({ clubName, matches }: { clubName: string; matches: Match[] }) {
  const { t } = useLanguage()
  if (matches.length === 0) return null

  return (
    <section className="mb-10">
      <SectionTitle to="/matches" linkLabel={t('home.viewAll')}>
        {t('home.latestMatches')}
      </SectionTitle>

      <div className="divide-y divide-club-line">
        {matches.map((match) => {
          const [home, away] =
            match.home_away === 'home' ? [clubName, match.opponent_name] : [match.opponent_name, clubName]
          const { home_score: homeScore, away_score: awayScore } = match
          const result = matchResult(match)
          return (
            <Link key={match.id} to={`/matches/${match.id}`} className="block px-1 py-3 text-sm hover:bg-white">
              {/* Mobile: stacked two-line layout so team names aren't truncated */}
              <div className="flex flex-col gap-1 md:hidden">
                <div className="flex items-center justify-between text-xs text-club-muted">
                  <span>{match.match_date.slice(5)}</span>
                  {result && (
                    <span
                      className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-black ${resultColors[result]}`}
                    >
                      {resultLabels[result]}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-3 text-center font-medium text-club-navy">
                  <span className="flex-1 text-right">{home}</span>
                  <span className="shrink-0 font-display text-2xl font-black text-club-navy">
                    {homeScore} - {awayScore}
                  </span>
                  <span className="flex-1 text-left">{away}</span>
                </div>
              </div>

              {/* Desktop: single-row layout */}
              <div className="hidden items-center gap-3 md:flex">
                <span className="w-14 shrink-0 text-xs text-club-muted">{match.match_date.slice(5)}</span>
                <span className="flex-1 truncate text-right font-medium text-club-navy">{home}</span>
                <span className="shrink-0 font-display text-2xl font-black text-club-navy">
                  {homeScore} - {awayScore}
                </span>
                <span className="flex-1 truncate font-medium text-club-navy">{away}</span>
                {result && (
                  <span
                    className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-black ${resultColors[result]}`}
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
