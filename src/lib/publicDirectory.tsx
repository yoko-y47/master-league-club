import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabaseClient'
import type { DirectoryGroup } from './directory'
import { useLanguage } from './i18n/LanguageContext'

// 一般公開ページ用の型とデータ取得。読むのは pub_* の公開ビューだけで、基底テーブルは触らない。
// 未ログインでも動く。ログイン必須の ClubContext / ClubGate は使わない。

export type PubClub = {
  id: string
  name: string
  short_name: string | null
  founded_year: number | null
}

export type PubPlayer = {
  id: string
  club_id: string
  full_name: string
  name_kana: string | null
  given_name_en: string | null
  family_name_en: string | null
  nationality: string | null
  birth_date: string | null
  age: number | null
  height_cm: number | null
  weight_kg: number | null
  preferred_foot: 'left' | 'right' | 'both' | null
  profile_ja: string | null
  profile_en: string | null
  photo_url: string | null
  cover_path: string | null
  directory_group: DirectoryGroup
  squad_number: number | null
  position_main: string | null
  position_sub: string | null
  overall_rating: number | null
}

export type PubPlayerSeason = {
  player_id: string
  season_id: string
  season_label: string
  season_start_date: string | null
  season_is_current: boolean
  squad_number: number | null
  position_main: string | null
  position_sub: string | null
  overall_rating: number | null
}

export type PubPlayerSeasonStat = {
  player_id: string
  season_id: string
  season_label: string
  season_start_date: string | null
  appearances: number
  goals: number
  assists: number
}

export type PubPlayerImage = {
  id: string
  player_id: string
  kind: string
  storage_bucket: string
  storage_path: string
  is_cover: boolean
  sort_order: number
  caption: string | null
}

// 表示する写真。公開用のカバー画像があればそれを、なければ従来の写真URLを使う
export function pubPlayerPhotoUrl(player: Pick<PubPlayer, 'cover_path' | 'photo_url'>): string | null {
  if (player.cover_path) {
    return supabase.storage.from('player-photos').getPublicUrl(player.cover_path).data.publicUrl
  }
  return player.photo_url
}

// 表示言語のプロフィール文。なければもう一方の言語で補う
export function usePubProfile(player: Pick<PubPlayer, 'profile_ja' | 'profile_en'>): string | null {
  const { lang } = useLanguage()
  const primary = lang === 'en' ? player.profile_en : player.profile_ja
  const fallback = lang === 'en' ? player.profile_ja : player.profile_en
  return primary?.trim() || fallback?.trim() || null
}

type PublicClubState = { club: PubClub | null; loading: boolean; failed: boolean }

const PublicClubContext = createContext<PublicClubState>({ club: null, loading: true, failed: false })

export function PublicClubProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PublicClubState>({ club: null, loading: true, failed: false })

  useEffect(() => {
    let cancelled = false
    supabase
      .from('pub_club')
      .select('id, name, short_name, founded_year')
      .limit(1)
      .then(({ data, error }) => {
        if (cancelled) return
        setState({ club: error ? null : ((data?.[0] as PubClub | undefined) ?? null), loading: false, failed: !!error })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return <PublicClubContext.Provider value={state}>{children}</PublicClubContext.Provider>
}

export function usePublicClub() {
  return useContext(PublicClubContext)
}
