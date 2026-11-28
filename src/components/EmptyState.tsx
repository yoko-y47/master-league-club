import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// 空表示。何が空なのかと、次にやることを出す。文言は empty.<name>.* に置く
export default function EmptyState({ name, to }: { name: string; to?: string }) {
  const { t } = useLanguage()

  return (
    <div className="border-y border-club-line py-10 md:py-14">
      <div className="max-w-md">
        <p className="font-display text-3xl font-black leading-tight text-club-navy md:text-4xl">
          {t(`empty.${name}.title`)}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-club-muted">{t(`empty.${name}.body`)}</p>
        {to && (
          <Link
            to={to}
            className="mt-5 inline-block rounded-sm bg-club-navy px-4 py-2 text-sm font-bold text-white hover:bg-club-navy-2"
          >
            {t(`empty.${name}.action`)}
          </Link>
        )}
      </div>
    </div>
  )
}
