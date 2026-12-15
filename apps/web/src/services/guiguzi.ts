// 鬼谷子两头钳纯前端计算，逻辑与后端 apps/api/ziwei_api/core/guiguzi.py 保持一致。
import calendarData from '../data/calendar.json'
import datasetData from '../data/liangtouqian.json'

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const STEM_ELEMENT = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']
const BRANCH_ELEMENT = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水']
const ELEMENTS = ['木', '火', '土', '金', '水']

type CalendarData = {
  lunar: Record<string, { leap: number; new_year: string; months: [number, number, number][] }>
  jie: Record<string, [number, number, number, number, number][]>
}
const CAL = calendarData as unknown as CalendarData

export type GuiguziEntry = {
  index: number
  key: string
  hexagram: string | null
  ge_name: string | null
  poem: string | null
  judgement: string | null
  shuyun: string | null
  hours: { pillar: string; title: string; note: string }[]
  sections: Record<string, string> | null
}
const DATASET = new Map<string, GuiguziEntry>(
  (datasetData as unknown as GuiguziEntry[]).map((e) => [e.key, e]),
)

const DAY_MS = 86400000
function utcDate(y: number, m: number, d: number): number {
  return Date.UTC(y, m - 1, d)
}
function parseISODate(s: string): [number, number, number] {
  const [y, m, d] = s.split('-').map(Number)
  return [y, m, d]
}
function formatISO(ms: number): string {
  const t = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`
}

export function lunarToSolar(year: number, month: number, day: number, isLeap = false): string {
  const info = CAL.lunar[String(year)]
  if (!info) throw new Error(`农历年份超出支持范围（1900-2100）：${year}`)
  let offset = 0
  for (const [m, leap, days] of info.months) {
    if (m === month && Boolean(leap) === isLeap) {
      if (day < 1 || day > days) throw new Error(`农历${year}年${isLeap ? '闰' : ''}${month}月只有${days}天`)
      const [ny, nm, nd] = parseISODate(info.new_year)
      return formatISO(utcDate(ny, nm, nd) + (offset + day - 1) * DAY_MS)
    }
    offset += days
  }
  throw new Error(`农历${year}年没有${isLeap ? '闰' : ''}${month}月`)
}

export function solarToLunar(solarISO: string): { year: number; month: number; day: number; is_leap: boolean } {
  const [y, m, d] = parseISODate(solarISO)
  let year = y
  const [ny, nm, nd] = parseISODate(CAL.lunar[String(year)].new_year)
  if (utcDate(y, m, d) < utcDate(ny, nm, nd)) year -= 1
  const info = CAL.lunar[String(year)]
  const [sy, sm, sd] = parseISODate(info.new_year)
  let offset = Math.round((utcDate(y, m, d) - utcDate(sy, sm, sd)) / DAY_MS)
  for (const [mm, leap, days] of info.months) {
    if (offset < days) return { year, month: mm, day: offset + 1, is_leap: Boolean(leap) }
    offset -= days
  }
  throw new Error('日期超出农历表范围')
}

type JieItem = { time: number; branch: number }
function jieOfYear(year: number): JieItem[] {
  return (CAL.jie[String(year)] || []).map(([m, d, hh, mm, branch]) => ({
    time: Date.UTC(year, m - 1, d, hh, mm),
    branch,
  }))
}
function jieAround(time: number, year: number): JieItem[] {
  return [...jieOfYear(year - 1), ...jieOfYear(year), ...jieOfYear(year + 1)].sort((a, b) => a.time - b.time)
}

export type Pillar = { text: string; stem: string; branch: string; stemIndex: number; branchIndex: number; ten_god: string }
function pillarFromIndex(index: number): { stem: string; branch: string; stemIndex: number; branchIndex: number } {
  const si = ((index % 10) + 10) % 10
  const bi = ((index % 12) + 12) % 12
  return { stem: STEMS[si], branch: BRANCHES[bi], stemIndex: si, branchIndex: bi }
}

export function tenGod(dayStem: string, otherStem: string): string {
  const d = STEMS.indexOf(dayStem)
  const o = STEMS.indexOf(otherStem)
  const de = STEM_ELEMENT[d]
  const oe = STEM_ELEMENT[o]
  const same = d % 2 === o % 2
  if (de === oe) return same ? '比肩' : '劫财'
  if (ELEMENTS[(ELEMENTS.indexOf(de) + 1) % 5] === oe) return same ? '食神' : '伤官'
  if (ELEMENTS[(ELEMENTS.indexOf(de) + 2) % 5] === oe) return same ? '偏财' : '正财'
  if (ELEMENTS[(ELEMENTS.indexOf(oe) + 2) % 5] === de) return same ? '七杀' : '正官'
  return same ? '偏印' : '正印'
}

export type GuiguziInput = {
  gender: 'male' | 'female'
  calendar: 'solar' | 'lunar'
  birth_date: string
  birth_time: string
  is_leap_month?: boolean
}

export function calculateGuiguzi(input: GuiguziInput, today = new Date()) {
  const [iy, im, id] = parseISODate(input.birth_date)
  const [hh, mm] = input.birth_time.split(':').map(Number)
  let solarISO: string
  let lunar: { year: number; month: number; day: number; is_leap: boolean }
  if (input.calendar === 'lunar') {
    solarISO = lunarToSolar(iy, im, id, Boolean(input.is_leap_month))
    lunar = { year: iy, month: im, day: id, is_leap: Boolean(input.is_leap_month) }
  } else {
    solarISO = input.birth_date
    lunar = solarToLunar(solarISO)
  }
  const [sy, sm, sd] = parseISODate(solarISO)
  const time = Date.UTC(sy, sm - 1, sd, hh, mm)

  const lichun = jieOfYear(sy).find((j) => j.branch === 2)!
  const ganzhiYear = time >= lichun.time ? sy : sy - 1
  const year = pillarFromIndex(ganzhiYear - 4)

  const prevJie = jieAround(time, sy).filter((j) => j.time <= time).pop()!
  const monthBranch = prevJie.branch
  const monthStem = (year.stemIndex * 2 + 2 + ((monthBranch - 2 + 12) % 12)) % 10
  const month = { stem: STEMS[monthStem], branch: BRANCHES[monthBranch], stemIndex: monthStem, branchIndex: monthBranch }

  const anchor = utcDate(1994, 5, 25)
  const dayIndex = ((47 + Math.round((utcDate(sy, sm, sd) - anchor) / DAY_MS)) % 60 + 60) % 60
  const day = pillarFromIndex(dayIndex)

  const hourBranch = Math.floor((hh + 1) / 2) % 12
  const hourStem = (day.stemIndex * 2 + hourBranch) % 10
  const hour = { stem: STEMS[hourStem], branch: BRANCHES[hourBranch], stemIndex: hourStem, branchIndex: hourBranch }

  const raw = { year, month, day, hour }
  const pillars = Object.fromEntries(
    Object.entries(raw).map(([name, p]) => [
      name,
      { ...p, text: p.stem + p.branch, ten_god: name === 'day' ? '日主' : tenGod(day.stem, p.stem) } as Pillar,
    ]),
  ) as Record<'year' | 'month' | 'day' | 'hour', Pillar>

  const key = year.stem + hour.stem
  const index = year.stemIndex * 10 + hour.stemIndex + 1
  const entry = DATASET.get(key) || null
  const hourEntry = entry ? entry.hours.find((h) => h.pillar === hour.stem + hour.branch) || null : null

  // 大运
  const forward = (year.stemIndex % 2 === 0 && input.gender === 'male') || (year.stemIndex % 2 === 1 && input.gender === 'female')
  const jie = jieAround(time, sy)
  const target = forward ? jie.find((j) => j.time > time)!.time : jie.filter((j) => j.time <= time).pop()!.time
  const startAge = Math.abs(target - time) / DAY_MS / 3
  let monthIndex = 0
  for (let i = 0; i < 60; i++) {
    const p = pillarFromIndex(i)
    if (p.stem === month.stem && p.branch === month.branch) monthIndex = i
  }
  const currentAge = (today.getTime() - utcDate(sy, sm, sd)) / DAY_MS / 365.25
  const cycles = Array.from({ length: 8 }, (_, k) => {
    const i = k + 1
    const p = pillarFromIndex(forward ? monthIndex + i : monthIndex - i)
    const ageStart = startAge + k * 10
    const ageEnd = ageStart + 10
    return {
      pillar: p.stem + p.branch,
      ten_god: tenGod(day.stem, p.stem),
      age_start: Math.round(ageStart * 10) / 10,
      age_end: Math.round(ageEnd * 10) / 10,
      year_start: sy + Math.floor(ageStart),
      year_end: sy + Math.floor(ageEnd),
      current: ageStart <= currentAge && currentAge < ageEnd,
    }
  })

  // 五行简版
  const counts: Record<string, number> = Object.fromEntries(ELEMENTS.map((e) => [e, 0]))
  for (const p of Object.values(raw)) {
    counts[STEM_ELEMENT[p.stemIndex]] += 1
    counts[BRANCH_ELEMENT[p.branchIndex]] += 1
  }
  const dayElement = STEM_ELEMENT[day.stemIndex]
  const ei = ELEMENTS.indexOf(dayElement)
  const support = counts[dayElement] + counts[ELEMENTS[(ei + 4) % 5]]
  const weak = support <= 3

  return {
    gender: input.gender,
    calendar: input.calendar,
    solar_date: solarISO,
    lunar_date: lunar,
    birth_time: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    pillars,
    liangtouqian: {
      index,
      key,
      hexagram: entry?.hexagram ?? null,
      ge_name: entry?.ge_name ?? null,
      poem: entry?.poem ?? null,
      judgement: entry?.judgement ?? null,
      shuyun: entry?.shuyun ?? null,
      hour: hourEntry,
      sections: entry?.sections ?? null,
      data_missing: entry === null,
    },
    dayun: {
      forward,
      start_age: Math.round(startAge * 10) / 10,
      start_year: sy + Math.floor(startAge),
      cycles,
    },
    elements: {
      counts,
      day_master: day.stem,
      day_element: dayElement,
      strength: weak ? '偏弱' : '偏旺',
      favorable: weak ? [ELEMENTS[(ei + 4) % 5], dayElement] : [ELEMENTS[(ei + 1) % 5], ELEMENTS[(ei + 2) % 5]],
      unfavorable: weak ? [ELEMENTS[(ei + 2) % 5], ELEMENTS[(ei + 1) % 5]] : [ELEMENTS[(ei + 4) % 5], dayElement],
    },
  }
}

export type GuiguziResult = ReturnType<typeof calculateGuiguzi>
