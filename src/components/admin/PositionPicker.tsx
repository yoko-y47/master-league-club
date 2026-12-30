import { useLanguage } from '@/lib/i18n/LanguageContext'
import { MATCH_POSITIONS } from '@/lib/matches'

type Props = {
  main: string
  /** サブポジションは "RSB,DMF" のようにカンマ区切りで持つ */
  sub: string
  onMainChange: (value: string) => void
  onSubChange: (value: string) => void
}

const LINES: readonly (readonly string[])[] = [
  ['GK'],
  ['CB', 'LSB', 'RSB'],
  ['DMF', 'CMF', 'LMF', 'RMF', 'OMF'],
  ['LWG', 'RWG', 'ST', 'CF'],
]

function splitPositions(value: string): string[] {
  return value
    .split(/[,、/]/)
    .map((position) => position.trim())
    .filter(Boolean)
}

export default function PositionPicker({ main, sub, onMainChange, onSubChange }: Props) {
  const { t } = useLanguage()
  const subs = splitPositions(sub)
  // 一覧にない値（以前に手入力したもの）も、消えないように選択肢に残す
  const extras = [...new Set([main, ...subs])].filter(
    (position) => position && !(MATCH_POSITIONS as readonly string[]).includes(position),
  )
  const lines = extras.length > 0 ? [...LINES, extras] : LINES

  function selectMain(position: string) {
    onMainChange(position === main ? '' : position)
    if (subs.includes(position)) onSubChange(subs.filter((s) => s !== position).join(','))
  }

  function toggleSub(position: string) {
    const next = subs.includes(position) ? subs.filter((s) => s !== position) : [...subs, position]
    onSubChange(next.join(','))
  }

  function chips(label: string, isSelected: (p: string) => boolean, onClick: (p: string) => void, disabled?: string) {
    return (
      <div role="group" aria-label={label} className="flex flex-wrap gap-x-4 gap-y-1.5">
        {lines.map((line) => (
          <div key={line.join()} className="flex flex-wrap gap-1.5">
            {line.map((position) => (
              <button
                key={position}
                type="button"
                aria-pressed={isSelected(position)}
                disabled={position === disabled}
                onClick={() => onClick(position)}
                className={`min-w-11 rounded-md border px-2 py-1.5 text-xs font-semibold disabled:opacity-30 ${
                  isSelected(position)
                    ? 'border-club-navy bg-club-navy text-white'
                    : 'border-club-line text-club-ink hover:border-club-navy'
                }`}
              >
                {position}
              </button>
            ))}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-xs font-medium text-club-muted">{t('players.form.positionMain')}</p>
        {chips(t('players.form.positionMain'), (p) => p === main, selectMain)}
      </div>
      <div>
        <p className="mb-1 text-xs font-medium text-club-muted">
          {t('players.form.positionSub')}
          {t('players.position.multiple')}
        </p>
        {chips(t('players.form.positionSub'), (p) => subs.includes(p), toggleSub, main)}
      </div>
    </div>
  )
}
