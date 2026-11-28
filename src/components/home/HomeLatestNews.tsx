import { Link } from 'react-router-dom'
import SectionTitle from '@/components/SectionTitle'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { News } from '@/lib/news'

// 一覧は画像なしの見出しリスト。左に日付、右に見出し
export default function HomeLatestNews({ articles }: { articles: News[] }) {
  const { t } = useLanguage()
  if (articles.length === 0) return null

  const [lead, ...rest] = articles.slice(0, 5)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <SectionTitle to="/news" linkLabel={t('home.viewAll')}>
        {t('home.latestNews')}
      </SectionTitle>

      <div className="grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Link to={`/news/${lead.slug}`} className="group block">
          {lead.cover_image_url ? (
            <img src={lead.cover_image_url} alt="" className="aspect-[16/10] w-full rounded-sm object-cover" />
          ) : (
            <div className="aspect-[16/10] w-full rounded-sm bg-club-navy" />
          )}
          <div className="mt-3 text-xs text-club-muted">
            {lead.category && <span className="mr-2 font-bold text-club-gold">{lead.category}</span>}
            {new Date(lead.published_at!).toLocaleDateString()}
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold leading-tight text-club-navy group-hover:underline md:text-3xl">
            {lead.title}
          </div>
        </Link>

        <div className="divide-y divide-club-line border-t border-club-line">
          {rest.map((article) => (
            <Link
              key={article.id}
              to={`/news/${article.slug}`}
              className="group grid grid-cols-[88px_1fr] gap-4 py-4 md:grid-cols-[100px_1fr]"
            >
              <div className="text-xs text-club-muted">
                <div className="font-bold text-club-navy">{new Date(article.published_at!).toLocaleDateString()}</div>
                {article.category && <div className="mt-0.5 text-club-gold">{article.category}</div>}
              </div>
              <div className="font-display text-lg font-bold leading-snug text-club-navy group-hover:underline md:text-xl">
                {article.title}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
