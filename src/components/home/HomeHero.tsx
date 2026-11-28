import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ClubCrest from '@/components/ClubCrest'
import HeroPhoto from '@/components/HeroPhoto'
import type { News } from '@/lib/news'

// 全幅のスタジアム写真。左上にクラブ名、左下に最新ニュースの見出しプレート
export default function HomeHero({ clubName, slides }: { clubName: string; slides: News[] }) {
  const [index, setIndex] = useState(0)
  const count = slides.length

  useEffect(() => {
    if (count < 2) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 7000)
    return () => clearInterval(timer)
  }, [count])

  const current = count > 0 ? slides[index % count] : null

  return (
    <section className="relative min-h-[420px] overflow-hidden text-white md:min-h-[520px]">
      <HeroPhoto />

      <div className="relative mx-auto flex min-h-[420px] max-w-7xl flex-col justify-between px-4 pt-8 md:min-h-[520px] md:px-8 md:pt-12">
        <div className="flex items-center gap-4">
          <ClubCrest size="lg" alt={`${clubName} crest`} />
          <h1 className="font-display text-5xl font-black leading-[0.9] md:text-8xl">{clubName}</h1>
        </div>

        {current && (
          <div className="flex items-end justify-between gap-4">
            <Link
              to={`/news/${current.slug}`}
              className="block w-full bg-white px-5 pb-5 pt-4 md:w-auto md:max-w-[62%] md:px-8 md:pb-6"
            >
              {current.category && <div className="mb-1 text-xs font-bold text-club-gold">{current.category}</div>}
              <div className="font-display text-2xl font-black normal-case leading-[1.1] text-club-navy md:text-4xl">
                {current.title}
              </div>
            </Link>
            {count > 1 && (
              <div className="mb-2 hidden gap-1 md:flex">
                {slides.map((slide, i) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`${i + 1}`}
                    aria-current={i === index}
                    onClick={() => setIndex(i)}
                    className={`h-1.5 transition-all ${i === index ? 'w-8 bg-club-gold' : 'w-5 bg-white/60 hover:bg-white'}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
