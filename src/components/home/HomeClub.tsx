import { Link } from 'react-router-dom'
import ClubCrest from '@/components/ClubCrest'
import type { Club } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export default function HomeClub({ club }: { club: Club }) {
  const { t } = useLanguage()
  return (
    <section className="mb-10 rounded-sm bg-club-navy p-5 text-white">
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
        <ClubCrest size="sm" alt={`${club.name} crest`} />
        <div className="flex-1">
          <h2 className="font-display text-2xl font-black">{club.name}</h2>
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-xs text-white/70 sm:justify-start">
            {club.founded_year && <span>{t('club.founded')} {club.founded_year}</span>}
            {club.stadium_name && <span>{club.stadium_name}</span>}
          </div>
        </div>
        <Link
          to="/club"
          className="shrink-0 rounded-sm bg-club-gold px-4 py-2 text-sm font-bold text-club-navy hover:brightness-110"
        >
          {t('club.about')}
        </Link>
      </div>
    </section>
  )
}
