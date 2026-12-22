import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PlayerCard from '@/components/PlayerCard'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import {
  pubPlayerPhotoUrl,
  usePubProfile,
  type PubPlayer,
  type PubPlayerImage,
  type PubPlayerSeason,
  type PubPlayerSeasonStat,
} from '@/lib/publicDirectory'
import { playerImageUrl } from '@/lib/playerImages'
import { usePublicClub } from '@/lib/publicDirectory'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { supabase } from '@/lib/supabaseClient'

type HistoryRow = {
  season_id: string
  season_label: string
  start: string
  squad_number: number | null
  position: string | null
  overall: number | null
  appearances: number | null
  goals: number | null
  assists: number | null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function BackLink() {
  const { t } = useLanguage()
  return (
    <Link to="/directory" className="mb-4 inline-block text-xs font-semibold text-club-muted hover:text-club-navy">
      {t('directory.public.backToList')}
    </Link>
  )
}

export default function DirectoryPlayer() {
  const { playerId } = useParams()
  const { t } = useLanguage()
  const [player, setPlayer] = useState<PubPlayer | null>(null)
  const [seasons, setSeasons] = useState<PubPlayerSeason[]>([])
  const [stats, setStats] = useState<PubPlayerSeasonStat[]>([])
  const [images, setImages] = useState<PubPlayerImage[]>([])
  const [zoomed, setZoomed] = useState<PubPlayerImage | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // 形が違う ID は問い合わせない（Postgres の型エラーを避ける）
    if (!playerId || !UUID.test(playerId)) {
      setPlayer(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)

    async function load() {
      const [p, s, st, im] = await Promise.all([
        supabase.from('pub_players').select('*').eq('id', playerId).maybeSingle(),
        supabase.from('pub_player_seasons').select('*').eq('player_id', playerId),
        supabase.from('pub_player_season_stats').select('*').eq('player_id', playerId),
        supabase.from('pub_player_images').select('*').eq('player_id', playerId).order('sort_order'),
      ])
      if (cancelled) return
      // 画像だけ読めなくても、ページ自体は出す
      setFailed(!!(p.error || s.error || st.error))
      setImages(im.error ? [] : ((im.data ?? []) as PubPlayerImage[]))
      setPlayer((p.data as PubPlayer | null) ?? null)
      setSeasons((s.data ?? []) as PubPlayerSeason[])
      setStats((st.data ?? []) as PubPlayerSeasonStat[])
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [playerId])

  const history = useMemo<HistoryRow[]>(() => {
    const rows = new Map<string, HistoryRow>()
    for (const s of seasons) {
      rows.set(s.season_id, {
        season_id: s.season_id,
        season_label: s.season_label,
        start: s.season_start_date ?? '',
        squad_number: s.squad_number,
        position: [s.position_main, s.position_sub].filter(Boolean).join(' / ') || null,
        overall: s.overall_rating,
        appearances: null,
        goals: null,
        assists: null,
      })
    }
    for (const st of stats) {
      const row = rows.get(st.season_id) ?? {
        season_id: st.season_id,
        season_label: st.season_label,
        start: st.season_start_date ?? '',
        squad_number: null,
        position: null,
        overall: null,
        appearances: null,
        goals: null,
        assists: null,
      }
      row.appearances = st.appearances
      row.goals = st.goals
      row.assists = st.assists
      rows.set(st.season_id, row)
    }
    return [...rows.values()].sort((a, b) => b.start.localeCompare(a.start))
  }, [seasons, stats])

  const { club } = usePublicClub()
  useDocumentTitle(player ? `${player.full_name} | ${club?.name ?? ''}`.trim() : null)
  const profile = usePubProfile(player ?? { profile_ja: null, profile_en: null })

  if (loading) return <p className="text-sm text-club-muted">{t('common.loading')}</p>
  if (!player) {
    return (
      <>
        <BackLink />
        <p className="text-sm text-club-muted">{failed ? t('directory.public.errorBody') : t('common.notFound.player')}</p>
      </>
    )
  }

  const footLabels: Record<string, string> = {
    left: t('players.form.footLeft'),
    right: t('players.form.footRight'),
    both: t('players.form.footBoth'),
  }
  const groupLabel =
    player.directory_group === 'current'
      ? t('directory.group.current')
      : player.directory_group === 'on_loan'
        ? t('directory.group.onLoan')
        : t('directory.group.alumni')

  const facts: [string, string | null][] = [
    [t('directory.public.fact.nationality'), player.nationality],
    [t('directory.public.fact.age'), player.age !== null ? `${player.age}${t('players.age')}` : null],
    [t('directory.public.fact.birthDate'), player.birth_date],
    [t('directory.public.fact.height'), player.height_cm ? `${player.height_cm}cm` : null],
    [t('directory.public.fact.weight'), player.weight_kg ? `${player.weight_kg}kg` : null],
    [t('directory.public.fact.foot'), player.preferred_foot ? footLabels[player.preferred_foot] : null],
    [
      t('directory.public.fact.position'),
      [player.position_main, player.position_sub].filter(Boolean).join(' / ') || null,
    ],
    [t('directory.public.fact.overall'), player.overall_rating !== null ? String(player.overall_rating) : null],
  ]
  const shownFacts = facts.filter((f): f is [string, string] => f[1] !== null)

  const totals = history.reduce(
    (sum, r) => ({
      appearances: sum.appearances + (r.appearances ?? 0),
      goals: sum.goals + (r.goals ?? 0),
      assists: sum.assists + (r.assists ?? 0),
    }),
    { appearances: 0, goals: 0, assists: 0 },
  )
  const showOverall = history.some((r) => r.overall !== null)
  const hasStats = history.some((r) => r.appearances !== null)

  return (
    <>
      <BackLink />

      <div className="mb-10 bg-club-navy">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center md:p-8">
          <div className="w-44 shrink-0 sm:w-56">
            <PlayerCard
              player={{ ...player, photo_url: pubPlayerPhotoUrl(player) }}
              squadNumber={player.directory_group === 'current' ? player.squad_number : null}
              bare
            />
          </div>
          <div>
            <span className="mb-2 inline-block rounded-sm bg-club-gold px-2 py-0.5 text-xs font-bold text-club-navy">
              {groupLabel}
            </span>
            {player.given_name_en && <div className="font-display text-sm text-club-gold">{player.given_name_en}</div>}
            <h1 className="font-display text-5xl font-black uppercase leading-[0.9] text-white md:text-8xl">
              {player.family_name_en || player.full_name}
            </h1>
            {player.family_name_en && <p className="mt-2 text-base font-medium text-white/80">{player.full_name}</p>}
            {player.name_kana && <p className="mt-1 text-sm text-white/50">{player.name_kana}</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-10">
          {shownFacts.length > 0 && (
            <section>
              <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
                {t('directory.public.profileHeading')}
              </h2>
              <dl className="divide-y divide-club-line border-b border-club-line text-sm">
                {shownFacts.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-2">
                    <dt className="text-club-muted">{label}</dt>
                    <dd className="text-right font-medium text-club-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {profile && (
            <section>
              <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
                {t('directory.public.aboutHeading')}
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-club-ink">{profile}</p>
            </section>
          )}
        </div>

        <section>
          <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
            {t('directory.public.historyHeading')}
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-club-muted">{t('players.membershipHistoryEmpty')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-club-line text-left text-xs text-club-muted">
                    <th className="py-2 pr-3 font-medium">{t('directory.public.col.season')}</th>
                    <th className="px-2 py-2 text-right font-medium">{t('directory.public.col.number')}</th>
                    <th className="px-2 py-2 font-medium">{t('directory.public.col.position')}</th>
                    {showOverall && <th className="px-2 py-2 text-right font-medium">{t('directory.public.col.overall')}</th>}
                    <th className="px-2 py-2 text-right font-medium">{t('directory.public.col.apps')}</th>
                    <th className="px-2 py-2 text-right font-medium">{t('directory.public.col.goals')}</th>
                    <th className="py-2 pl-2 text-right font-medium">{t('directory.public.col.assists')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-club-line">
                  {history.map((row) => (
                    <tr key={row.season_id}>
                      <td className="py-2 pr-3 font-display font-semibold text-club-navy">{row.season_label}</td>
                      <td className="px-2 py-2 text-right text-club-ink">{row.squad_number ?? '—'}</td>
                      <td className="px-2 py-2 text-club-ink">{row.position ?? '—'}</td>
                      {showOverall && <td className="px-2 py-2 text-right text-club-ink">{row.overall ?? '—'}</td>}
                      <td className="px-2 py-2 text-right text-club-ink">{row.appearances ?? 0}</td>
                      <td className="px-2 py-2 text-right text-club-ink">{row.goals ?? 0}</td>
                      <td className="py-2 pl-2 text-right text-club-ink">{row.assists ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
                {hasStats && (
                  <tfoot>
                    <tr className="border-t-2 border-club-navy font-semibold text-club-navy">
                      <td className="py-2 pr-3" colSpan={showOverall ? 4 : 3}>
                        {t('directory.public.col.total')}
                      </td>
                      <td className="px-2 py-2 text-right">{totals.appearances}</td>
                      <td className="px-2 py-2 text-right">{totals.goals}</td>
                      <td className="py-2 pl-2 text-right">{totals.assists}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </section>
      </div>

      {images.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 border-b-2 border-club-navy pb-1.5 font-display text-2xl font-extrabold leading-none text-club-navy">
            {t('directory.public.galleryHeading')}
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {images.map((image) => (
              <figure key={image.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setZoomed(image)}
                  aria-label={image.caption || player.full_name}
                  className="block w-full overflow-hidden rounded-sm bg-club-line/60"
                >
                  <img
                    src={playerImageUrl(image.storage_path)}
                    alt={image.caption || player.full_name}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover"
                  />
                </button>
                {image.caption && <figcaption className="mt-1 text-xs text-club-muted">{image.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomed(null)}
          onKeyDown={(e) => e.key === 'Escape' && setZoomed(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4"
        >
          <img
            src={playerImageUrl(zoomed.storage_path)}
            alt={zoomed.caption || player.full_name}
            className="max-h-[80vh] max-w-full object-contain"
          />
          {zoomed.caption && <p className="text-sm text-white/80">{zoomed.caption}</p>}
          <button type="button" autoFocus className="text-xs font-semibold text-white/70 hover:text-white">
            {t('directory.public.close')}
          </button>
        </div>
      )}
    </>
  )
}
