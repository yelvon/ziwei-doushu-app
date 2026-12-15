// 紫微斗数排盘引擎（三合派通行口径），与后端 apps/api/ziwei_api/core/ziwei.py 保持一致。
// 口径：年干支以农历正月初一为界；闰月十五（含）前按本月、十六日起按下月；
// 晚子时（23:00 后）按次日子时；未做真太阳时校正；四化用三合派通行表；
// 庙旺用《紫微斗数全书》卷二七级亮度表。
import { calculateGuiguzi, lunarToSolar, solarToLunar, STEMS, BRANCHES } from './guiguzi'

const PALACE_NAMES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母']
const SIHUA_NAMES = ['禄', '权', '科', '忌']
const BUREAU: Record<string, [string, number]> = {
  水: ['水二局', 2], 木: ['木三局', 3], 金: ['金四局', 4], 土: ['土五局', 5], 火: ['火六局', 6],
}

const BRIGHTNESS: Record<string, string> = {"紫微": "平庙旺旺得旺庙庙旺旺得旺", "天机": "庙陷得旺利平庙陷得旺利平", "太阳": "陷不旺庙旺旺旺得得平不陷", "武曲": "旺庙得利庙平旺庙得利庙平", "天同": "旺不利平平庙陷不旺平平庙", "廉贞": "平利庙平利陷平利庙平利陷", "天府": "庙庙庙得庙得旺庙得旺庙得", "太阴": "庙庙旺陷陷陷不不利旺旺庙", "贪狼": "旺庙平利庙陷旺庙平利庙陷", "巨门": "旺不庙庙陷旺旺不庙庙陷旺", "天相": "庙庙庙陷得得庙得庙陷得得", "天梁": "庙旺庙庙庙陷庙旺陷得庙陷", "七杀": "旺庙庙旺庙平旺庙庙旺庙平", "破军": "庙旺得陷旺平庙旺得陷旺平"}
const SIHUA: Record<string, string[]> = {"甲": ["廉贞", "破军", "武曲", "太阳"], "乙": ["天机", "天梁", "紫微", "太阴"], "丙": ["天同", "天机", "文昌", "廉贞"], "丁": ["太阴", "天同", "天机", "巨门"], "戊": ["贪狼", "太阴", "右弼", "天机"], "己": ["武曲", "贪狼", "天梁", "文曲"], "庚": ["太阳", "武曲", "太阴", "天同"], "辛": ["巨门", "太阳", "文曲", "文昌"], "壬": ["天梁", "紫微", "左辅", "武曲"], "癸": ["破军", "巨门", "太阴", "贪狼"]}
const SOUL_STAR: string[] = ["贪狼", "巨门", "禄存", "文曲", "廉贞", "武曲", "破军", "武曲", "廉贞", "文曲", "禄存", "巨门"]
const BODY_STAR: string[] = ["火星", "天相", "天梁", "天同", "文昌", "天机", "火星", "天相", "天梁", "天同", "文昌", "天机"]
const LUCUN: number[] = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]
const KUI_YUE: number[][] = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]]
const HUO_LING: Record<string, number[]> = {"2": [1, 3], "6": [1, 3], "10": [1, 3], "8": [2, 10], "0": [2, 10], "4": [2, 10], "5": [3, 10], "9": [3, 10], "1": [3, 10], "11": [9, 10], "3": [9, 10], "7": [9, 10]}
const TIANMA: Record<string, number> = {"2": 8, "6": 8, "10": 8, "8": 2, "0": 2, "4": 2, "5": 11, "9": 11, "1": 11, "11": 5, "3": 5, "7": 5}
const STAR_PROFILE: Record<string, [string, string]> = {"紫微": ["帝星", "自尊心强、要面子，喜欢掌控局面，做事讲格局与体面；领导气质是天生的，但也容易孤高、不愿低头求人。"], "天机": ["智星", "脑子转得快、点子多，擅长谋划与应变；想得多也容易纠结，行动力需要靠外部节奏来推一把。"], "太阳": ["贵星", "热情外放、乐于付出，靠名声与人缘吃饭；付出型人格要注意别把自己烧干，功劳要学会落袋。"], "武曲": ["财星", "务实刚毅、执行力强，对钱和结果敏感，适合靠专业与实干立身；性子偏硬，柔软沟通是功课。"], "天同": ["福星", "温和随和、知足常乐，人缘好、福气足；容易安于现状，逼自己一把反而能打开局面。"], "廉贞": ["囚星", "多才多艺、爱憎分明，感情与欲望都浓烈，适合带一点竞争与舞台的工作；情绪管理决定上限。"], "天府": ["库星", "稳重包容、守成有余，像一座仓库能存能守，理财与管理是强项；偏保守，开拓需要有人推。"], "太阴": ["富星", "细腻敏感、重感情与生活品质，财运偏细水长流；想得多、易内耗，睡眠与情绪要照顾好。"], "贪狼": ["桃花星", "欲望与才艺都旺，交际应酬、才艺表演、偏财机会多；什么都想要时最容易分心，聚焦才聚财。"], "巨门": ["暗星", "口才与思辨是武器，适合靠嘴和专业吃饭；是非口舌也多，说话留三分、证据留全套。"], "天相": ["印星", "端正得体、乐于助人，适合辅佐、协调、幕后掌印的角色；太在意他人评价时容易委屈自己。"], "天梁": ["荫星", "老成持重、有长者风范，逢凶化吉的荫庇感强，适合医疗、教育、公益与顾问；好为人师要适度。"], "七杀": ["将星", "果断敢拼、独立性强，人生多起伏但越挫越勇，适合开创型、竞争型赛道；锋芒太露易伤人伤己。"], "破军": ["耗星", "不破不立、喜新厌旧，适合改革、转型、从零到一的事；稳定性是短板，守成阶段要刻意练习。"]}
const PALACE_PROFILE: Record<string, string> = {"命宫": "看整体格局与性情，全盘的主心骨", "兄弟": "看手足缘分与同辈、合伙人的助力", "夫妻": "看感情模式与配偶的性格类型", "子女": "看子女缘分，也看下属与晚辈", "财帛": "看赚钱方式与理财习惯", "疾厄": "看体质倾向与健康注意点（非医疗诊断）", "迁移": "看外出、变动与在外的人缘际遇", "交友": "看朋友、下属与社交圈的质量", "官禄": "看事业方向与工作状态", "田宅": "看房产、家庭环境与不动产运", "福德": "看精神世界、享受与晚年福分", "父母": "看与父母长辈的缘分及文书、学历"}
const AUX_PROFILE: Record<string, string> = {"左辅": "有贵人助力，关键时刻有人搭把手", "右弼": "有暗中相助的人缘，适合幕后配合", "文昌": "利文书、考试、条理与名声", "文曲": "利才艺、口才与异路功名", "天魁": "有明面上的贵人提携", "天钺": "有暗中贵人，机会常在不经意处", "禄存": "有稳定的财禄根基，宜守不宜投机", "擎羊": "带冲劲与竞争，也主磕碰摩擦，做事留余地", "陀罗": "主拖延纠缠，事情容易绕弯子，宜耐心拆解", "火星": "爆发力强、性子急，机会来得快去得也快", "铃星": "闷烧型爆发，心里有火，适合憋大招", "地空": "想法天马行空，钱财易有落空感，宜务实落地", "地劫": "主破耗与波折，重要决策多留一手", "天马": "主奔波变动，动中求财、越动越活"}
const SIHUA_PROFILE: Record<string, string> = {"禄": "化禄主顺遂与财缘，这一块容易得到好处与机会", "权": "化权主掌控与担当，这一块你会想说了算，也确实扛得起", "科": "化科主名声与贵人，这一块容易出名、得认可", "忌": "化忌主纠结与课题，这一块是人生功课所在，越在意越要放平心态经营"}
const BRIGHTNESS_PROFILE: Record<string, string> = {"庙": "入庙，星性发挥得最完整", "旺": "旺地，发挥顺手有力", "得": "得地，发挥得出来", "利": "利益之地，还算顺", "平": "平和，表现中规中矩", "不": "不得地，发挥起来有点别扭", "陷": "落陷，特质还在但要多花力气，宜扬长避短"}

