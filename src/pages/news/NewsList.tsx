import EmptyState from '@/components/EmptyState'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '@/components/PublicPageHeading'
import { useClub } from '@/lib/ClubContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { supabase } from '@/lib/supabaseClient'
import type { News } from '@/lib/news'

export default function NewsList() {
  const { club } = useClub()
  const { t } = useLanguage()
  const [articles, setArticles] = useState<News[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!club) return
    setLoading(true)
    supabase
      .from('news')
      .select('*')
      .eq('club_id', club.id)
      .not('published_at', 'is', null)
      .order('published_at', { ascending: false })
      .then(({ data }) => {
        setArticles(data ?? [])
        setLoading(false)
      })
  }, [club])

  return (
    <>
      <PageHeading
        title={t('news.pageTitle')}
        description={t('news.pageDesc.public')}
        variant="count"
        count={loading ? undefined : articles.length}
      />

      {loading ? (
        <p className="text-sm text-club-muted">{t('common.loading')}</p>
      ) : articles.length === 0 ? (
        <EmptyState name="news" to="/admin/news" />
      ) : (
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <Link
              key={article.id}
              to={`/news/${article.slug}`}
              className="group block border-b-[3px] border-transparent pb-3 transition-colors hover:border-club-gold"
            >
              {article.cover_image_url ? (
                <img src={article.cover_image_url} alt="" className="aspect-[16/10] w-full rounded-sm object-cover" />
              ) : (
                <div className="aspect-[16/10] w-full rounded-sm bg-club-navy" />
              )}
              <div className="pt-3">
                {article.category && (
                  <div className="mb-1 text-[10px] font-bold text-club-gold">
                    {article.category}
                  </div>
                )}
                <div className="font-display text-xl font-extrabold leading-snug text-club-navy group-hover:underline">{article.title}</div>
                <div className="mt-1 text-xs text-club-muted">
                  {new Date(article.published_at!).toLocaleDateString()}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
