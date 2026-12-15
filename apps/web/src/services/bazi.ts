// 子平八字纯前端排盘，逻辑与后端 apps/api/ziwei_api/core/bazi.py 保持一致。
// 口径：年柱立春为界、月柱节气为界、晚子时不换日（与鬼谷子引擎一致）。
import calendarData from '../data/calendar.json'
import { BRANCHES, STEMS, lunarToSolar, solarToLunar, tenGod } from './guiguzi'

const STEM_ELEMENT = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']
const ELEMENTS = ['木', '火', '土', '金', '水']
const HIDDEN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]]
const HIDDEN_WEIGHT = [1.0, 0.5, 0.3]
const HIDDEN_ROLE = ['本气', '中气', '余气']
const NAYIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土',
  '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金',
  '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金',
  '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水',
]
const LU_BRANCH = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]
const YANGREN_BRANCH = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11]
const TIANYI = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]]
const WENCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3]
const SANHE: Record<number, number> = { 8: 0, 0: 0, 4: 0, 2: 1, 6: 1, 10: 1, 5: 2, 9: 2, 1: 2, 11: 3, 3: 3, 7: 3 }
const TAOHUA = [9, 3, 6, 0]
const YIMA = [2, 8, 11, 5]
const HUAGAI = [4, 10, 1, 7]
const PILLAR_NAMES = ['year', 'month', 'day', 'hour'] as const
const PILLAR_LABELS: Record<string, string> = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' }

const DAY_MASTER_TEXT: Record<string, string> = {
  甲: '甲木如参天大树，正直向上、目标感强，做事讲原则与担当，天生带一点领袖气质；缺点是认死理、不够圆融，硬碰硬容易折损。',
  乙: '乙木如花草藤蔓，柔韧细腻、善于借势与适应环境，人缘与审美往往不错；缺点是容易依赖与摇摆，关键时刻需要自己拿主意。',
  丙: '丙火如太阳，热情坦荡、感染力强，做事风风火火、藏不住心事；缺点是耐心不足、情绪来得快，细水长流的功夫要刻意练。',
  丁: '丁火如灯烛，温和专注、洞察细腻，适合深耕一门手艺或学问；缺点是心思重、容易内耗，想法多而表达少。',
  戊: '戊土如高山厚土，稳重可靠、包容能扛，是别人愿意托付事情的类型；缺点是行动偏慢、固执守成，变化面前容易迟疑。',
  己: '己土如田园之土，温厚务实、善于经营与滋养，做事一步一个脚印；缺点是容易操心过度、边界感弱，把别人的事也扛在身上。',
  庚: '庚金如刀剑矿石，刚毅果断、重义气、执行力强，认准目标一路推进；缺点是性子直、锋芒太露，言语容易伤人而不自知。',
  辛: '辛金如珠玉首饰，精致敏锐、重体面与品质，审美与细节感出众；缺点是自尊心强、容易计较得失，受不得委屈。',
  壬: '壬水如江河大海，聪明流动、见识广、适应力强，点子多、路子活；缺点是定力不足、兴趣易转移，需要把才华收束到一处。',
  癸: '癸水如雨露泉水，细腻敏感、直觉强、善于体察人心，适合幕后策划与专业深耕；缺点是情绪起伏、容易多思多虑、行动偏保守。',
}
const TEN_GOD_GROUP: Record<string, string> = {
  比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤', 偏财: '财星',
  正财: '财星', 七杀: '官杀', 正官: '官杀', 偏印: '印星', 正印: '印星',
}
const ELEMENT_ORGAN: Record<string, string> = {
  木: '肝胆、筋骨与眼睛', 火: '心脏、血液循环与睡眠', 土: '脾胃与消化系统',
  金: '肺、呼吸道与皮肤', 水: '肾、泌尿系统与腰膝',
}

type CalendarData = { jie: Record<string, [number, number, number, number, number][]> }
const CAL = calendarData as unknown as CalendarData
const DAY_MS = 86400000

