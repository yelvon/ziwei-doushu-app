"""紫微斗数排盘引擎（三合派通行口径），与前端 services/ziwei.ts 保持一致。

口径说明：
- 年干支以农历正月初一为界（非立春）；四化、禄存、魁钺、火铃、天马均按农历年干支。
- 闰月：十五日（含）前按本月，十六日起按下月计（通行处理），紫微定位用实际农历日。
- 晚子时（23:00 后）按次日子时排盘。真太阳时未校正，按北京时间钟表时间。
- 四化采用三合派通行表（戊、庚、壬年个别流派有异文，界面已注明）。
- 庙旺表采用《紫微斗数全书》卷二七级亮度表。
"""
from __future__ import annotations

from datetime import date, timedelta

from ziwei_api.core.guiguzi import calculate_guiguzi, lunar_to_solar, solar_to_lunar

STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"]
BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]
PALACE_NAMES = ["命宫", "兄弟", "夫妻", "子女", "财帛", "疾厄", "迁移", "交友", "官禄", "田宅", "福德", "父母"]

# 十四主星亮度（庙旺得利平不陷），按子..亥
BRIGHTNESS = {
    "紫微": "平庙旺旺得旺庙庙旺旺得旺",
    "天机": "庙陷得旺利平庙陷得旺利平",
    "太阳": "陷不旺庙旺旺旺得得平不陷",
    "武曲": "旺庙得利庙平旺庙得利庙平",
    "天同": "旺不利平平庙陷不旺平平庙",
    "廉贞": "平利庙平利陷平利庙平利陷",
    "天府": "庙庙庙得庙得旺庙得旺庙得",
    "太阴": "庙庙旺陷陷陷不不利旺旺庙",
    "贪狼": "旺庙平利庙陷旺庙平利庙陷",
    "巨门": "旺不庙庙陷旺旺不庙庙陷旺",
    "天相": "庙庙庙陷得得庙得庙陷得得",
    "天梁": "庙旺庙庙庙陷庙旺陷得庙陷",
    "七杀": "旺庙庙旺庙平旺庙庙旺庙平",
    "破军": "庙旺得陷旺平庙旺得陷旺平",
}

# 生年四化：年干 -> (化禄, 化权, 化科, 化忌)
SIHUA = {
    "甲": ("廉贞", "破军", "武曲", "太阳"),
    "乙": ("天机", "天梁", "紫微", "太阴"),
    "丙": ("天同", "天机", "文昌", "廉贞"),
    "丁": ("太阴", "天同", "天机", "巨门"),
    "戊": ("贪狼", "太阴", "右弼", "天机"),
    "己": ("武曲", "贪狼", "天梁", "文曲"),
    "庚": ("太阳", "武曲", "太阴", "天同"),
    "辛": ("巨门", "太阳", "文曲", "文昌"),
    "壬": ("天梁", "紫微", "左辅", "武曲"),
    "癸": ("破军", "巨门", "太阴", "贪狼"),
}
SIHUA_NAMES = ["禄", "权", "科", "忌"]

# 命主（按命宫支子..亥）、身主（按年支子..亥）
SOUL_STAR = ["贪狼", "巨门", "禄存", "文曲", "廉贞", "武曲", "破军", "武曲", "廉贞", "文曲", "禄存", "巨门"]
BODY_STAR = ["火星", "天相", "天梁", "天同", "文昌", "天机", "火星", "天相", "天梁", "天同", "文昌", "天机"]

# 禄存（按年干甲..癸的宫支序号）
LUCUN = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]
# 天魁、天钺（按年干）
KUI_YUE = [(1, 7), (0, 8), (11, 9), (11, 9), (1, 7), (0, 8), (1, 7), (6, 2), (3, 5), (3, 5)]
# 火星、铃星起宫（按年支三合局：寅午戌/申子辰/巳酉丑/亥卯未）
HUO_LING = {2: (1, 3), 6: (1, 3), 10: (1, 3), 8: (2, 10), 0: (2, 10), 4: (2, 10),
            5: (3, 10), 9: (3, 10), 1: (3, 10), 11: (9, 10), 3: (9, 10), 7: (9, 10)}
# 天马（按年支）
TIANMA = {2: 8, 6: 8, 10: 8, 8: 2, 0: 2, 4: 2, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5}

BUREAU = {"水": ("水二局", 2), "木": ("木三局", 3), "金": ("金四局", 4), "土": ("土五局", 5), "火": ("火六局", 6)}


