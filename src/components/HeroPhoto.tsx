import { HERO_IMAGE } from '@/lib/heroImage'

// 写真を紺一色に染め、文字を載せても読めるようにする背景
export default function HeroPhoto({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`absolute inset-0 overflow-hidden bg-club-deep ${className}`}>
      <img
        src={HERO_IMAGE}
        alt=""
        className="h-full w-full object-cover grayscale contrast-125"
        loading="eager"
      />
      <div className="absolute inset-0 bg-club-navy mix-blend-multiply" />
      <div className="absolute inset-0 bg-club-deep/20" />
    </div>
  )
}
