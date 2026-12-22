import { Link, Outlet } from 'react-router-dom'
import { PublicClubProvider, usePublicClub } from '@/lib/publicDirectory'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import ClubCrest from './ClubCrest'
import FullPageSpinner from './FullPageSpinner'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'

function Shell() {
  const { club, loading, failed } = usePublicClub()
  const { t } = useLanguage()

  if (loading) return <FullPageSpinner />

  // 公開されていないとき（クラブのスイッチOFF）は、何も出さない。ログイン画面やクラブ作成には誘導しない
  if (!club) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-club-bg px-6 text-center">
        <ClubCrest size="lg" alt="" />
        <h1 className="mt-6 font-display text-3xl font-black text-club-navy md:text-4xl">
          {failed ? t('directory.public.errorTitle') : t('directory.public.closedTitle')}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-club-muted">
          {failed ? t('directory.public.errorBody') : t('directory.public.closedBody')}
        </p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-club-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-8 lg:h-[72px]">
          <Link to="/directory" className="flex min-w-0 items-center gap-3">
            <ClubCrest size="md" alt={`${club.name} crest`} />
            <div className="min-w-0 leading-none">
              <div className="truncate font-display text-lg font-black text-club-navy lg:text-2xl">{club.name}</div>
              <div className="mt-1 text-[11px] text-club-muted">{t('directory.public.siteName')}</div>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-3">
            <LanguageToggle className="!border-club-line [&_button]:text-club-muted [&_button[aria-pressed=true]]:bg-club-navy [&_button[aria-pressed=true]]:text-white" />
            <ThemeToggle className="text-club-muted hover:!bg-club-bg" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 pt-6 md:px-8 md:pt-8">
        <Outlet />
      </main>

      <footer className="bg-club-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-6 md:px-8">
          <ClubCrest size="sm" alt="" />
          <span className="font-display text-lg font-black">{club.name}</span>
          {club.founded_year && (
            <span className="text-xs text-white/70">
              {t('club.founded')} {club.founded_year}
            </span>
          )}
        </div>
        <div className="border-t border-white/15 px-4 py-4 text-center text-[11px] text-white/60 md:px-8">
          © {new Date().getFullYear()} {club.name}. {t('footer.copyright')}
        </div>
      </footer>
    </div>
  )
}

export default function PublicDirectoryLayout() {
  return (
    <PublicClubProvider>
      <Shell />
    </PublicClubProvider>
  )
}
