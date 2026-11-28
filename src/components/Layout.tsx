import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { supabase } from '@/lib/supabaseClient'
import BackButton from './BackButton'
import ClubCrest from './ClubCrest'
import DesktopNav from './DesktopNav'
import Footer from './Footer'
import LanguageToggle from './LanguageToggle'
import NavMenu from './NavMenu'
import ThemeToggle from './ThemeToggle'

function MenuIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

function QuickIcon({ name }: { name: 'matches' | 'schedule' | 'squad' }) {
  const common = { viewBox: '0 0 24 24', className: 'h-7 w-7', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }
  if (name === 'matches') {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="1" />
        <path d="M12 5v14" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M3 9.5h2.5v5H3M21 9.5h-2.5v5H21" />
      </svg>
    )
  }
  if (name === 'schedule') {
    return (
      <svg {...common}>
        <rect x="4" y="5" width="16" height="15" rx="1.5" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-4 3.1-6.5 7-6.5s7 2.5 7 6.5" />
    </svg>
  )
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { club } = useClub()
  const { t } = useLanguage()
  const location = useLocation()
  const isHome = location.pathname === '/'

  const quickLinks = [
    { to: '/matches', icon: 'matches' as const, label: t('home.quick.matches') },
    { to: '/schedule', icon: 'schedule' as const, label: t('home.quick.schedule') },
    { to: '/players', icon: 'squad' as const, label: t('home.quick.squad') },
  ]

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-club-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-stretch justify-between lg:h-[72px]">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex shrink-0 items-center gap-3 px-4 lg:px-8"
          >
            <ClubCrest size="md" alt={club ? `${club.name} crest` : 'Club crest'} />
            <div className="hidden leading-none sm:block">
              <div className="font-display text-xl font-black text-club-navy lg:text-2xl">{club?.name}</div>
              <div className="mt-1 hidden text-[11px] text-club-muted xl:block">{t('layout.tagline')}</div>
            </div>
          </Link>

          <div className="flex flex-1 items-center justify-end gap-5 px-2 lg:px-8">
            <DesktopNav />

            <div className="hidden h-5 w-px bg-club-line lg:block" />

            <LanguageToggle className="hidden !border-club-line lg:flex [&_button]:text-club-muted [&_button[aria-pressed=true]]:bg-club-navy [&_button[aria-pressed=true]]:text-white" />

            <ThemeToggle className="hidden text-club-muted hover:!bg-club-bg lg:flex" />

            <Link
              to="/admin"
              className="hidden text-xs font-semibold text-club-muted transition-colors hover:text-club-navy lg:inline"
            >
              {t('layout.admin')}
            </Link>

            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="hidden text-xs font-semibold text-club-muted transition-colors hover:text-club-navy lg:inline"
            >
              {t('layout.signOut')}
            </button>

            <div className="flex items-center lg:hidden">
              {quickLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-12 flex-col items-center gap-0.5 py-2 text-club-navy"
                >
                  <QuickIcon name={item.icon} />
                  <span className="text-[10px] font-medium leading-tight text-club-ink">{item.label}</span>
                </Link>
              ))}
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label={t('layout.menuAria')}
                className="flex w-12 flex-col items-center gap-0.5 py-2 text-club-navy"
              >
                <MenuIcon open={menuOpen} />
                <span className="text-[10px] font-medium leading-tight text-club-ink">
                  {menuOpen ? t('layout.menuClose') : t('layout.menu')}
                </span>
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-club-line bg-white lg:hidden">
            <div className="mx-auto max-w-7xl">
              <NavMenu onNavigate={() => setMenuOpen(false)} />
              <div className="flex items-center gap-3 px-4 py-3">
                <ThemeToggle className="text-club-muted hover:!bg-club-bg" />
                <LanguageToggle className="!border-club-line w-fit [&_button]:text-club-muted [&_button[aria-pressed=true]]:bg-club-navy [&_button[aria-pressed=true]]:text-white" />
              </div>
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="block w-full px-4 py-3 text-left font-display text-base font-bold text-club-muted"
              >
                {t('layout.admin')}
              </Link>
              <button
                type="button"
                onClick={() => supabase.auth.signOut()}
                className="block w-full px-4 py-3 text-left font-display text-base font-bold text-club-muted"
              >
                {t('layout.signOut')}
              </button>
            </div>
          </div>
        )}
      </header>

      {isHome ? (
        <main className="flex-1">
          <Outlet />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 pt-6 md:px-8 md:pt-8">
          <BackButton />
          <Outlet />
        </main>
      )}

      <Footer />
    </div>
  )
}
