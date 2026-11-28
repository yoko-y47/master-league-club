import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// ヒーロー横の縦リンク。罫線で区切り、触れたら紺に塗りつぶす
export default function HomeQuickLinks() {
  const { t } = useLanguage()
  const items = [
    { to: '/players', label: t('home.theSquad') },
    { to: '/matches', label: t('home.quick.matches') },
    { to: '/schedule', label: t('home.quick.schedule') },
    { to: '/club', label: t('footer.club') },
  ]

  return (
    <nav className="flex flex-col border-t-2 border-club-navy">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className="group flex flex-1 items-center justify-between border-b border-club-line px-1 py-4 font-display text-3xl font-black text-club-navy transition-colors hover:bg-club-navy hover:px-4 hover:text-white md:py-0"
        >
          {item.label}
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4 text-club-muted group-hover:text-club-gold"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 3l5 5-5 5" />
          </svg>
        </Link>
      ))}
    </nav>
  )
}
