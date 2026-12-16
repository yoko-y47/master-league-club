export type News = {
  id: string
  club_id: string
  title: string
  slug: string
  category: string | null
  cover_image_url: string | null
  body: string | null
  published_at: string | null
  created_at: string
}

// タイトルの英数字だけを残すので、日本語タイトルは「vs」や「2-1」のように
// 同じ文字列になりやすい。(club_id, slug) は一意なので、短いランダム文字列を末尾に付けて重複を避ける。
export function slugify(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  const suffix = Math.random().toString(36).slice(2, 7)
  return base ? `${base}-${suffix}` : `article-${Date.now()}`
}
