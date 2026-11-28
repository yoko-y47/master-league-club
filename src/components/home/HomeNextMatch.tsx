import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { Match } from '@/lib/matches'

type Row = Match & { competition_name: string }

// スコアボード帯の左半分：次の試合
export default function HomeNextMatch({ clubName, match }: { clubName: string; match: Row | null }) {
  const { t } = useLanguage()
  if (!match) return null

  const [home, away] = match.home_away === 'home' ? [clubName, match.opponent_name] : [match.opponent_name, clubName]
  const [, month, day] = match.match_date.split('-')

  return (
    <div className="px-4 py-7 md:px-8 md:py-9">
      <div className="text-sm font-semibold text-club-gold">{t('home.nextMatch')}</div>
      <div className="mt-0.5 text-xs text-white/60">
        {match.competition_name}
        {match.round_label ? ` ・ ${match.round_label}` : ''}
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-5">
        <span className="text-right font-display text-xl font-extrabold leading-tight md:text-2xl">{home}</span>
        <div className="text-center">
          <div className="scoreboard-digit text-6xl md:text-8xl">
            {month}
            <span className="text-club-gold">.</span>
            {day}
          </div>
          {match.kickoff_time && (
            <div className="mt-2 font-display text-lg font-bold text-white/70">{match.kickoff_time.slice(0, 5)}</div>
          )}
        </div>
        <span className="text-left font-display text-xl font-extrabold leading-tight md:text-2xl">{away}</span>
      </div>

      <Link
        to={`/matches/${match.id}`}
        className="mt-6 inline-block rounded-sm bg-club-gold px-4 py-2 text-sm font-bold text-club-navy hover:brightness-110"
      >
        {t('home.matchCenter')}
      </Link>
    </div>
  )
}
