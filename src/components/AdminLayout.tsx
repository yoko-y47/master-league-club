import { Link, NavLink, Outlet } from 'react-router-dom'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { supabase } from '@/lib/supabaseClient'
import BackButton from './BackButton'
import ClubCrest from './ClubCrest'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'

function linkClasses({ isActive }: { isActive: boolean }) {
  return [
    'shrink-0 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors md:border-l-[3px] md:px-4',
    isActive
      ? 'bg-white/10 text-white md:border-club-gold'
      : 'text-white/60 hover:bg-white/5 hover:text-white md:border-transparent',
  ].join(' ')
}

// 左に管理メニュー（スマホでは横スクロールの帯）、右に作業エリア
export default function AdminLayout() {
  const { club } = useClub()
  const { t } = useLanguage()

  const adminNavItems = [
    { to: '/admin/club', label: t('adminNav.club') },
    { to: '/admin/seasons', label: t('adminNav.seasons') },
    { to: '/admin/players', label: t('adminNav.players') },
    { to: '/admin/directory', label: t('adminNav.directory') },
    { to: '/admin/coach', label: t('adminNav.coach') },
    { to: '/admin/competitions', label: t('adminNav.competitions') },
    { to: '/admin/matches', label: t('adminNav.matches') },
    { to: '/admin/transfers', label: t('adminNav.transfers') },
    { to: '/admin/news', label: t('adminNav.news') },
    { to: '/admin/uniform', label: t('adminNav.uniform') },
    { to: '/admin/kits', label: t('adminNav.kits') },
  ]

  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="sticky top-0 z-20 bg-club-ink text-white md:h-screen md:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:flex-col md:items-start md:gap-5 md:px-5 md:py-6">
          <div className="flex items-center gap-3">
            <ClubCrest size="sm" alt="" />
            <div className="leading-tight">
              <div className="font-display text-xl font-black">{t('layout.admin')}</div>
              <div className="text-[11px] text-white/50">{club?.name}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium">
            <ThemeToggle className="text-white/60 hover:text-white" />
            <LanguageToggle />
          </div>
        </div>

        <nav className="flex overflow-x-auto md:flex-col md:overflow-visible">
          {adminNavItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClasses}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden flex-col gap-1 border-t border-white/10 px-5 py-4 text-xs font-medium text-white/60 md:flex">
          <Link to="/" className="py-1 hover:text-white">
            {t('layout.backToSite')}
          </Link>
          <Link to="/account/password" className="py-1 hover:text-white">
            {t('layout.changePassword')}
          </Link>
          <button type="button" onClick={() => supabase.auth.signOut()} className="py-1 text-left hover:text-white">
            {t('layout.signOut')}
          </button>
        </div>
        <div className="flex gap-4 overflow-x-auto border-t border-white/10 px-4 py-2 text-xs font-medium text-white/60 md:hidden">
          <Link to="/" className="shrink-0 hover:text-white">
            {t('layout.backToSite')}
          </Link>
          <Link to="/account/password" className="shrink-0 hover:text-white">
            {t('layout.changePassword')}
          </Link>
          <button type="button" onClick={() => supabase.auth.signOut()} className="shrink-0 hover:text-white">
            {t('layout.signOut')}
          </button>
        </div>
      </aside>

      <main className="min-w-0 px-4 pb-10 pt-6 md:px-10 md:pt-8">
        <div className="mx-auto max-w-5xl">
          <BackButton />
          <Outlet />
        </div>
      </main>
    </div>
  )
}