function nayinElement(stemIndex: number, branchIndex: number): string {
  const stemVal = Math.floor(stemIndex / 2) + 1
  const branchVal = [1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3][branchIndex]
  let total = stemVal + branchVal
  if (total > 5) total -= 5
  return ['木', '金', '水', '火', '土'][total - 1]
}

export function ziweiBranch(lunarDay: number, bureauNumber: number): number {
  const remainder = lunarDay % bureauNumber
  if (remainder === 0) return (2 + lunarDay / bureauNumber - 1) % 12
  const supplement = bureauNumber - remainder
  const quotient = (lunarDay + supplement) / bureauNumber
  const base = 2 + quotient - 1
  return ((supplement % 2 === 1 ? base - supplement : base + supplement) % 12 + 12) % 12
}

export type ZiweiStar = { name: string; brightness?: string; sihua: string | null }
export type ZiweiPalace = {
  name: string; order: number; branch: string; branch_index: number
  stem: string; ganzhi: string; is_ming: boolean; is_shen: boolean
  major_stars: ZiweiStar[]; minor_stars: ZiweiStar[]
  decade: { age_start: number; age_end: number; current: boolean }
  opposite_name: string; interpretation: string
}
export type ZiweiInput = {
  gender: 'male' | 'female'; calendar: 'solar' | 'lunar'
  birth_date: string; birth_time: string; is_leap_month?: boolean
}

