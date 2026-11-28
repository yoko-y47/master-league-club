import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { News } from '@/lib/news'

function Meta({ article }: { article: News }) {
  return (
    <div className="flex items-center gap-2 text-xs font-semibold">
      {article.category && (
        <>
          <span className="text-club-gold">{article.category}</span>
          <span className="h-3 w-px bg-club-line" />
        </>
      )}
      <span className="text-club-muted">{new Date(article.published_at!).toLocaleDateString()}</span>
    </div>
  )
}

// 1本目を大きく（2列ぶん）、残りは3列。スマホは1列ずつ縦に並べ、見出しを折り返さず読める幅にする
export default function HomeLatestNews({ articles }: { articles: News[] }) {
  const { t } = useLanguage()
  if (articles.length === 0) return null

  return (
    <section className="bg-club-navy py-10 text-white md:py-14">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="font-display text-3xl font-bold md:text-4xl">{t('home.latestNews')}</h2>
          <Link
            to="/news"
            className="shrink-0 rounded-md bg-club-gold px-5 py-2.5 font-display text-sm font-bold text-club-navy hover:opacity-90"
          >
            {t('home.viewAll')}
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.slice(0, 5).map((article, index) => {
            const lead = index === 0
            return (
              <Link
                key={article.id}
                to={`/news/${article.slug}`}
                className={`group flex flex-col overflow-hidden rounded-lg bg-white text-club-navy transition-shadow hover:shadow-xl ${
                  lead ? 'sm:col-span-2' : ''
                }`}
              >
                {article.cover_image_url ? (
                  <img
                    src={article.cover_image_url}
                    alt=""
                    className={`w-full object-cover ${lead ? 'h-48 md:h-64' : 'h-40'}`}
                  />
                ) : (
                  <div className={`w-full bg-club-navy-2 ${lead ? 'h-48 md:h-64' : 'h-40'}`} />
                )}
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div
                    className={`font-display font-bold normal-case leading-snug group-hover:underline ${
                      lead ? 'text-2xl md:text-3xl' : 'text-xl'
                    }`}
                  >
                    {article.title}
                  </div>
                  <Meta article={article} />
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