function jieTimes(year: number): { time: number; branch: number }[] {
  return (CAL.jie[String(year)] || []).map(([m, d, hh, mm, branch]) => ({
    time: Date.UTC(year, m - 1, d, hh, mm), branch,
  }))
}
function pillarIndex(si: number, bi: number): number {
  for (let i = 0; i < 60; i++) if (i % 10 === si && i % 12 === bi) return i
  throw new Error('干支组合不存在')
}
function relation(dayElement: string, other: string): string {
  const d = ELEMENTS.indexOf(dayElement)
  const o = ELEMENTS.indexOf(other)
  if (d === o) return '同我'
  if ((d + 4) % 5 === o) return '生我'
  if ((d + 1) % 5 === o) return '我生'
  if ((d + 2) % 5 === o) return '我克'
  return '克我'
}

type Pillars = Record<(typeof PILLAR_NAMES)[number], [number, number]>

function strengthOf(pillars: Pillars) {
  const dayElement = STEM_ELEMENT[pillars.day[0]]
  const monthMain = HIDDEN[pillars.month[1]][0]
  const rel = relation(dayElement, STEM_ELEMENT[monthMain])
  const deLing = ({ 同我: 40, 生我: 32, 我生: 18, 我克: 12, 克我: 5 } as Record<string, number>)[rel]
  let root = 0
  const rootPillars: string[] = []
  for (const name of PILLAR_NAMES) {
    const branch = pillars[name][1]
    let best = 0
    HIDDEN[branch].forEach((hs, pos) => {
      const r = relation(dayElement, STEM_ELEMENT[hs])
      const base = HIDDEN[branch].length > 1 ? [10, 6, 3][pos] : 10
      best = Math.max(best, r === '同我' ? base : r === '生我' ? base / 2 : 0)
    })
    root += best
    if (best > 0) rootPillars.push(`${PILLAR_LABELS[name]}${BRANCHES[branch]}`)
  }
  const deDi = Math.min(35, root)
  let shi = 0
  for (const name of ['year', 'month', 'hour'] as const) {
    const r = relation(dayElement, STEM_ELEMENT[pillars[name][0]])
    shi += r === '同我' ? 8 : r === '生我' ? 6 : 0
  }
  const deShi = Math.min(25, shi)
  const score = Math.round(deLing + deDi + deShi)
  return {
    score, level: score >= 55 ? '身强' : score <= 40 ? '身弱' : '中和',
    de_ling: deLing, de_di: Math.round(deDi), de_shi: Math.round(deShi),
    month_relation: rel, root_pillars: rootPillars,
    note: '得令40分（月令本气）+得地35分（地支根气）+得势25分（天干帮扶）的透明评分简化模型，未计合冲刑害与格局成败，仅供参考。',
  }
}

function favorableOf(pillars: Pillars, strength: ReturnType<typeof strengthOf>) {
  const dayElement = STEM_ELEMENT[pillars.day[0]]
  const ei = ELEMENTS.indexOf(dayElement)
  const yin = ELEMENTS[(ei + 4) % 5]
  const bijie = dayElement
  const shishang = ELEMENTS[(ei + 1) % 5]
  const cai = ELEMENTS[(ei + 2) % 5]
  const guansha = ELEMENTS[(ei + 3) % 5]
  const monthBranch = pillars.month[1]
  let tiaohou: string | null = null
  if ([11, 0, 1].includes(monthBranch)) tiaohou = '火'
  else if ([5, 6].includes(monthBranch)) tiaohou = '水'
  else if ([7, 10].includes(monthBranch)) tiaohou = '水'
  else if ([1, 4].includes(monthBranch)) tiaohou = '火'
  let fav: string[]
  let unfav: string[]
  let reason: string
  if (strength.level === '身强') {
    fav = [shishang, guansha, cai]; unfav = [yin, bijie]
    reason = '日主偏强，喜泄（食伤）、克（官杀）、耗（财星）来疏通平衡，忌再生扶。'
  } else if (strength.level === '身弱') {
    fav = [yin, bijie]; unfav = [guansha, cai, shishang]
    reason = '日主偏弱，喜生（印星）、扶（比劫）来帮身，忌再被克、耗、泄。'
  } else {
    fav = tiaohou ? [tiaohou] : [shishang]; unfav = [guansha]
    reason = '日主中和，以调候与流通为先，不宜大起大落的生克。'
  }
  if (tiaohou && !fav.includes(tiaohou)) {
    fav = [...fav, tiaohou]
    reason += `生于${BRANCHES[monthBranch]}月，另需${tiaohou}来调候寒暖燥湿。`
  } else if (tiaohou) {
    reason += `且生于${BRANCHES[monthBranch]}月，${tiaohou}兼作调候。`
  }
  return {
    favorable: fav, unfavorable: unfav, tiaohou, reason,
    note: '喜忌按强弱扶抑加调候的通行取法，流派之间（格局派、调候派等）结论可能不同，仅供参考。',
  }
}