function starSentence(star: ZiweiStar): string {
  const [title, profile] = STAR_PROFILE[star.name]
  let text = `${star.name}（${title}，${BRIGHTNESS_PROFILE[star.brightness as string]}）：${profile}`
  if (star.sihua) text += `又逢生年化${star.sihua}，${SIHUA_PROFILE[star.sihua]}。`
  return text
}

function palaceInterpretation(palace: ZiweiPalace, opposite: ZiweiPalace): string {
  const parts = [`${palace.name}坐${palace.ganzhi}，${PALACE_PROFILE[palace.name]}。`]
  if (palace.major_stars.length) {
    parts.push(...palace.major_stars.map(starSentence))
  } else if (opposite.major_stars.length) {
    const borrowed = opposite.major_stars.map((s) => s.name).join('、')
    parts.push(`本宫无主星，借对宫${opposite.name}的${borrowed}来看，力量打个折扣，这一块更受环境与他人影响，宜主动经营。`)
    parts.push(...opposite.major_stars.map(starSentence))
  } else {
    parts.push('本宫与对宫皆无主星，这一块存在感偏弱，看辅星与四化定调。')
  }
  const aux = palace.minor_stars.map((s) => `${s.name}：${AUX_PROFILE[s.name]}`)
  aux.push(...palace.minor_stars.filter((s) => s.sihua).map((s) => `${s.name}化${s.sihua}，${SIHUA_PROFILE[s.sihua as string]}`))
  if (aux.length) parts.push('辅星方面，' + aux.join('；') + '。')
  if (palace.is_shen) parts.push('身宫落此宫，中年以后这一块会越来越成为生活重心。')
  return parts.join('')
}

function decadeInterpretation(palace: ZiweiPalace): string {
  const stars = palace.major_stars.map((s) => s.name).join('、') || '无主星（借对宫）'
  return `当前大限在${palace.name}（${palace.decade.age_start}–${palace.decade.age_end} 虚岁），` +
    `这十年的人生主题偏向${PALACE_PROFILE[palace.name].replace('看', '')}，宫中主星${stars}定调。` +
    '顺势把精力投在这一块，事半功倍；逆势硬拗的领域先放一放。'
}

