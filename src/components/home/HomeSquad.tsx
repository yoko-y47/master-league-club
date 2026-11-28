import SectionTitle from '@/components/SectionTitle'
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
      <SectionTitle to="/players" linkLabel={t('home.viewSquad')}>
        {t('home.theSquad')}
      </SectionTitle>

      <PositionGroupedPlayers
        rows={topRows}
        keepOrder
        renderCard={(row) => (
          <PlayerCard player={row.players} squadNumber={row.squad_number} to={`/players/${row.players.id}`} />
        )}
      />
    </section>
  )
}