function patternOf(pillars: Pillars) {
  const dayStem = pillars.day[0]
  const monthBranch = pillars.month[1]
  if (monthBranch === LU_BRANCH[dayStem]) {
    return {
      name: '建禄格', basis: `月令${BRANCHES[monthBranch]}为日主${STEMS[dayStem]}之禄位`,
      text: '建禄格主自立自强、靠自身能力立业，不喜依赖他人；宜取财官食伤为用，把旺气疏导到事业与收入上，忌比劫争财、合伙分利不清。',
    }
  }
  if (monthBranch === YANGREN_BRANCH[dayStem]) {
    return {
      name: '羊刃格', basis: `月令${BRANCHES[monthBranch]}为日主${STEMS[dayStem]}之羊刃`,
      text: '羊刃格气势刚烈、行动力与竞争力强，适合竞争性、开拓性领域；宜以官杀制刃、食伤泄秀，忌冲动行事与硬碰硬，凡事留三分余地。',
    }
  }
  const visible = new Set([pillars.year[0], pillars.month[0], pillars.hour[0]])
  let chosen: number | null = null
  for (const hs of HIDDEN[monthBranch]) {
    if (visible.has(hs)) { chosen = hs; break }
  }
  const through = chosen !== null
  if (chosen === null) chosen = HIDDEN[monthBranch][0]
  const god = tenGod(STEMS[dayStem], STEMS[chosen])
  const name = god === '劫财' ? '月劫格' : god === '比肩' ? '建禄格' : `${god}格`
  const texts: Record<string, string> = {
    正官: '正官格重规矩、名誉与秩序，适合体制、管理和专业资质路线；官星清纯不杂则仕途与口碑俱佳，忌伤官见官与官杀混杂。',
    七杀: '七杀格有魄力与危机意识，适合竞争、开拓、军警医法等高压领域；关键在有制化（食神制杀或印星化杀），无制则压力反噬。',
    正财: '正财格务实守成、重视稳定收入与家庭责任，适合经营、财务与实体行业；忌比劫夺财，合伙与借贷须立规矩。',
    偏财: '偏财格人缘活络、善于把握机会与资源整合，适合商业、销售与投资型收入；忌贪多冒进，财来财去更要落袋为安。',
    食神: '食神格温和有福、才华与口福兼备，适合创作、餐饮、教育与技术输出；食神生财则才华能变现，忌枭神夺食、多思少行。',
    伤官: '伤官格聪明锋芒、表现欲与创新力强，适合靠才华与名气吃饭；宜伤官生财或配印收锋，忌恃才傲物、与规则硬撞。',
    正印: '正印格重学识、名誉与贵人缘，适合学术、教育、文化与体制内发展；印旺则安稳但易依赖与保守，宜以财星或食伤激活行动力。',
    偏印: '偏印格思维独特、悟性高，适合偏门专业、研究、技术与玄学艺术；忌孤僻多疑、想多做少，落地能力是成败关键。',
    劫财: '月劫格比劫当令，自我意识与竞争心强，适合独立创业或专业立身；忌合伙分财与冲动投资，宜取官杀约束、食伤生财。',
    比肩: '建禄格主自立自强，宜取财官食伤为用。',
  }
  return {
    name,
    basis: `月令${BRANCHES[monthBranch]}藏${STEMS[chosen]}为${god}${through ? '，透出天干' : '，未透干取本气'}`,
    text: texts[god] || '',
  }
}

