import HeroPhoto from './HeroPhoto'

type Variant = 'rule' | 'band' | 'count'

// rule: 太い罫線の見出し（標準）／ band: 写真を染めた紺の帯／ count: 右に件数を大きく出す
export default function PublicPageHeading({
  title,
  description,
  variant = 'rule',
  count,
}: {
  title: string
  description?: string
  variant?: Variant
  count?: number | string
}) {
  if (variant === 'band') {
    return (
      <div className="relative mb-8 overflow-hidden bg-club-deep px-5 py-10 text-white md:px-10 md:py-16">
        <HeroPhoto />
        <div className="relative">
          <h1 className="font-display text-5xl font-black leading-[0.9] md:text-7xl">{title}</h1>
          {description && <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75">{description}</p>}
        </div>
      </div>
    )
  }

  if (variant === 'count') {
    return (
      <div className="mb-8 border-b-2 border-club-navy pb-4">
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-display text-4xl font-black leading-none text-club-navy md:text-6xl">{title}</h1>
          {count !== undefined && (
            <div className="scoreboard-digit text-6xl text-club-gold md:text-8xl" aria-label={`${count}`}>
              {count}
            </div>
          )}
        </div>
        {description && <p className="mt-3 max-w-xl text-sm leading-relaxed text-club-muted">{description}</p>}
      </div>
    )
  }

  return (
    <div className="mb-8 border-b-2 border-club-navy pb-4">
      <h1 className="font-display text-4xl font-black leading-none text-club-navy md:text-6xl">{title}</h1>
      {description && <p className="mt-3 max-w-xl text-sm leading-relaxed text-club-muted">{description}</p>}
    </div>
  )
}
