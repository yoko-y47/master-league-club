import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useHomeAwayLabels, type Match } from '@/lib/matches'

type Row = Match & { competition_name: string }

export default function HomeUpcomingMatches({ matches }: { matches: Row[] }) {
  const { t } = useLanguage()
  const homeAwayLabels = useHomeAwayLabels()
  if (matches.length === 0) return null

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between border-l-4 border-club-gold pl-3">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-club-navy md:text-3xl">
          {t('home.upcomingMatches')}
        </h2>
        <Link
          to="/schedule"
          className="text-xs font-bold uppercase tracking-wider text-club-muted hover:text-club-navy"
        >
          {t('home.viewAll')}
        </Link>
      </div>

      <div className="divide-y divide-club-line rounded-lg border border-club-line bg-white">
        {matches.map((match) => (
          <Link key={match.id} to={`/matches/${match.id}`} className="block px-4 py-4 hover:bg-club-bg">
            <div className="flex items-center gap-3">
              <div className="w-20 shrink-0 text-sm text-club-muted">
                <div className="font-display text-2xl font-bold leading-none text-club-navy">{match.match_date.slice(5)}</div>
                {match.kickoff_time && <div>{match.kickoff_time.slice(0, 5)} KO</div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-xl font-bold text-club-navy">
                  vs {match.opponent_name}{' '}
                  <span className="rounded-full bg-club-bg px-2 py-0.5 align-middle text-xs font-semibold text-club-muted">
                    {homeAwayLabels[match.home_away]}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-sm text-club-muted">
                  {match.competition_name}
                  {match.round_label ? ` ・ ${match.round_label}` : ''}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
