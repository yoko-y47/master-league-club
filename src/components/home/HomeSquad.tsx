import SectionTitle from '@/components/SectionTitle'
import PlayerCard from '@/components/PlayerCard'
import PositionGroupedPlayers from '@/components/PositionGroupedPlayers'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { Player, SquadMembership } from '@/lib/players'

type Row = SquadMembership & { players: Player }

export default function HomeSquad({ rows }: { rows: Row[] }) {
  const { t } = useLanguage()
  if (rows.length === 0) return null

  return (
    <section className="mb-10">
      <SectionTitle to="/players" linkLabel={t('home.viewSquad')}>
        {t('home.theSquad')}
      </SectionTitle>

      <PositionGroupedPlayers
        rows={rows}
        renderCard={(row) => (
          <PlayerCard player={row.players} squadNumber={row.squad_number} to={`/players/${row.players.id}`} />
        )}
      />
    </section>
  )
}
