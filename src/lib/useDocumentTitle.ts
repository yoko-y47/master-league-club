import { useEffect } from 'react'

// ページごとにタブのタイトルを変える。ページを離れたら元に戻す
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = title
    return () => {
      document.title = previous
    }
  }, [title])
}
