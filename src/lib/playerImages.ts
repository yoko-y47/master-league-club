import { supabase } from './supabaseClient'

// 一般公開用の選手画像（バケット player-photos）。人物マスター（非公開バケット）は別の段階で扱う。
export type PublicImageKind = 'portrait_full' | 'portrait_upper' | 'match' | 'other'

export const PUBLIC_IMAGE_KINDS: PublicImageKind[] = ['portrait_upper', 'portrait_full', 'match', 'other']

export type PlayerImage = {
  id: string
  player_id: string
  kind: string
  storage_bucket: string
  storage_path: string
  is_public: boolean
  is_cover: boolean
  sort_order: number
  caption: string | null
  created_at: string
}

export function playerImageUrl(path: string): string {
  return supabase.storage.from('player-photos').getPublicUrl(path).data.publicUrl
}

// 長辺を maxEdge に収めて JPEG にする。アップロード前に重い元画像を小さくするため
export async function resizeToJpeg(file: File, maxEdge = 1600, quality = 0.85): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('image load failed'))
      el.src = url
    })
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), 'image/jpeg', quality),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

// 選手を消す前に、その選手の画像ファイルをストレージから消す（行は選手の削除で連鎖して消える）。
// 失敗したらエラーを投げる。呼び出し側は、その場合は選手を消さないこと
export async function deletePlayerImageFiles(playerId: string): Promise<void> {
  const { data, error } = await supabase
    .from('player_images')
    .select('storage_bucket, storage_path')
    .eq('player_id', playerId)
  if (error) throw error
  const byBucket = new Map<string, string[]>()
  for (const row of data ?? []) {
    const list = byBucket.get(row.storage_bucket)
    if (list) list.push(row.storage_path)
    else byBucket.set(row.storage_bucket, [row.storage_path])
  }
  for (const [bucket, paths] of byBucket) {
    const { error: removeError } = await supabase.storage.from(bucket).remove(paths)
    if (removeError) throw removeError
  }
}

// ---- 人物マスター（非公開バケット player-references）----
// 顔の正面・顔の斜め・全身。AI生成などの元にする基準画像で、公開も表紙もできない（DBの制約でも守っている）。
export type MasterImageKind = 'face_front' | 'face_angle' | 'full_body'

export const MASTER_IMAGE_KINDS: MasterImageKind[] = ['face_front', 'face_angle', 'full_body']

export const MASTER_MAX_BYTES = 10 * 1024 * 1024 // バケットの上限（10MB）と同じ
export const MASTER_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

// 表示用の署名付きURLの有効時間（秒）。公開URLは存在しない
export const MASTER_SIGNED_URL_SECONDS = 60 * 60
