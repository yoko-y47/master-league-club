import type { ReactNode } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { groupPlayersByPosition, type Player, type SquadMembership } from '@/lib/players'

type Row = SquadMembership & { players: Player }

export default function PositionGroupedPlayers({
  rows,
  renderCard,
  keepOrder = false,
  compact = false,
}: {
  rows: Row[]
  renderCard: (row: Row) => ReactNode
  // true のとき、グループ内は渡した順のまま並べる（背番号順に並べ直さない）
  keepOrder?: boolean
  // true のとき、ポジションを2列に並べ、各ポジションは3人ずつ横に並べる（少人数の表示用）
  compact?: boolean
}) {
  const { t } = useLanguage()
  const order = new Map(rows.map((row, index) => [row.id, index]))
  const groups = groupPlayersByPosition(rows, t('players.positionOther')).map((group) =>
    keepOrder ? { ...group, rows: [...group.rows].sort((a, b) => order.get(a.id)! - order.get(b.id)!) } : group,
  )

  return (
    <div className={compact ? 'grid gap-x-10 gap-y-8 md:grid-cols-2' : 'space-y-6'}>
      {groups.map((group) => (
        <div key={group.label}>
          <h3 className="mb-3 border-b border-club-line pb-1 font-display text-base font-bold text-club-muted">
            {group.label}
          </h3>
          <div
            className={
              compact
                ? 'grid grid-cols-3 gap-x-4 gap-y-6'
                : 'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
            }
          >
            {group.rows.map((row) => (
              <div key={row.id} className="min-w-0">
                {renderCard(row)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
