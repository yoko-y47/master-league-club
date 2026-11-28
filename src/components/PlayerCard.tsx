import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import PlayerName from '@/components/PlayerName'
import type { Player } from '@/lib/players'

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function PlayerCard({
  player,
  squadNumber,
  to,
  subtitle,
  badge,
  footer,
  bare = false,
}: {
  player: Pick<Player, 'full_name' | 'given_name_en' | 'family_name_en' | 'photo_url'>
  squadNumber?: number | null
  to?: string
  subtitle?: ReactNode
  badge?: ReactNode
  footer?: ReactNode
  bare?: boolean
}) {
  const content = (
    <>
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-club-line/60">
        {player.photo_url ? (
          <img src={player.photo_url} alt={player.full_name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-5xl font-black text-club-navy/40">
            {initials(player.full_name)}
          </div>
        )}
        {squadNumber !== null && squadNumber !== undefined && (
          <div className="scoreboard-digit absolute bottom-0 left-0 bg-club-navy px-2.5 pb-1.5 pt-2 text-3xl text-white md:text-4xl">
            {squadNumber}
          </div>
        )}
        {badge && <div className="absolute right-2 top-2">{badge}</div>}
      </div>
      <div className="mt-2.5">
        <PlayerName player={player} size="md" />
        {subtitle && <div className="mt-0.5 text-xs text-club-muted">{subtitle}</div>}
        {footer && <div className="mt-1">{footer}</div>}
      </div>
    </>
  )

  if (bare) {
    return <div>{content}</div>
  }

  if (to) {
    return (
      <Link
        to={to}
        className="group block border-b-[3px] border-transparent pb-2 transition-colors hover:border-club-gold"
      >
        {content}
      </Link>
    )
  }

  return <div className="pb-2">{content}</div>
}
