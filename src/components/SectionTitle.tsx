import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

// セクション見出し。下の太い罫線が、その下のリストの上端になる
export default function SectionTitle({
  children,
  to,
  linkLabel,
  as: Tag = 'h2',
}: {
  children: ReactNode
  to?: string
  linkLabel?: string
  as?: 'h2' | 'h3'
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4 border-b-2 border-club-navy pb-1.5">
      <Tag className="font-display text-2xl font-extrabold leading-none text-club-navy md:text-3xl">{children}</Tag>
      {to && linkLabel && (
        <Link to={to} className="shrink-0 text-xs font-semibold text-club-muted hover:text-club-navy">
          {linkLabel}
        </Link>
      )}
    </div>
  )
}
