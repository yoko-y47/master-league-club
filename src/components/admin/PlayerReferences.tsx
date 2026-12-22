import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import {
  MASTER_IMAGE_KINDS,
  MASTER_MAX_BYTES,
  MASTER_MIME_EXT,
  MASTER_SIGNED_URL_SECONDS,
  type MasterImageKind,
  type PlayerImage,
} from '@/lib/playerImages'
import { supabase } from '@/lib/supabaseClient'

const BUCKET = 'player-references'
const smallButton =
  'rounded-md border border-club-line px-2 py-1 text-xs font-medium text-club-muted hover:border-club-navy hover:text-club-navy disabled:opacity-40'

// 選手編集ページの「人物マスター」。顔の正面・顔の斜め・全身を、種別ごとに1枚ずつ置く。
// 非公開バケットに、元のまま（再圧縮なし）保存する。表示は期限つきの署名付きURLだけ。
export default function PlayerReferences({ playerId }: { playerId: string }) {
  const { t } = useLanguage()
  const { session } = useAuth()
  const [images, setImages] = useState<PlayerImage[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busyKind, setBusyKind] = useState<MasterImageKind | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmingKind, setConfirmingKind] = useState<MasterImageKind | null>(null)

  const kindLabels: Record<MasterImageKind, string> = {
    face_front: t('directory.ref.kind.faceFront'),
    face_angle: t('directory.ref.kind.faceAngle'),
    full_body: t('directory.ref.kind.fullBody'),
  }

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('player_images')
      .select('*')
      .eq('player_id', playerId)
      .eq('storage_bucket', BUCKET)
      .order('created_at')
    if (loadError) {
      setError(loadError.message)
      setLoading(false)
      return
    }
    const rows = (data ?? []) as PlayerImage[]
    setImages(rows)
    if (rows.length > 0) {
      const { data: signed, error: signError } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(
          rows.map((r) => r.storage_path),
          MASTER_SIGNED_URL_SECONDS,
        )
      if (signError) setError(signError.message)
      const map: Record<string, string> = {}
      for (const item of signed ?? []) {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl
      }
      setUrls(map)
    } else {
      setUrls({})
    }
    setLoading(false)
  }, [playerId])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  async function run(kind: MasterImageKind, action: () => Promise<{ message: string } | null | void>) {
    setBusyKind(kind)
    setError(null)
    try {
      const failure = await action()
      if (failure) setError(failure.message)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusyKind(null)
    await load()
  }

  // 追加、または差し替え。新しいファイルを上げてから行を更新し、最後に古いファイルを消す
  async function handleUpload(kind: MasterImageKind, file: File) {
    if (!session) return
    const ext = MASTER_MIME_EXT[file.type]
    if (!ext) {
      setError(t('directory.ref.errorType'))
      return
    }
    if (file.size > MASTER_MAX_BYTES) {
      setError(t('directory.ref.errorSize'))
      return
    }
    const existing = images.find((i) => i.kind === kind)
    await run(kind, async () => {
      const id = crypto.randomUUID()
      const path = `${session.user.id}/${playerId}/${id}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { upsert: false, contentType: file.type })
      if (uploadError) return uploadError

      const { error: dbError } = existing
        ? await supabase.from('player_images').update({ storage_path: path }).eq('id', existing.id)
        : await supabase.from('player_images').insert({
            id,
            player_id: playerId,
            kind,
            storage_bucket: BUCKET,
            storage_path: path,
            is_public: false,
            is_cover: false,
            sort_order: 0,
          })
      if (dbError) {
        // 行が更新できなかったら、上げたファイルは残さない
        await supabase.storage.from(BUCKET).remove([path])
        return dbError
      }

      if (existing) {
        const { error: removeError } = await supabase.storage.from(BUCKET).remove([existing.storage_path])
        if (removeError) return removeError
      }
    })
  }

  // ファイルを先に消し、消えたら行を消す。ファイルが消せなかったら行は残す
  async function handleDelete(kind: MasterImageKind) {
    const image = images.find((i) => i.kind === kind)
    setConfirmingKind(null)
    if (!image) return
    await run(kind, async () => {
      const { error: removeError } = await supabase.storage.from(BUCKET).remove([image.storage_path])
      if (removeError) return removeError
      const { error: deleteError } = await supabase.from('player_images').delete().eq('id', image.id)
      return deleteError
    })
  }

  return (
    <section className="mb-8">
      <h2 className="mb-1 font-display text-sm font-semibold text-club-navy">{t('directory.ref.heading')}</h2>
      <p className="mb-3 max-w-xl text-xs leading-relaxed text-club-muted">{t('directory.ref.help')}</p>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {MASTER_IMAGE_KINDS.map((kind) => {
            const image = images.find((i) => i.kind === kind)
            const url = image ? urls[image.storage_path] : undefined
            const busy = busyKind !== null
            return (
              <div key={kind} className="rounded-lg border border-club-line bg-white p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-club-navy">{kindLabels[kind]}</span>
                  <span className="rounded-sm bg-club-ink/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {t('directory.ref.private')}
                  </span>
                </div>

                {image ? (
                  url ? (
                    <img
                      src={url}
                      alt={kindLabels[kind]}
                      className="h-44 w-full rounded-sm bg-club-line/60 object-contain"
                    />
                  ) : (
                    <div className="flex h-44 items-center justify-center rounded-sm bg-club-line/60 text-xs text-club-muted">
                      {t('directory.ref.noPreview')}
                    </div>
                  )
                ) : (
                  <div className="flex h-44 items-center justify-center rounded-sm border border-dashed border-club-line text-xs text-club-muted">
                    {t('directory.ref.empty')}
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <label
                    className={`cursor-pointer ${smallButton} ${busy ? 'pointer-events-none opacity-40' : ''}`}
                  >
                    {busyKind === kind
                      ? t('uniforms.uploading')
                      : image
                        ? t('directory.ref.replace')
                        : t('directory.ref.add')}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={busy}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleUpload(kind, file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {url && (
                    <a href={url} target="_blank" rel="noreferrer" className={smallButton}>
                      {t('directory.ref.open')}
                    </a>
                  )}
                  {image &&
                    (confirmingKind === kind ? (
                      <span className="ml-auto flex items-center gap-2 text-xs">
                        <span className="text-club-muted">{t('common.confirmDelete')}</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(kind)}
                          className="font-semibold text-red-600 hover:underline"
                        >
                          {t('common.yes')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingKind(null)}
                          className="text-club-muted hover:underline"
                        >
                          {t('common.cancel')}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmingKind(kind)}
                        className="ml-auto text-xs font-medium text-club-muted hover:text-red-600"
                      >
                        {t('common.delete')}
                      </button>
                    ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