def _nayin_element(stem_index: int, branch_index: int) -> str:
    stem_val = stem_index // 2 + 1
    branch_val = [1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3][branch_index]
    total = stem_val + branch_val
    if total > 5:
        total -= 5
    return ["木", "金", "水", "火", "土"][total - 1]


def ziwei_branch(lunar_day: int, bureau_number: int) -> int:
    """紫微星落宫支序号：补数法（商自寅起数，补数奇逆退、偶顺进）。"""
    remainder = lunar_day % bureau_number
    if remainder == 0:
        quotient = lunar_day // bureau_number
        return (2 + quotient - 1) % 12
    supplement = bureau_number - remainder
    quotient = (lunar_day + supplement) // bureau_number
    base = 2 + quotient - 1
    return (base - supplement) % 12 if supplement % 2 == 1 else (base + supplement) % 12


STAR_PROFILE = {
    "紫微": ("帝星", "自尊心强、要面子，喜欢掌控局面，做事讲格局与体面；领导气质是天生的，但也容易孤高、不愿低头求人。"),
    "天机": ("智星", "脑子转得快、点子多，擅长谋划与应变；想得多也容易纠结，行动力需要靠外部节奏来推一把。"),
    "太阳": ("贵星", "热情外放、乐于付出，靠名声与人缘吃饭；付出型人格要注意别把自己烧干，功劳要学会落袋。"),
    "武曲": ("财星", "务实刚毅、执行力强，对钱和结果敏感，适合靠专业与实干立身；性子偏硬，柔软沟通是功课。"),
    "天同": ("福星", "温和随和、知足常乐，人缘好、福气足；容易安于现状，逼自己一把反而能打开局面。"),
    "廉贞": ("囚星", "多才多艺、爱憎分明，感情与欲望都浓烈，适合带一点竞争与舞台的工作；情绪管理决定上限。"),
    "天府": ("库星", "稳重包容、守成有余，像一座仓库能存能守，理财与管理是强项；偏保守，开拓需要有人推。"),
    "太阴": ("富星", "细腻敏感、重感情与生活品质，财运偏细水长流；想得多、易内耗，睡眠与情绪要照顾好。"),
    "贪狼": ("桃花星", "欲望与才艺都旺，交际应酬、才艺表演、偏财机会多；什么都想要时最容易分心，聚焦才聚财。"),
    "巨门": ("暗星", "口才与思辨是武器，适合靠嘴和专业吃饭；是非口舌也多，说话留三分、证据留全套。"),
    "天相": ("印星", "端正得体、乐于助人，适合辅佐、协调、幕后掌印的角色；太在意他人评价时容易委屈自己。"),
    "天梁": ("荫星", "老成持重、有长者风范，逢凶化吉的荫庇感强，适合医疗、教育、公益与顾问；好为人师要适度。"),
    "七杀": ("将星", "果断敢拼、独立性强，人生多起伏但越挫越勇，适合开创型、竞争型赛道；锋芒太露易伤人伤己。"),
    "破军": ("耗星", "不破不立、喜新厌旧，适合改革、转型、从零到一的事；稳定性是短板，守成阶段要刻意练习。"),
}

PALACE_PROFILE = {
    "命宫": "看整体格局与性情，全盘的主心骨",
    "兄弟": "看手足缘分与同辈、合伙人的助力",
    "夫妻": "看感情模式与配偶的性格类型",
    "子女": "看子女缘分，也看下属与晚辈",
    "财帛": "看赚钱方式与理财习惯",
    "疾厄": "看体质倾向与健康注意点（非医疗诊断）",
    "迁移": "看外出、变动与在外的人缘际遇",
    "交友": "看朋友、下属与社交圈的质量",
    "官禄": "看事业方向与工作状态",
    "田宅": "看房产、家庭环境与不动产运",
    "福德": "看精神世界、享受与晚年福分",
    "父母": "看与父母长辈的缘分及文书、学历",
}

AUX_PROFILE = {
    "左辅": "有贵人助力，关键时刻有人搭把手",
    "右弼": "有暗中相助的人缘，适合幕后配合",
    "文昌": "利文书、考试、条理与名声",
    "文曲": "利才艺、口才与异路功名",
    "天魁": "有明面上的贵人提携",
    "天钺": "有暗中贵人，机会常在不经意处",
    "禄存": "有稳定的财禄根基，宜守不宜投机",
    "擎羊": "带冲劲与竞争，也主磕碰摩擦，做事留余地",
    "陀罗": "主拖延纠缠，事情容易绕弯子，宜耐心拆解",
    "火星": "爆发力强、性子急，机会来得快去得也快",
    "铃星": "闷烧型爆发，心里有火，适合憋大招",
    "地空": "想法天马行空，钱财易有落空感，宜务实落地",
    "地劫": "主破耗与波折，重要决策多留一手",
    "天马": "主奔波变动，动中求财、越动越活",
}

