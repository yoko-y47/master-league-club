import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ClubCrest from '@/components/ClubCrest'
import type { News } from '@/lib/news'

// 画像を大きく見せ、見出しは画像の上に重ねた白いプレートに置く
export default function HomeHero({ clubName, slides }: { clubName: string; slides: News[] }) {
  const [index, setIndex] = useState(0)
  const count = slides.length

  useEffect(() => {
    if (count < 2) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 7000)
    return () => clearInterval(timer)
  }, [count])

  if (count === 0) {
    return (
      <section className="flex min-h-[280px] flex-col items-start justify-end gap-4 bg-club-navy p-6 text-white md:h-full md:min-h-[440px] md:p-10">
        <ClubCrest size="lg" alt={`${clubName} crest`} />
        <h1 className="font-display text-6xl font-black leading-[0.9] md:text-8xl">{clubName}</h1>
      </section>
    )
  }

  const current = slides[index % count]

  return (
    <section className="relative min-h-[320px] overflow-hidden bg-club-navy md:h-full md:min-h-[440px]">
      {current.cover_image_url ? (
        <img
          key={current.id}
          src={current.cover_image_url}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center opacity-20">
          <ClubCrest size="lg" alt="" />
        </div>
      )}

      <Link
        to={`/news/${current.slug}`}
        className="absolute bottom-0 left-0 right-0 bg-white px-5 pb-6 pt-4 md:right-auto md:max-w-[75%] md:px-8 md:pb-8 md:pt-5"
      >
        {current.category && <div className="mb-1 text-xs font-bold text-club-gold">{current.category}</div>}
        <h1 className="font-display text-3xl font-black leading-[1.05] text-club-navy md:text-5xl">{current.title}</h1>
      </Link>

      {count > 1 && (
        <div className="absolute right-3 top-3 flex gap-1">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className={`h-1.5 transition-all ${i === index ? 'w-8 bg-club-gold' : 'w-5 bg-white/70 hover:bg-white'}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
