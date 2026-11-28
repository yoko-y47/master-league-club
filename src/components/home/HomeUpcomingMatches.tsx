import { Link } from 'react-router-dom'
import SectionTitle from '@/components/SectionTitle'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useHomeAwayLabels, type Match } from '@/lib/matches'

type Row = Match & { competition_name: string }

export default function HomeUpcomingMatches({ matches }: { matches: Row[] }) {
  const { t } = useLanguage()
  const homeAwayLabels = useHomeAwayLabels()
  if (matches.length === 0) return null

  return (
    <section className="mb-10">
      <SectionTitle to="/schedule" linkLabel={t('home.viewAll')}>
        {t('home.upcomingMatches')}
      </SectionTitle>

      <div className="divide-y divide-club-line">
        {matches.map((match) => (
          <Link key={match.id} to={`/matches/${match.id}`} className="block px-1 py-3 text-sm hover:bg-white">
            <div className="flex items-center gap-3">
              <div className="w-20 shrink-0 text-xs text-club-muted">
                <div className="font-display text-2xl font-black leading-none text-club-navy">{match.match_date.slice(5).replace('-', '.')}</div>
                {match.kickoff_time && <div>{match.kickoff_time.slice(0, 5)} KO</div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-lg font-bold text-club-navy">
                  vs {match.opponent_name}{' '}
                  <span className="rounded-sm bg-club-line/70 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-club-muted">
                    {homeAwayLabels[match.home_away]}
                  </span>
                </div>
                <div className="truncate text-xs text-club-muted">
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
