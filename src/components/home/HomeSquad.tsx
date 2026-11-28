import { Link } from 'react-router-dom'
import PlayerCard from '@/components/PlayerCard'
import PositionGroupedPlayers from '@/components/PositionGroupedPlayers'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { groupPlayersByPosition, type Player, type SquadMembership } from '@/lib/players'

type Row = SquadMembership & { players: Player }

const TOP_PER_GROUP = 3
const MAIN_GROUPS = ['GK', 'DF', 'MF', 'FW']

// 総合値の高い順（未設定は後ろ、同値は背番号順）
function byRatingDesc(a: Row, b: Row) {
  const ra = a.overall_rating ?? -1
  const rb = b.overall_rating ?? -1
  if (ra !== rb) return rb - ra
  return (a.squad_number ?? 999) - (b.squad_number ?? 999)
}

export default function HomeSquad({ rows }: { rows: Row[] }) {
  const { t } = useLanguage()

  // 選手一覧と同じ GK/DF/MF/FW の分け方で、各グループの総合値上位3名ずつ
  const topRows = groupPlayersByPosition(rows, '')
    .filter((group) => MAIN_GROUPS.includes(group.label))
    .flatMap((group) => [...group.rows].sort(byRatingDesc).slice(0, TOP_PER_GROUP))

  if (topRows.length === 0) return null

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between border-l-4 border-club-gold pl-3">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-club-navy md:text-3xl">
          {t('home.theSquad')}
        </h2>
        <Link
          to="/players"
          className="text-xs font-bold uppercase tracking-wider text-club-muted hover:text-club-navy"
        >
          {t('home.viewSquad')}
        </Link>
      </div>

      <PositionGroupedPlayers
        rows={topRows}
        keepOrder
        compact
        renderCard={(row) => (
          <PlayerCard player={row.players} squadNumber={row.squad_number} to={`/players/${row.players.id}`} />
        )}
      />
    </section>
  )
}
