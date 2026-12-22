import { useLanguage } from './i18n/LanguageContext'
import type { SquadStatus } from './players'

// 選手名鑑でのグループ。DB の公開ビュー（pub_players の directory_group）と同じ判定を、管理画面の確認用に写したもの。
// 判定を変えるときは、supabase/migrations/20261223010000_player_directory_public_views.sql も同時に直すこと。
export type DirectoryGroup = 'current' | 'on_loan' | 'alumni'

// 現役として名鑑に載る現在シーズンの status
export const DIRECTORY_CURRENT_STATUSES: SquadStatus[] = ['active', 'injured', 'loaned_in', 'b_registered']

// ユース扱い。これだけの所属しかない選手は名鑑に出ない
const YOUTH_STATUSES: SquadStatus[] = ['youth', 'youth_promoted']

export function isFirstTeamStatus(status: SquadStatus): boolean {
  return !YOUTH_STATUSES.includes(status)
}

/**
 * currentStatus: 現在シーズンの所属行の status（行がなければ null）
 * hasFirstTeamHistory: ユース以外の所属行がどこかのシーズンにあるか
 * 戻り値が null の選手は、名鑑には出ない（現在ユース、ユース所属のみ、所属行なし）
 */
export function directoryGroup(
  currentStatus: SquadStatus | null,
  hasFirstTeamHistory: boolean,
): DirectoryGroup | null {
  if (currentStatus && DIRECTORY_CURRENT_STATUSES.includes(currentStatus)) return 'current'
  if (currentStatus === 'loaned_out') return 'on_loan'
  if ((currentStatus === null || currentStatus === 'retired') && hasFirstTeamHistory) return 'alumni'
  return null
}

export function useDirectoryGroupLabels(): Record<DirectoryGroup | 'excluded', string> {
  const { t } = useLanguage()
  return {
    current: t('directory.group.current'),
    on_loan: t('directory.group.onLoan'),
    alumni: t('directory.group.alumni'),
    excluded: t('directory.group.excluded'),
  }
}