function shenshaOf(pillars: Pillars) {
  const dayStem = pillars.day[0]
  const hits = (targets: number[]) =>
    PILLAR_NAMES.filter((n) => targets.includes(pillars[n][1])).map((n) => PILLAR_LABELS[n])
  const sanhe = (table: number[]) => [table[SANHE[pillars.year[1]]], table[SANHE[pillars.day[1]]]]
  const items: [string, string[], string][] = [
    ['天乙贵人', hits(TIANYI[dayStem]), '逢凶化吉、易得贵人提携，遇事有人帮衬。'],
    ['文昌', hits([WENCHANG[dayStem]]), '主聪明好学、文书考试与表达才华。'],
    ['桃花', hits(sanhe(TAOHUA)), '主异性缘与人缘魅力，也主情感丰富，宜善用分寸。'],
    ['驿马', hits(sanhe(YIMA)), '主走动迁移、外出发展，动中求财求机会。'],
    ['华盖', hits(sanhe(HUAGAI)), '主才华孤高、喜钻研与精神世界，适合专业与艺术。'],
    ['禄神', hits([LU_BRANCH[dayStem]]), '主衣禄与正财根基，靠自身能力得食禄。'],
    ['羊刃', hits([YANGREN_BRANCH[dayStem]]), '主刚烈果决与竞争力，宜以规则与目标约束锋芒。'],
  ]
  return items.filter(([, p]) => p.length).map(([name, pillarsHit, text]) => ({ name, pillars: pillarsHit, text }))
}

export type BaziInput = {
  gender: 'male' | 'female'
  calendar: 'solar' | 'lunar'
  birth_date: string
  birth_time: string
  is_leap_month?: boolean
}