SIHUA_PROFILE = {
    "禄": "化禄主顺遂与财缘，这一块容易得到好处与机会",
    "权": "化权主掌控与担当，这一块你会想说了算，也确实扛得起",
    "科": "化科主名声与贵人，这一块容易出名、得认可",
    "忌": "化忌主纠结与课题，这一块是人生功课所在，越在意越要放平心态经营",
}

BRIGHTNESS_PROFILE = {
    "庙": "入庙，星性发挥得最完整",
    "旺": "旺地，发挥顺手有力",
    "得": "得地，发挥得出来",
    "利": "利益之地，还算顺",
    "平": "平和，表现中规中矩",
    "不": "不得地，发挥起来有点别扭",
    "陷": "落陷，特质还在但要多花力气，宜扬长避短",
}


def calculate_ziwei(gender: str, calendar: str, birth_date: str, birth_time: str,
                    is_leap_month: bool = False, today: date | None = None) -> dict:
    if gender not in ("male", "female"):
        raise ValueError("性别须为 male 或 female")
    if calendar not in ("solar", "lunar"):
        raise ValueError("历法须为 solar 或 lunar")
    try:
        iy, im, iday = (int(x) for x in birth_date.split("-"))
        hh, mm = (int(x) for x in birth_time.split(":"))
    except (ValueError, AttributeError) as exc:
        raise ValueError("出生日期或时间格式不正确") from exc
    if not (0 <= hh <= 23 and 0 <= mm <= 59):
        raise ValueError("出生时间不正确")

    if calendar == "lunar":
        solar = lunar_to_solar(iy, im, iday, is_leap_month)
    else:
        solar = date(iy, im, iday)
    # 晚子时按次日子时排盘
    late_zi = hh >= 23
    chart_solar = solar + timedelta(days=1) if late_zi else solar
    lunar_year, lunar_month, lunar_day, lunar_leap = solar_to_lunar(chart_solar)
    hour_branch = 0 if late_zi else ((hh + 1) // 2) % 12

    # 闰月处理：十五（含）前按本月，十六日起按下月
    effective_month = lunar_month
    effective_year = lunar_year
    leap_note = None
    if lunar_leap:
        if lunar_day > 15:
            effective_month = lunar_month + 1
            if effective_month > 12:
                effective_month = 1
                effective_year += 1
            leap_note = "闰月十六日后出生，按下月排盘"
        else:
            leap_note = "闰月十五日前出生，按本月排盘"

    year_stem_index = (effective_year - 4) % 10
    year_branch_index = (effective_year - 4) % 12
    year_stem = STEMS[year_stem_index]
    year_ganzhi = year_stem + BRANCHES[year_branch_index]

    ming_branch = (2 + (effective_month - 1) - hour_branch) % 12
    shen_branch = (2 + (effective_month - 1) + hour_branch) % 12

    # 五虎遁：寅宫宫干
    yin_stem_index = (year_stem_index % 5) * 2 + 2
    palace_stem = {b: (yin_stem_index + ((b - 2) % 12)) % 10 for b in range(12)}
    ming_stem_index = palace_stem[ming_branch]
    element = _nayin_element(ming_stem_index, ming_branch)
    bureau_name, bureau_number = BUREAU[element]

    zw = ziwei_branch(lunar_day, bureau_number)
    tf = (4 - zw) % 12
    major_at: dict[int, list[str]] = {b: [] for b in range(12)}
    for name, offset in [("紫微", 0), ("天机", -1), ("太阳", -3), ("武曲", -4), ("天同", -5), ("廉贞", -8)]:
        major_at[(zw + offset) % 12].append(name)
    for name, offset in [("天府", 0), ("太阴", 1), ("贪狼", 2), ("巨门", 3), ("天相", 4),
                         ("天梁", 5), ("七杀", 6), ("破军", 10)]:
        major_at[(tf + offset) % 12].append(name)

    minor_at: dict[int, list[str]] = {b: [] for b in range(12)}
    def put(name: str, branch: int) -> None:
        minor_at[branch % 12].append(name)
    put("左辅", 4 + effective_month - 1)
    put("右弼", 10 - (effective_month - 1))
    put("文昌", 10 - hour_branch)
    put("文曲", 4 + hour_branch)
    kui, yue = KUI_YUE[year_stem_index]
    put("天魁", kui)
    put("天钺", yue)
    lucun = LUCUN[year_stem_index]
    put("禄存", lucun)
    put("擎羊", lucun + 1)
    put("陀罗", lucun - 1)
    huo, ling = HUO_LING[year_branch_index]
    put("火星", huo + hour_branch)
    put("铃星", ling + hour_branch)
    put("地空", 11 - hour_branch)
    put("地劫", 11 + hour_branch)
    put("天马", TIANMA[year_branch_index])

    sihua_of_star = {star: SIHUA_NAMES[i] for i, star in enumerate(SIHUA[year_stem])}

    # 大限：阳男阴女顺行（宫支递增），阴男阳女逆行
    yang_year = year_stem_index % 2 == 0
    forward = (yang_year and gender == "male") or (not yang_year and gender == "female")
    today = today or date.today()
    age_xu = today.year - solar.year + 1

    palaces = []
    for order, name in enumerate(PALACE_NAMES):
        branch = (ming_branch - order) % 12
        step = (branch - ming_branch) % 12 if forward else (ming_branch - branch) % 12
        age_start = bureau_number + step * 10
        age_end = age_start + 9
        majors = [{
            "name": s,
            "brightness": BRIGHTNESS[s][branch],
            "sihua": sihua_of_star.get(s),
        } for s in major_at[branch]]
        minors = [{"name": s, "sihua": sihua_of_star.get(s)} for s in minor_at[branch]]
        palaces.append({
            "name": name,
            "order": order,
            "branch": BRANCHES[branch],
            "branch_index": branch,
            "stem": STEMS[palace_stem[branch]],
            "ganzhi": STEMS[palace_stem[branch]] + BRANCHES[branch],
            "is_ming": branch == ming_branch,
            "is_shen": branch == shen_branch,
            "major_stars": majors,
            "minor_stars": minors,
            "decade": {
                "age_start": age_start,
                "age_end": age_end,
                "current": age_start <= age_xu <= age_end,
            },
        })

    by_name = {p["name"]: p for p in palaces}
    for p in palaces:
        opposite = palaces[(p["order"] + 6) % 12]
        p["opposite_name"] = opposite["name"]
        p["interpretation"] = _palace_interpretation(p, opposite)

    sihua_list = []
    for i, star in enumerate(SIHUA[year_stem]):
        palace = next(p for p in palaces
                      if any(s["name"] == star for s in p["major_stars"] + p["minor_stars"]))
        sihua_list.append({
            "type": SIHUA_NAMES[i],
            "star": star,
            "palace": palace["name"],
            "branch": palace["branch"],
            "interpretation": f"{star}化{SIHUA_NAMES[i]}入{palace['name']}：{SIHUA_PROFILE[SIHUA_NAMES[i]]}。",
        })

    ming = by_name["命宫"]
    current_decade = next((p for p in palaces if p["decade"]["current"]), None)
    # 节气四柱（与鬼谷子一致，仅作参考展示）
    pillars = calculate_guiguzi(gender, calendar, birth_date, birth_time, is_leap_month)["pillars"]

    return {
        "gender": gender,
        "calendar": calendar,
        "solar_date": solar.isoformat(),
        "lunar_date": {
            "year": lunar_year, "month": lunar_month, "day": lunar_day,
            "is_leap": lunar_leap, "effective_month": effective_month,
            "leap_note": leap_note,
        },
        "birth_time": f"{hh:02d}:{mm:02d}",
        "hour_branch": BRANCHES[hour_branch],
        "late_zi": late_zi,
        "year_ganzhi": year_ganzhi,
        "pillars": {k: v["text"] for k, v in pillars.items()},
        "ming_branch": BRANCHES[ming_branch],
        "ming_ganzhi": ming["ganzhi"],
        "shen_branch": BRANCHES[shen_branch],
        "shen_palace": next(p["name"] for p in palaces if p["is_shen"]),
        "bureau": bureau_name,
        "bureau_number": bureau_number,
        "ziwei_branch": BRANCHES[zw],
        "soul_star": SOUL_STAR[ming_branch],
        "body_star": BODY_STAR[year_branch_index],
        "age_xu": age_xu,
        "decade_forward": forward,
        "current_decade": None if current_decade is None else {
            "palace": current_decade["name"],
            "age_start": current_decade["decade"]["age_start"],
            "age_end": current_decade["decade"]["age_end"],
            "interpretation": _decade_interpretation(current_decade),
        },
        "palaces": palaces,
        "sihua": sihua_list,
        "summary": _summary(ming, by_name, bureau_name),
        "notes": [
            "三合派口径：年干支以农历正月初一为界，四化用通行表（戊、庚、壬年个别流派有异文）。",
            "闰月十五（含）前按本月、十六日起按下月；晚子时（23:00 后）按次日子时排盘。",
            "未做真太阳时校正，按北京时间钟表时间；出生地经度差大或临近时辰交界时请对照相邻时辰。",
            "传统命理文化参考，不构成人生、医疗或投资决策依据。",
        ],
    }


def _star_sentence(star: dict) -> str:
    title, profile = STAR_PROFILE[star["name"]]
    text = f"{star['name']}（{title}，{BRIGHTNESS_PROFILE[star['brightness']]}）：{profile}"
    if star.get("sihua"):
        text += f"又逢生年化{star['sihua']}，{SIHUA_PROFILE[star['sihua']]}。"
    return text


def _palace_interpretation(palace: dict, opposite: dict) -> str:
    parts = [f"{palace['name']}坐{palace['ganzhi']}，{PALACE_PROFILE[palace['name']]}。"]
    if palace["major_stars"]:
        parts.extend(_star_sentence(s) for s in palace["major_stars"])
    elif opposite["major_stars"]:
        borrowed = "、".join(s["name"] for s in opposite["major_stars"])
        parts.append(f"本宫无主星，借对宫{opposite['name']}的{borrowed}来看，力量打个折扣，"
                     f"这一块更受环境与他人影响，宜主动经营。")
        parts.extend(_star_sentence(s) for s in opposite["major_stars"])
    else:
        parts.append("本宫与对宫皆无主星，这一块存在感偏弱，看辅星与四化定调。")
    aux = [f"{s['name']}：{AUX_PROFILE[s['name']]}" for s in palace["minor_stars"]]
    aux += [f"{s['name']}化{s['sihua']}，{SIHUA_PROFILE[s['sihua']]}"
            for s in palace["minor_stars"] if s.get("sihua")]
    if aux:
        parts.append("辅星方面，" + "；".join(aux) + "。")
    if palace["is_shen"]:
        parts.append("身宫落此宫，中年以后这一块会越来越成为生活重心。")
    return "".join(parts)


def _decade_interpretation(palace: dict) -> str:
    stars = "、".join(s["name"] for s in palace["major_stars"]) or "无主星（借对宫）"
    return (f"当前大限在{palace['name']}（{palace['decade']['age_start']}–{palace['decade']['age_end']} 虚岁），"
            f"这十年的人生主题偏向{PALACE_PROFILE[palace['name']].replace('看', '', 1)}，"
            f"宫中主星{stars}定调。顺势把精力投在这一块，事半功倍；逆势硬拗的领域先放一放。")


def _summary(ming: dict, by_name: dict, bureau_name: str) -> str:
    if ming["major_stars"]:
        names = "、".join(s["name"] for s in ming["major_stars"])
        lead = f"命宫{ming['ganzhi']}，{bureau_name}，主星{names}坐命。"
        body = "".join(_star_sentence(s) for s in ming["major_stars"])
    else:
        opposite = by_name[ming["opposite_name"]]
        names = "、".join(s["name"] for s in opposite["major_stars"])
        lead = f"命宫{ming['ganzhi']}，{bureau_name}，命宫无主星，借对宫迁移的{names}定格局——"
        lead += "这类命格可塑性强，环境与际遇对人的塑造大，越主动选择圈子与城市越占便宜。"
        body = "".join(_star_sentence(s) for s in opposite["major_stars"])
    guan = by_name["官禄"]["major_stars"]
    cai = by_name["财帛"]["major_stars"]
    tail = ""
    if guan:
        tail += f"事业看官禄宫{'、'.join(s['name'] for s in guan)}，"
    if cai:
        tail += f"财运看财帛宫{'、'.join(s['name'] for s in cai)}，"
    if tail:
        tail = tail.rstrip("，") + "，点开对应宫位有详细解读。"
    return lead + body + tail