export function calculateZiwei(input: ZiweiInput, today = new Date()) {
  const [iy, im, iday] = input.birth_date.split('-').map(Number)
  const [hh, mm] = input.birth_time.split(':').map(Number)
  if (![iy, im, iday, hh, mm].every((n) => Number.isFinite(n)) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    throw new Error('出生日期或时间格式不正确')
  }
  const solarISO = input.calendar === 'lunar'
    ? lunarToSolar(iy, im, iday, Boolean(input.is_leap_month))
    : input.birth_date
  const lateZi = hh >= 23
  const DAY_MS = 86400000
  const [sy, sm, sd] = solarISO.split('-').map(Number)
  const chartMs = Date.UTC(sy, sm - 1, sd) + (lateZi ? DAY_MS : 0)
  const ct = new Date(chartMs)
  const chartISO = `${ct.getUTCFullYear()}-${String(ct.getUTCMonth() + 1).padStart(2, '0')}-${String(ct.getUTCDate()).padStart(2, '0')}`
  const lunar = solarToLunar(chartISO)
  const hourBranch = lateZi ? 0 : Math.floor((hh + 1) / 2) % 12

  let effectiveMonth = lunar.month
  let effectiveYear = lunar.year
  let leapNote: string | null = null
  if (lunar.is_leap) {
    if (lunar.day > 15) {
      effectiveMonth = lunar.month + 1
      if (effectiveMonth > 12) { effectiveMonth = 1; effectiveYear += 1 }
      leapNote = '闰月十六日后出生，按下月排盘'
    } else {
      leapNote = '闰月十五日前出生，按本月排盘'
    }
  }

  const yearStemIndex = ((effectiveYear - 4) % 10 + 10) % 10
  const yearBranchIndex = ((effectiveYear - 4) % 12 + 12) % 12
  const yearStem = STEMS[yearStemIndex]
  const yearGanzhi = yearStem + BRANCHES[yearBranchIndex]

  const mingBranch = ((2 + (effectiveMonth - 1) - hourBranch) % 12 + 12) % 12
  const shenBranch = (2 + (effectiveMonth - 1) + hourBranch) % 12
  const yinStemIndex = (yearStemIndex % 5) * 2 + 2
  const palaceStem = (b: number) => (yinStemIndex + ((b - 2 + 12) % 12)) % 10
  const [bureauName, bureauNumber] = BUREAU[nayinElement(palaceStem(mingBranch), mingBranch)]

  const zw = ziweiBranch(lunar.day, bureauNumber)
  const tf = ((4 - zw) % 12 + 12) % 12
  const majorAt: string[][] = Array.from({ length: 12 }, () => [])
  for (const [name, offset] of [['紫微', 0], ['天机', -1], ['太阳', -3], ['武曲', -4], ['天同', -5], ['廉贞', -8]] as [string, number][]) {
    majorAt[((zw + offset) % 12 + 12) % 12].push(name)
  }
  for (const [name, offset] of [['天府', 0], ['太阴', 1], ['贪狼', 2], ['巨门', 3], ['天相', 4], ['天梁', 5], ['七杀', 6], ['破军', 10]] as [string, number][]) {
    majorAt[(tf + offset) % 12].push(name)
  }

  const minorAt: string[][] = Array.from({ length: 12 }, () => [])
  const put = (name: string, branch: number) => minorAt[((branch % 12) + 12) % 12].push(name)
  put('左辅', 4 + effectiveMonth - 1)
  put('右弼', 10 - (effectiveMonth - 1))
  put('文昌', 10 - hourBranch)
  put('文曲', 4 + hourBranch)
  put('天魁', KUI_YUE[yearStemIndex][0])
  put('天钺', KUI_YUE[yearStemIndex][1])
  const lucun = LUCUN[yearStemIndex]
  put('禄存', lucun); put('擎羊', lucun + 1); put('陀罗', lucun - 1)
  const [huo, ling] = HUO_LING[String(yearBranchIndex)]
  put('火星', huo + hourBranch); put('铃星', ling + hourBranch)
  put('地空', 11 - hourBranch); put('地劫', 11 + hourBranch)
  put('天马', TIANMA[String(yearBranchIndex)])

  const sihuaOfStar: Record<string, string> = {}
  SIHUA[yearStem].forEach((star, i) => { sihuaOfStar[star] = SIHUA_NAMES[i] })

  const yangYear = yearStemIndex % 2 === 0
  const forward = (yangYear && input.gender === 'male') || (!yangYear && input.gender === 'female')
  const ageXu = today.getFullYear() - sy + 1

  const palaces: ZiweiPalace[] = PALACE_NAMES.map((name, order) => {
    const branch = ((mingBranch - order) % 12 + 12) % 12
    const step = forward ? (branch - mingBranch + 12) % 12 : (mingBranch - branch + 12) % 12
    const ageStart = bureauNumber + step * 10
    return {
      name, order, branch: BRANCHES[branch], branch_index: branch,
      stem: STEMS[palaceStem(branch)], ganzhi: STEMS[palaceStem(branch)] + BRANCHES[branch],
      is_ming: branch === mingBranch, is_shen: branch === shenBranch,
      major_stars: majorAt[branch].map((s) => ({ name: s, brightness: BRIGHTNESS[s][branch], sihua: sihuaOfStar[s] || null })),
      minor_stars: minorAt[branch].map((s) => ({ name: s, sihua: sihuaOfStar[s] || null })),
      decade: { age_start: ageStart, age_end: ageStart + 9, current: ageStart <= ageXu && ageXu <= ageStart + 9 },
      opposite_name: '', interpretation: '',
    }
  })
  for (const p of palaces) {
    const opposite = palaces[(p.order + 6) % 12]
    p.opposite_name = opposite.name
    p.interpretation = palaceInterpretation(p, opposite)
  }
  const byName: Record<string, ZiweiPalace> = Object.fromEntries(palaces.map((p) => [p.name, p]))

  const sihua = SIHUA[yearStem].map((star, i) => {
    const palace = palaces.find((p) => [...p.major_stars, ...p.minor_stars].some((s) => s.name === star)) as ZiweiPalace
    return {
      type: SIHUA_NAMES[i], star, palace: palace.name, branch: palace.branch,
      interpretation: `${star}化${SIHUA_NAMES[i]}入${palace.name}：${SIHUA_PROFILE[SIHUA_NAMES[i]]}。`,
    }
  })

  const ming = byName['命宫']
  const currentDecade = palaces.find((p) => p.decade.current) || null
  const gg = calculateGuiguzi({ ...input })
  const pillars = Object.fromEntries(Object.entries(gg.pillars).map(([k, v]) => [k, v.text]))

  let summary: string
  if (ming.major_stars.length) {
    summary = `命宫${ming.ganzhi}，${bureauName}，主星${ming.major_stars.map((s) => s.name).join('、')}坐命。` +
      ming.major_stars.map(starSentence).join('')
  } else {
    const opposite = byName[ming.opposite_name]
    summary = `命宫${ming.ganzhi}，${bureauName}，命宫无主星，借对宫迁移的${opposite.major_stars.map((s) => s.name).join('、')}定格局——` +
      '这类命格可塑性强，环境与际遇对人的塑造大，越主动选择圈子与城市越占便宜。' +
      opposite.major_stars.map(starSentence).join('')
  }
  const guan = byName['官禄'].major_stars
  const cai = byName['财帛'].major_stars
  const tail: string[] = []
  if (guan.length) tail.push(`事业看官禄宫${guan.map((s) => s.name).join('、')}`)
  if (cai.length) tail.push(`财运看财帛宫${cai.map((s) => s.name).join('、')}`)
  if (tail.length) summary += tail.join('，') + '，点开对应宫位有详细解读。'

  return {
    gender: input.gender,
    calendar: input.calendar,
    solar_date: solarISO,
    lunar_date: {
      year: lunar.year, month: lunar.month, day: lunar.day, is_leap: lunar.is_leap,
      effective_month: effectiveMonth, leap_note: leapNote,
    },
    birth_time: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    hour_branch: BRANCHES[hourBranch],
    late_zi: lateZi,
    year_ganzhi: yearGanzhi,
    pillars,
    ming_branch: BRANCHES[mingBranch],
    ming_ganzhi: ming.ganzhi,
    shen_branch: BRANCHES[shenBranch],
    shen_palace: (palaces.find((p) => p.is_shen) as ZiweiPalace).name,
    bureau: bureauName,
    bureau_number: bureauNumber,
    ziwei_branch: BRANCHES[zw],
    soul_star: SOUL_STAR[mingBranch],
    body_star: BODY_STAR[yearBranchIndex],
    age_xu: ageXu,
    decade_forward: forward,
    current_decade: currentDecade ? {
      palace: currentDecade.name,
      age_start: currentDecade.decade.age_start,
      age_end: currentDecade.decade.age_end,
      interpretation: decadeInterpretation(currentDecade),
    } : null,
    palaces,
    sihua,
    summary,
    notes: [
      '三合派口径：年干支以农历正月初一为界，四化用通行表（戊、庚、壬年个别流派有异文）。',
      '闰月十五（含）前按本月、十六日起按下月；晚子时（23:00 后）按次日子时排盘。',
      '未做真太阳时校正，按北京时间钟表时间；出生地经度差大或临近时辰交界时请对照相邻时辰。',
      '传统命理文化参考，不构成人生、医疗或投资决策依据。',
    ],
  }
}

export type ZiweiResult = ReturnType<typeof calculateZiwei>
