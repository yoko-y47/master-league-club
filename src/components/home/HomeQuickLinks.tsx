import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// ヒーロー直下の細い一列。リンク集に見えないよう、帯として端まで引く
export default function HomeQuickLinks() {
  const { t } = useLanguage()
  const items = [
    { to: '/players', label: t('home.theSquad') },
    { to: '/matches', label: t('home.quick.matches') },
    { to: '/schedule', label: t('home.quick.schedule') },
    { to: '/club', label: t('footer.club') },
  ]

  return (
    <nav className="border-b border-club-line bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="border-b-[3px] border-transparent px-4 py-4 text-center font-display text-lg font-bold text-club-navy transition-colors hover:border-club-gold md:px-8 md:text-left md:text-xl"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
