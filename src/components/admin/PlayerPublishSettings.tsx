import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { Player } from '@/lib/players'
import { supabase } from '@/lib/supabaseClient'

type PublishFields = Pick<Player, 'is_public' | 'profile_ja' | 'profile_en'>

const inputClass =
  'w-full rounded-md border border-club-line px-3 py-2 text-sm focus:border-club-navy focus:outline-none'

// 選手編集ページの「名鑑の公開設定」。公開スイッチとプロフィール文を、まとめて保存する。
export default function PlayerPublishSettings({
  player,
  onSaved,
}: {
  player: { id: string } & PublishFields
  onSaved: (fields: PublishFields) => void
}) {
  const { t } = useLanguage()
  const { club } = useClub()
  const [isPublic, setIsPublic] = useState(player.is_public)
  const [profileJa, setProfileJa] = useState(player.profile_ja ?? '')
  const [profileEn, setProfileEn] = useState(player.profile_en ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsPublic(player.is_public)
    setProfileJa(player.profile_ja ?? '')
    setProfileEn(player.profile_en ?? '')
  }, [player.id, player.is_public, player.profile_ja, player.profile_en])

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    setError(null)

    const fields: PublishFields = {
      is_public: isPublic,
      profile_ja: profileJa.trim() || null,
      profile_en: profileEn.trim() || null,
    }
    const { error: updateError } = await supabase.from('players').update(fields).eq('id', player.id)

    setSaving(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setSaved(true)
    onSaved(fields)
  }

  return (
    <section className="mb-8">
      <h2 className="mb-3 font-display text-sm font-semibold text-club-navy">{t('directory.player.heading')}</h2>
      <form onSubmit={handleSave} className="grid max-w-xl gap-3">
        <label className="flex items-center gap-2 text-sm font-medium text-club-ink">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => {
              setIsPublic(e.target.checked)
              setSaved(false)
            }}
            className="h-4 w-4"
          />
          {t('directory.player.publicLabel')}
        </label>
        <p className="-mt-1 text-xs text-club-muted">
          {club?.directory_public ? t('directory.player.clubOn') : t('directory.player.clubOff')}{' '}
          <Link to="/admin/directory" className="font-medium text-club-navy underline">
            {t('directory.player.manage')}
          </Link>
        </p>

        <div>
          <label className="mb-1 block text-xs font-medium text-club-muted">{t('directory.player.profileJa')}</label>
          <textarea
            value={profileJa}
            onChange={(e) => {
              setProfileJa(e.target.value)
              setSaved(false)
            }}
            rows={4}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-club-muted">{t('directory.player.profileEn')}</label>
          <textarea
            value={profileEn}
            onChange={(e) => {
              setProfileEn(e.target.value)
              setSaved(false)
            }}
            rows={4}
            className={inputClass}
          />
        </div>
        <p className="text-xs text-club-muted">{t('directory.player.profileHelp')}</p>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && <p className="text-sm text-emerald-700">{t('directory.player.saved')}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-fit rounded-md bg-club-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {t('common.save')}
        </button>
      </form>
    </section>
  )
}
