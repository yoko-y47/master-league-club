export default function PageHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6 border-b border-club-line pb-4">
      <h1 className="font-display text-3xl font-extrabold leading-none text-club-navy md:text-4xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-club-muted">{description}</p>}
    </div>
  )
}
