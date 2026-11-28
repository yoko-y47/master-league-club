import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// ヒーロー右側のナビ。左の記事エリアと同じ高さに揃え、行き先と何が見られるかを一言添える
export default function HomeQuickLinks() {
  const { t } = useLanguage()
  const items = [
    { to: '/players', label: t('home.theSquad'), note: t('players.pageDesc.public') },
    { to: '/matches', label: t('home.quick.matches'), note: t('matches.pageDesc.public') },
    { to: '/schedule', label: t('home.quick.schedule'), note: t('schedule.desc') },
    { to: '/club', label: t('footer.club'), note: t('club.about') },
  ]

  return (
    <nav className="grid grid-cols-2 gap-3 md:grid-cols-1 md:grid-rows-4">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className="group flex min-h-[88px] flex-col justify-center rounded-md bg-club-navy px-5 py-4 text-white transition-colors hover:bg-club-navy-2"
        >
          <span className="flex items-center justify-between gap-2 font-display text-2xl font-bold leading-none">
            {item.label}
            <svg
              viewBox="0 0 16 16"
              className="h-4 w-4 shrink-0 text-club-gold transition-transform group-hover:translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 3l5 5-5 5" />
            </svg>
          </span>
          <span className="mt-1.5 text-sm text-white/75">{item.note}</span>
        </Link>
      ))}
    </nav>
  )
}
