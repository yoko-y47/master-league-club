export default function PublicPageHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-8 border-b-2 border-club-navy pb-4">
      <h1 className="font-display text-4xl font-black leading-none text-club-navy md:text-6xl">{title}</h1>
      {description && <p className="mt-3 max-w-xl text-sm leading-relaxed text-club-muted">{description}</p>}
    </div>
  )
}
