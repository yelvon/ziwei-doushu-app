// 袁天罡称骨算命纯前端计算，逻辑与后端 apps/api/ziwei_api/core/chenggu.py 保持一致。
// 口径：年干支以农历正月初一换年；闰月上半月按本月、下半月按下一月；23:00 后按次日子时。
// 通行单本不分男女。数据来源与版本取舍见 data/chenggu/SOURCES.md。
import chengguData from '../data/chenggu.json'
import { BRANCHES, STEMS, lunarToSolar, solarToLunar } from './guiguzi'

const DATA = chengguData as unknown as {
  year_weights: number[]
  month_weights: number[]
  day_weights: number[]
  hour_weights: number[]
  songs: Record<string, { qian: number; level: string; lines: string[] }>
}

const MONTH_NAMES = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月']
const DAY_NAMES = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
const CN = '一二三四五六七八九'

export function formatWeight(qian: number): string {
  const liang = Math.floor(qian / 10)
  const rest = qian % 10
  if (liang && rest) return `${CN[liang - 1]}两${CN[rest - 1]}钱`
  if (liang) return `${CN[liang - 1]}两`
  return `${CN[rest - 1]}钱`
}

function percentile(total: number): number {
  let below = 0
  let count = 0
  for (const y of DATA.year_weights)
    for (const m of DATA.month_weights)
      for (const d of DATA.day_weights) {
        const base = y + m + d
        for (const h of DATA.hour_weights) {
          count += 1
          if (base + h <= total) below += 1
        }
      }
  return Math.round((below / count) * 1000) / 10
}

export type ChengguInput = {
  calendar: 'solar' | 'lunar'
  birth_date: string
  birth_time: string
  is_leap_month?: boolean
}

export function calculateChenggu(input: ChengguInput) {
  const [hh, mm] = input.birth_time.split(':').map(Number)
  if (!(hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59)) throw new Error('出生时间不合法')
  let solarISO: string
  if (input.calendar === 'lunar') {
    const [y, m, d] = input.birth_date.split('-').map(Number)
    solarISO = lunarToSolar(y, m, d, Boolean(input.is_leap_month))
  } else {
    solarISO = input.birth_date
  }
  const lateZi = hh >= 23
  if (lateZi) {
    const [y, m, d] = solarISO.split('-').map(Number)
    const t = new Date(Date.UTC(y, m - 1, d) + 86400000)
    const p = (n: number) => String(n).padStart(2, '0')
    solarISO = `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`
  }
  const lunar = solarToLunar(solarISO)
  const hourBranch = Math.floor((hh + 1) / 2) % 12
  const yearIndex = (((lunar.year - 4) % 60) + 60) % 60
  const ganzhi = STEMS[yearIndex % 10] + BRANCHES[yearIndex % 12]

  let monthUsed = lunar.month
  let leapNote: string | null = null
  if (lunar.is_leap) {
    if (lunar.day > 15) {
      monthUsed = (lunar.month % 12) + 1
      leapNote = `闰${lunar.month}月下半月，按${MONTH_NAMES[monthUsed - 1]}计`
    } else {
      leapNote = `闰${lunar.month}月上半月，按${MONTH_NAMES[monthUsed - 1]}计`
    }
  }

  const parts = [
    { key: 'year', label: '年', basis: `${ganzhi}年`, qian: DATA.year_weights[yearIndex] },
    { key: 'month', label: '月', basis: MONTH_NAMES[monthUsed - 1], qian: DATA.month_weights[monthUsed - 1] },
    { key: 'day', label: '日', basis: DAY_NAMES[lunar.day - 1], qian: DATA.day_weights[lunar.day - 1] },
    { key: 'hour', label: '时', basis: `${BRANCHES[hourBranch]}时`, qian: DATA.hour_weights[hourBranch] },
  ].map((p) => ({ ...p, weight: formatWeight(p.qian) }))
  const total = parts.reduce((s, p) => s + p.qian, 0)
  const song = DATA.songs[String(total)]

  return {
    calendar: input.calendar,
    solar_date: solarISO,
    lunar_date: lunar,
    birth_time: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    late_zi: lateZi,
    leap_note: leapNote,
    year_ganzhi: ganzhi,
    parts,
    total_qian: total,
    total_weight: formatWeight(total),
    level: song.level,
    rank: total - 20,
    percentile: percentile(total),
    song: { lines: song.lines },
  }
}

export type ChengguResult = ReturnType<typeof calculateChenggu>
