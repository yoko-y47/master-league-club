import { Link } from 'react-router-dom'
import ClubCrest from '@/components/ClubCrest'
import HeroPhoto from '@/components/HeroPhoto'
import SectionTitle from '@/components/SectionTitle'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export default function Club() {
  const { club } = useClub()
  const { t } = useLanguage()

  if (!club) return <p className="text-sm text-club-muted">{t('common.loading')}</p>

  const facts = [
    club.founded_year ? { label: t('club.founded'), value: String(club.founded_year) } : null,
    club.stadium_name ? { label: t('club.stadium'), value: club.stadium_name } : null,
    club.short_name ? { label: t('club.shortName'), value: club.short_name } : null,
  ].filter((f): f is { label: string; value: string } => f !== null)

  const years = club.founded_year ? new Date().getFullYear() - club.founded_year : null

  return (
    <>
      <div className="relative mb-10 overflow-hidden bg-club-deep px-5 py-12 text-white md:px-10 md:py-20">
        <HeroPhoto />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <ClubCrest size="lg" alt={`${club.name} crest`} />
            <h1 className="mt-5 font-display text-6xl font-black leading-[0.9] md:text-9xl">{club.name}</h1>
          </div>
          {years !== null && years > 0 && (
            <div className="md:text-right">
              <div className="scoreboard-digit text-7xl text-club-gold md:text-9xl">{years}</div>
              <div className="mt-2 text-sm text-white/70">{t('club.years')}</div>
            </div>
          )}
        </div>
      </div>

      {facts.length > 0 && (
        <section className="mb-12">
          <SectionTitle>{t('club.facts')}</SectionTitle>
          <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label} className="border-b border-club-line pb-4">
                <dt className="text-xs font-semibold text-club-muted">{f.label}</dt>
                <dd className="mt-1 font-display text-4xl font-black leading-none text-club-navy">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="mb-12">
        <SectionTitle>{t('club.about')}</SectionTitle>
        {club.description ? (
          <p className="max-w-[38em] whitespace-pre-wrap text-base leading-[1.9] text-club-ink">{club.description}</p>
        ) : (
          <div className="max-w-md">
            <p className="text-sm leading-relaxed text-club-muted">{t('club.descriptionEmpty')}</p>
            <Link
              to="/admin/club"
              className="mt-4 inline-block rounded-sm bg-club-navy px-4 py-2 text-sm font-bold text-white hover:bg-club-navy-2"
            >
              {t('club.descriptionAction')}
            </Link>
          </div>
        )}
      </section>
    </>
  )
}
