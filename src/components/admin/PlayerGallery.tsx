import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import {
  playerImageUrl,
  PUBLIC_IMAGE_KINDS,
  resizeToJpeg,
  type PlayerImage,
  type PublicImageKind,
} from '@/lib/playerImages'
import { supabase } from '@/lib/supabaseClient'

const smallButton = 'rounded-md border border-club-line px-2 py-1 text-xs font-medium text-club-muted hover:border-club-navy hover:text-club-navy disabled:opacity-40'

// 選手編集ページの「公開画像」。種別・公開・表紙・並び順・キャプションを管理する。
// 新しく追加した画像は非公開で始まる（公開は1枚ずつ明示的にON）。
export default function PlayerGallery({ playerId }: { playerId: string }) {
  const { t } = useLanguage()
  const { session } = useAuth()
  const [images, setImages] = useState<PlayerImage[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadKind, setUploadKind] = useState<PublicImageKind>('portrait_upper')
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const kindLabels: Record<string, string> = {
    portrait_upper: t('directory.gallery.kind.portraitUpper'),
    portrait_full: t('directory.gallery.kind.portraitFull'),
    match: t('directory.gallery.kind.match'),
    other: t('directory.gallery.kind.other'),
  }

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('player_images')
      .select('*')
      .eq('player_id', playerId)
      .eq('storage_bucket', 'player-photos')
      .order('sort_order')
      .order('created_at')
    if (loadError) setError(loadError.message)
    setImages((data ?? []) as PlayerImage[])
    setLoading(false)
  }, [playerId])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  // 失敗したときはメッセージを出し、成功したら読み込み直す
  async function run(action: () => Promise<{ message: string } | null | void>) {
    setBusy(true)
    setError(null)
    try {
      const failure = await action()
      if (failure) setError(failure.message)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
    await load()
  }

  async function handleUpload(file: File) {
    if (!session) return
    await run(async () => {
      const blob = await resizeToJpeg(file)
      const id = crypto.randomUUID()
      const path = `${session.user.id}/${playerId}/${id}.jpg`
      const { error: uploadError } = await supabase.storage
        .from('player-photos')
        .upload(path, blob, { upsert: false, contentType: 'image/jpeg' })
      if (uploadError) return uploadError

      const nextOrder = images.reduce((max, img) => Math.max(max, img.sort_order), -1) + 1
      const { error: insertError } = await supabase.from('player_images').insert({
        id,
        player_id: playerId,
        kind: uploadKind,
        storage_bucket: 'player-photos',
        storage_path: path,
        is_public: false,
        is_cover: false,
        sort_order: nextOrder,
      })
      if (insertError) {
        // 行が作れなかったら、上げたファイルも残さない
        await supabase.storage.from('player-photos').remove([path])
        return insertError
      }
    })
  }

  async function update(id: string, patch: Partial<Pick<PlayerImage, 'kind' | 'is_public' | 'is_cover' | 'caption'>>) {
    await run(async () => {
      const { error: updateError } = await supabase.from('player_images').update(patch).eq('id', id)
      return updateError
    })
  }

  // 公開を外すときは、表紙も同時に外す（表紙は公開中の画像だけ）
  async function togglePublic(image: PlayerImage) {
    await update(image.id, image.is_public ? { is_public: false, is_cover: false } : { is_public: true })
  }

  // 表紙は1選手に1枚だけ。先に今の表紙を外してから付ける
  async function setCover(image: PlayerImage) {
    await run(async () => {
      const { error: clearError } = await supabase
        .from('player_images')
        .update({ is_cover: false })
        .eq('player_id', playerId)
        .eq('is_cover', true)
      if (clearError) return clearError
      const { error: setError2 } = await supabase.from('player_images').update({ is_cover: true }).eq('id', image.id)
      return setError2
    })
  }

  async function move(index: number, direction: -1 | 1) {
    const a = images[index]
    const b = images[index + direction]
    if (!a || !b) return
    // sort_order が同値でも入れ替わるよう、並び順を振り直す
    const reordered = [...images]
    reordered[index] = b
    reordered[index + direction] = a
    await run(async () => {
      for (let i = 0; i < reordered.length; i++) {
        if (reordered[i].sort_order === i) continue
        const { error: updateError } = await supabase
          .from('player_images')
          .update({ sort_order: i })
          .eq('id', reordered[i].id)
        if (updateError) return updateError
      }
    })
  }

  // ファイルを先に消し、消えたら行を消す。ファイルが消せなかったら行は残す
  async function handleDelete(image: PlayerImage) {
    setConfirmingId(null)
    await run(async () => {
      const { error: removeError } = await supabase.storage.from('player-photos').remove([image.storage_path])
      if (removeError) return removeError
      const { error: deleteError } = await supabase.from('player_images').delete().eq('id', image.id)
      return deleteError
    })
  }

  return (
    <section className="mb-8">
      <h2 className="mb-1 font-display text-sm font-semibold text-club-navy">{t('directory.gallery.heading')}</h2>
      <p className="mb-3 max-w-xl text-xs leading-relaxed text-club-muted">{t('directory.gallery.help')}</p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value={uploadKind}
          onChange={(e) => setUploadKind(e.target.value as PublicImageKind)}
          aria-label={t('directory.gallery.kindLabel')}
          className="rounded-md border border-club-line bg-white px-2 py-2 text-xs focus:border-club-navy focus:outline-none"
        >
          {PUBLIC_IMAGE_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {kindLabels[kind]}
            </option>
          ))}
        </select>
        <label className="cursor-pointer rounded-md border border-club-navy px-3 py-2 text-xs font-semibold text-club-navy hover:bg-club-navy/5">
          {busy ? t('uniforms.uploading') : t('directory.gallery.add')}
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleUpload(file)
              e.target.value = ''
            }}
          />
        </label>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : images.length === 0 ? (
        <p className="text-sm text-club-muted">{t('directory.gallery.empty')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <div key={image.id} className="rounded-lg border border-club-line bg-white p-3">
              <div className="relative">
                <img
                  src={playerImageUrl(image.storage_path)}
                  alt={image.caption ?? ''}
                  className="h-44 w-full rounded-sm bg-club-line/60 object-contain"
                />
                <div className="absolute left-1 top-1 flex gap-1">
                  <span
                    className={`rounded-sm px-1.5 py-0.5 text-[10px] font-semibold ${
                      image.is_public ? 'bg-emerald-700 text-white' : 'bg-club-ink/70 text-white'
                    }`}
                  >
                    {image.is_public ? t('directory.gallery.public') : t('directory.gallery.private')}
                  </span>
                  {image.is_cover && (
                    <span className="rounded-sm bg-club-gold px-1.5 py-0.5 text-[10px] font-semibold text-club-navy">
                      {t('directory.gallery.cover')}
                    </span>
                  )}
                </div>
              </div>

              <select
                value={image.kind}
                disabled={busy}
                onChange={(e) => update(image.id, { kind: e.target.value })}
                aria-label={t('directory.gallery.kindLabel')}
                className="mt-2 w-full rounded-md border border-club-line bg-white px-2 py-1.5 text-xs focus:border-club-navy focus:outline-none"
              >
                {PUBLIC_IMAGE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kindLabels[kind]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                defaultValue={image.caption ?? ''}
                disabled={busy}
                placeholder={t('directory.gallery.caption')}
                onBlur={(e) => {
                  const next = e.target.value.trim() || null
                  if (next !== image.caption) update(image.id, { caption: next })
                }}
                className="mt-2 w-full rounded-md border border-club-line px-2 py-1.5 text-xs focus:border-club-navy focus:outline-none"
              />

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <button type="button" disabled={busy} onClick={() => togglePublic(image)} className={smallButton}>
                  {image.is_public ? t('directory.gallery.makePrivate') : t('directory.gallery.makePublic')}
                </button>
                <button
                  type="button"
                  disabled={busy || !image.is_public || image.is_cover}
                  onClick={() => setCover(image)}
                  className={smallButton}
                >
                  {t('directory.gallery.setCover')}
                </button>
                <button
                  type="button"
                  disabled={busy || index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={t('directory.gallery.moveUp')}
                  className={smallButton}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={busy || index === images.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={t('directory.gallery.moveDown')}
                  className={smallButton}
                >
                  ↓
                </button>
                {confirmingId === image.id ? (
                  <span className="ml-auto flex items-center gap-2 text-xs">
                    <span className="text-club-muted">{t('common.confirmDelete')}</span>
                    <button type="button" onClick={() => handleDelete(image)} className="font-semibold text-red-600 hover:underline">
                      {t('common.yes')}
                    </button>
                    <button type="button" onClick={() => setConfirmingId(null)} className="text-club-muted hover:underline">
                      {t('common.cancel')}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingId(image.id)}
                    className="ml-auto text-xs font-medium text-club-muted hover:text-red-600"
                  >
                    {t('common.delete')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
