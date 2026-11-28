import { Link } from 'react-router-dom'
import SectionTitle from '@/components/SectionTitle'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export type TopScorer = { playerId: string; name: string; squadNumber: number | null; goals: number }

// 得点ランキング上位3名。詳細は既存のランキングページへ
export default function HomeTopScorers({ scorers }: { scorers: TopScorer[] }) {
  const { t } = useLanguage()
  if (scorers.length === 0) return null

  return (
    <aside>
      <SectionTitle to="/team/rankings" linkLabel={t('home.viewAll')}>
        {t('home.topScorers')}
      </SectionTitle>
      <ol className="divide-y divide-club-line border-t border-club-line">
        {scorers.map((s, i) => (
          <li key={s.playerId}>
            <Link to={`/players/${s.playerId}`} className="flex items-center gap-4 py-3 hover:bg-white">
              <span className={`scoreboard-digit w-6 text-3xl ${i === 0 ? 'text-club-gold' : 'text-club-muted'}`}>{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-xl font-extrabold text-club-navy">{s.name}</span>
                {s.squadNumber !== null && <span className="text-xs text-club-muted">#{s.squadNumber}</span>}
              </span>
              <span className="scoreboard-digit text-4xl text-club-navy">{s.goals}</span>
            </Link>
          </li>
        ))}
      </ol>
    </aside>
  )
}
