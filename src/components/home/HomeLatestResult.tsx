import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { matchResult, resultColors, resultLabels, type Match, type MatchResult } from '@/lib/matches'

type Row = Match & { competition_name: string }

// スコアボード帯の右半分：直近の結果
export default function HomeLatestResult({
  clubName,
  match,
  form = [],
}: {
  clubName: string
  match: Row | null
  form?: MatchResult[]
}) {
  const { t } = useLanguage()
  if (!match) return null

  const [home, away] = match.home_away === 'home' ? [clubName, match.opponent_name] : [match.opponent_name, clubName]
  const { home_score: homeScore, away_score: awayScore } = match
  const result = matchResult(match)

  return (
    <div className="px-4 py-7 md:px-8 md:py-9">
      <div className="flex items-center gap-2 text-sm font-semibold text-club-gold">
        {t('home.latestResult')}
        {result && (
          <span
            className={`inline-flex h-5 w-5 items-center justify-center rounded-sm text-[11px] font-black ${resultColors[result]}`}
          >
            {resultLabels[result]}
          </span>
        )}
      </div>
      <div className="mt-0.5 text-xs text-white/60">
        {match.competition_name}
        {match.round_label ? ` ・ ${match.round_label}` : ''} ・ {match.match_date}
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-5">
        <span className="text-right font-display text-xl font-extrabold leading-tight md:text-2xl">{home}</span>
        <div className="scoreboard-digit text-6xl md:text-8xl">
          {homeScore}
          <span className="px-1 text-club-gold md:px-2">–</span>
          {awayScore}
        </div>
        <span className="text-left font-display text-xl font-extrabold leading-tight md:text-2xl">{away}</span>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
      <Link
        to={`/matches/${match.id}`}
        className="inline-block rounded-sm border border-white/40 px-4 py-2 text-sm font-bold text-white hover:bg-white hover:text-club-navy"
      >
        {t('home.matchReport')}
      </Link>
      {form.length > 1 && (
        <div className="flex items-center gap-1" aria-label={t('home.form')}>
          <span className="mr-1 text-xs text-white/60">{t('home.form')}</span>
          {form.map((r, i) => (
            <span
              key={i}
              className={`inline-flex h-5 w-5 items-center justify-center rounded-sm text-[10px] font-black ${resultColors[r]}`}
            >
              {resultLabels[r]}
            </span>
          ))}
        </div>
      )}
      </div>
    </div>
  )
}