export function calculateBazi(input: BaziInput, today = new Date()) {
  const [iy, im, id] = input.birth_date.split('-').map(Number)
  const [hh, mm] = input.birth_time.split(':').map(Number)
  if (!(hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59)) throw new Error('出生时间超出范围')
  let solarISO: string
  let lunar: { year: number; month: number; day: number; is_leap: boolean }
  if (input.calendar === 'lunar') {
    solarISO = lunarToSolar(iy, im, id, Boolean(input.is_leap_month))
    lunar = { year: iy, month: im, day: id, is_leap: Boolean(input.is_leap_month) }
  } else {
    solarISO = input.birth_date
    lunar = solarToLunar(solarISO)
  }
  const [sy, sm, sd] = solarISO.split('-').map(Number)
  const time = Date.UTC(sy, sm - 1, sd, hh, mm)

  const lichun = jieTimes(sy).find((j) => j.branch === 2)!
  const ganzhiYear = time >= lichun.time ? sy : sy - 1
  const year: [number, number] = [((ganzhiYear - 4) % 10 + 10) % 10, ((ganzhiYear - 4) % 12 + 12) % 12]
  const jieAround = [...jieTimes(sy - 1), ...jieTimes(sy), ...jieTimes(sy + 1)].sort((a, b) => a.time - b.time)
  const prevJie = jieAround.filter((j) => j.time <= time).pop()!
  const monthBranch = prevJie.branch
  const month: [number, number] = [(year[0] * 2 + 2 + ((monthBranch - 2 + 12) % 12)) % 10, monthBranch]
  const dayIndex = ((54 + Math.round((Date.UTC(sy, sm - 1, sd) - Date.UTC(2000, 0, 1)) / DAY_MS)) % 60 + 60) % 60
  const day: [number, number] = [dayIndex % 10, dayIndex % 12]
  const hourBranch = Math.floor((hh + 1) / 2) % 12
  const hour: [number, number] = [(day[0] * 2 + hourBranch) % 10, hourBranch]
  const pillars: Pillars = { year, month, day, hour }
  const dayStem = day[0]

  const pillarOut = Object.fromEntries(PILLAR_NAMES.map((name) => {
    const [si, bi] = pillars[name]
    const idx = pillarIndex(si, bi)
    const xunStartBranch = ((bi - (idx % 10)) % 12 + 12) % 12
    return [name, {
      text: STEMS[si] + BRANCHES[bi], stem: STEMS[si], branch: BRANCHES[bi],
      stem_element: STEM_ELEMENT[si],
      ten_god: name === 'day' ? '日主' : tenGod(STEMS[dayStem], STEMS[si]),
      hidden: HIDDEN[bi].map((h, pos) => ({
        stem: STEMS[h], element: STEM_ELEMENT[h],
        ten_god: tenGod(STEMS[dayStem], STEMS[h]),
        role: HIDDEN[bi].length > 1 ? HIDDEN_ROLE[pos] : '本气',
      })),
      nayin: NAYIN[Math.floor(idx / 2)],
      kong_wang: [BRANCHES[(xunStartBranch + 10) % 12], BRANCHES[(xunStartBranch + 11) % 12]],
    }]
  })) as Record<string, any>

  const counts: Record<string, number> = Object.fromEntries(ELEMENTS.map((e) => [e, 0]))
  for (const name of PILLAR_NAMES) {
    const [si, bi] = pillars[name]
    counts[STEM_ELEMENT[si]] += 1
    HIDDEN[bi].forEach((h, pos) => {
      counts[STEM_ELEMENT[h]] += HIDDEN[bi].length > 1 ? HIDDEN_WEIGHT[pos] : 1.0
    })
  }
  const totalW = Object.values(counts).reduce((a, b) => a + b, 0)
  const elements = {
    counts: Object.fromEntries(ELEMENTS.map((e) => [e, Math.round(counts[e] * 10) / 10])),
    percent: Object.fromEntries(ELEMENTS.map((e) => [e, Math.round(counts[e] / totalW * 100)])),
    note: '天干各计1，地支藏干本气1、中气0.5、余气0.3（独藏计1）。',
  }

  const strength = strengthOf(pillars)
  const favorable = favorableOf(pillars, strength)
  const pattern = patternOf(pillars)
  const shensha = shenshaOf(pillars)

  const forward = (year[0] % 2 === 0 && input.gender === 'male') || (year[0] % 2 === 1 && input.gender === 'female')
  const target = forward
    ? jieAround.find((j) => j.time > time)!.time
    : jieAround.filter((j) => j.time <= time).pop()!.time
  const startFloat = Math.abs(target - time) / DAY_MS / 3
  let startYears = Math.floor(startFloat)
  let startMonths = Math.round((startFloat - startYears) * 12)
  if (startMonths === 12) { startYears += 1; startMonths = 0 }
  const monthIdx = pillarIndex(month[0], month[1])
  const ageNow = (today.getTime() - Date.UTC(sy, sm - 1, sd)) / DAY_MS / 365.25
  const cycles = Array.from({ length: 10 }, (_, k) => {
    const idx = ((monthIdx + (forward ? k + 1 : -(k + 1))) % 60 + 60) % 60
    const si = idx % 10
    const bi = idx % 12
    const god = tenGod(STEMS[dayStem], STEMS[si])
    const ageStart = startFloat + k * 10
    const stemEl = STEM_ELEMENT[si]
    const branchEl = STEM_ELEMENT[HIDDEN[bi][0]]
    const favHit = [stemEl, branchEl].some((e) => favorable.favorable.includes(e))
    const unfavHit = [stemEl, branchEl].some((e) => favorable.unfavorable.includes(e))
    const tone = favHit && !unfavHit
      ? '喜用得气，是适合主动进取、扩张与争取的十年'
      : unfavHit && !favHit
        ? '忌神当道，宜守成蓄势、控制风险，把根基打牢等待下个窗口'
        : '喜忌交杂，机会与压力并存，成败取决于选择与节奏'
    return {
      pillar: STEMS[si] + BRANCHES[bi], ten_god: god,
      age_start: Math.round(ageStart * 10) / 10, age_end: Math.round((ageStart + 10) * 10) / 10,
      year_start: sy + Math.floor(ageStart), year_end: sy + Math.floor(ageStart + 10),
      current: ageStart <= ageNow && ageNow < ageStart + 10,
      interpretation: `${STEMS[si]}${BRANCHES[bi]}运，天干${god}主事，${tone}。`,
    }
  })

  const thisYear = today.getFullYear()
  const liunian = Array.from({ length: 6 }, (_, k) => {
    const y = thisYear + k
    const idx = ((y - 4) % 60 + 60) % 60
    const si = idx % 10
    const bi = idx % 12
    const el = STEM_ELEMENT[si]
    return {
      year: y, pillar: STEMS[si] + BRANCHES[bi],
      ten_god: tenGod(STEMS[dayStem], STEMS[si]), element: el,
      tag: favorable.favorable.includes(el) ? '喜用' : favorable.unfavorable.includes(el) ? '忌神' : '平',
      current: k === 0,
    }
  })

  // 白话解读
  const dayStemText = STEMS[dayStem]
  const dayElement = STEM_ELEMENT[dayStem]
  const gods = [
    ...(['year', 'month', 'hour'] as const).map((n) => tenGod(dayStemText, STEMS[pillars[n][0]])),
    ...PILLAR_NAMES.map((n) => tenGod(dayStemText, STEMS[HIDDEN[pillars[n][1]][0]])),
  ]
  const groups: Record<string, number> = {}
  gods.forEach((g) => { groups[TEN_GOD_GROUP[g]] = (groups[TEN_GOD_GROUP[g]] || 0) + 1 })
  const favText = favorable.favorable.join('、')
  const summary =
    `日主${dayStemText}${dayElement}，生于${BRANCHES[monthBranch]}月，${DAY_MASTER_TEXT[dayStemText]}` +
    `强弱评分${strength.score}分，属${strength.level}：得令${strength.de_ling}分、得地${strength.de_di}分、得势${strength.de_shi}分。` +
    `格局取${pattern.name}（${pattern.basis}）。一生用神方向在${favText}，` +
    (strength.level === '身强'
      ? '把旺气用在输出、目标与收入上，越动越有'
      : strength.level === '身弱'
        ? '先借平台、贵人与积累把根基扎稳，再图扩张'
        : '顺势流通、寒暖调和，稳中求进') +
    '，这是这张盘最值得记住的一句话。'

  const careerParts: string[] = []
  if ((groups['官杀'] || 0) >= 2) careerParts.push('官杀有力，责任感与目标感强，适合有规则、有晋升通道的组织或专业资质路线，压力往往也是上升的台阶')
  if ((groups['食伤'] || 0) >= 2) careerParts.push('食伤旺，靠才华、表达与产品吃饭的命，适合创作、技术输出、咨询与内容型工作，作品即名片')
  if ((groups['财星'] || 0) >= 2) careerParts.push('财星显露，对钱与机会敏感，适合经营、销售与资源整合，正财偏财都有路子，但要防贪多与合伙纠纷')
  if ((groups['印星'] || 0) >= 2) careerParts.push('印星护身，贵人缘与学习力是底牌，适合学术、教育、文化或背靠大平台发展，资历越老越吃香')
  if (!careerParts.length) careerParts.push('十神分布相对均衡，不靠单一标签吃饭，适合在专业深度与综合能力之间找平衡点，选对行业比拼命更重要')
  const career = careerParts.join('；') +
    `。财运上喜${favText}之气：顺着喜用五行选行业、方位与合作伙伴，往往事半功倍；忌神年份与大运则宜守不宜攻、现金为王。`

  const spouseGods = input.gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀']
  const spouseCount = gods.filter((g) => spouseGods.includes(g)).length
  const spouseName = input.gender === 'male' ? '财星（妻星）' : '官杀（夫星）'
  let love = spouseCount === 0
    ? `盘中${spouseName}不显，感情缘分往往来得不张扬，多在工作、学习或熟人圈子里慢慢生根，不宜把婚姻当任务赶进度。`
    : spouseCount >= 3
      ? `盘中${spouseName}偏旺，异性缘与感情机会不少，但选择多也容易心不定，认定一人、立好边界，感情质量反而更高。`
      : `盘中${spouseName}适中，感情观相对务实，配偶多半是能一起过日子、互相托底的类型。`
  const palaceGod = tenGod(dayStemText, STEMS[HIDDEN[day[1]][0]])
  const palaceText: Record<string, string> = {
    比肩: '配偶性格独立、与自己像战友，宜分工明确、财务透明。',
    劫财: '配偶个性强、主见足，家里大事多商量，忌硬碰硬。',
    食神: '配偶温和体贴、重生活品质，家庭氛围偏温馨。',
    伤官: '配偶聪明有才华但锋芒也足，欣赏与包容是相处关键。',
    正财: '配偶务实顾家、理财观念强，是能一起攒家底的人。',
    偏财: '配偶人缘好、路子活，家庭社交与机会都靠两人一起经营。',
    正官: '配偶自律有责任感、重体面，婚姻多半稳定有序。',
    七杀: '配偶强势果断、气场足，彼此尊重与留空间很重要。',
    正印: '配偶温厚包容、像港湾，感情里被照顾感强。',
    偏印: '配偶思维独特、精神世界丰富，灵魂共鸣比热闹更重要。',
  }
  love += `夫妻宫（日支${BRANCHES[day[1]]}）坐${palaceGod}，${palaceText[palaceGod]}`

  const maxE = ELEMENTS.reduce((a, b) => (counts[a] >= counts[b] ? a : b))
  const minE = ELEMENTS.reduce((a, b) => (counts[a] <= counts[b] ? a : b))
  const health =
    `五行中${maxE}最旺、${minE}最弱。传统上${maxE}过旺易累及${ELEMENT_ORGAN[maxE]}，` +
    `${minE}偏弱则${ELEMENT_ORGAN[minE]}需要多养护。` +
    `日主${strength.level}之人，` +
    (strength.level === '身强'
      ? '精力旺但容易透支与上火，运动泄秀、规律作息是关键'
      : strength.level === '身弱'
        ? '精力要省着用，睡眠、饮食与借力休息比硬扛重要'
        : '底子相对均衡，怕的是长期熬夜与情绪积压') +
    '。以上为传统五行对应说法，不构成医学建议，身体不适请就医。'

  const curCycle = cycles.find((c) => c.current)
  const curYear = liunian[0]
  const current =
    (curCycle
      ? `当前行${curCycle.pillar}大运（${curCycle.age_start}–${curCycle.age_end}岁），${curCycle.interpretation}`
      : `尚未起运，${startYears}岁${startMonths}个月起大运，少年阶段以家庭与学业积累为主。`) +
    `${curYear.year}年${curYear.pillar}流年，${curYear.ten_god}主事，属${curYear.tag}之气，` +
    (curYear.tag === '喜用' ? '适合主动争取与推进重要计划。'
      : curYear.tag === '忌神' ? '宜稳扎稳打、避免重大冒险与冲动决策。'
        : '节奏平稳，按计划推进即可。')

  return {
    gender: input.gender, calendar: input.calendar,
    solar_date: solarISO, lunar_date: lunar,
    birth_time: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    late_zi: hh === 23,
    pillars: pillarOut,
    day_master: dayStemText, day_element: dayElement,
    elements, strength, favorable, pattern, shensha,
    dayun: {
      forward, start_age_years: startYears, start_age_months: startMonths,
      start_age: Math.round(startFloat * 10) / 10,
      start_year: sy + startYears, cycles,
    },
    liunian,
    interpretation: { summary, career, love, health, current },
    notes: [
      '年柱以立春为界、月柱以节气为界（子平法通行口径），与紫微斗数以正月初一分年不同。',
      '晚子时（23:00后）不换日，与本站鬼谷子推算口径一致；若按换日派，时柱与日柱会不同。',
      '未做真太阳时校正，出生时间临近时辰交界请对照相邻时辰。',
      '强弱评分为透明简化模型，格局与喜忌为通行取法，流派之间结论可能不同。',
    ],
  }
}

export type BaziResult = ReturnType<typeof calculateBazi>
