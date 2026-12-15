"""子平八字排盘引擎，与前端 apps/web/src/services/bazi.ts 保持一致。

口径：年柱以立春为界，月柱以节气为界，日柱干支（锚点 2000-01-01 戊午），
时柱五鼠遁；晚子时（23:00 后）不换日，与鬼谷子引擎一致。
日主强弱为透明评分简化模型（得令/得地/得势），仅供参考。
"""
from __future__ import annotations

from datetime import date, datetime

from ziwei_api.core.guiguzi import (
    BRANCHES,
    ELEMENTS,
    STEMS,
    STEM_ELEMENT,
    _all_jie_around,
    _jie_datetimes,
    lunar_to_solar,
    solar_to_lunar,
    ten_god,
)

# 地支藏干：[本气, 中气, 余气]（天干序号）
HIDDEN = [
    [9],          # 子 癸
    [5, 9, 7],    # 丑 己癸辛
    [0, 2, 4],    # 寅 甲丙戊
    [1],          # 卯 乙
    [4, 1, 9],    # 辰 戊乙癸
    [2, 6, 4],    # 巳 丙庚戊
    [3, 5],       # 午 丁己
    [5, 3, 1],    # 未 己丁乙
    [6, 8, 4],    # 申 庚壬戊
    [7],          # 酉 辛
    [4, 7, 3],    # 戌 戊辛丁
    [8, 0],       # 亥 壬甲
]
HIDDEN_WEIGHT = [1.0, 0.5, 0.3]
HIDDEN_ROLE = ["本气", "中气", "余气"]

NAYIN = [
    "海中金", "炉中火", "大林木", "路旁土", "剑锋金", "山头火", "涧下水", "城头土",
    "白蜡金", "杨柳木", "泉中水", "屋上土", "霹雳火", "松柏木", "长流水", "沙中金",
    "山下火", "平地木", "壁上土", "金箔金", "覆灯火", "天河水", "大驿土", "钗钏金",
    "桑柘木", "大溪水", "沙中土", "天上火", "石榴木", "大海水",
]

# 日干禄位 / 羊刃位（地支序号）
LU_BRANCH = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]
YANGREN_BRANCH = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11]
# 天乙贵人（日干查地支）
TIANYI = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]]
# 文昌（日干查地支）
WENCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3]
# 三合局神煞：以年支/日支所属三合局查
_SANHE = {8: 0, 0: 0, 4: 0, 2: 1, 6: 1, 10: 1, 5: 2, 9: 2, 1: 2, 11: 3, 3: 3, 7: 3}
TAOHUA = [9, 3, 6, 0]    # 申子辰→酉 寅午戌→卯 巳酉丑→午 亥卯未→子
YIMA = [2, 8, 11, 5]     # 申子辰→寅 寅午戌→申 巳酉丑→亥 亥卯未→巳
HUAGAI = [4, 10, 1, 7]   # 申子辰→辰 寅午戌→戌 巳酉丑→丑 亥卯未→未

PILLAR_NAMES = ["year", "month", "day", "hour"]
PILLAR_LABELS = {"year": "年柱", "month": "月柱", "day": "日柱", "hour": "时柱"}

DAY_MASTER_TEXT = {
    "甲": "甲木如参天大树，正直向上、目标感强，做事讲原则与担当，天生带一点领袖气质；缺点是认死理、不够圆融，硬碰硬容易折损。",
    "乙": "乙木如花草藤蔓，柔韧细腻、善于借势与适应环境，人缘与审美往往不错；缺点是容易依赖与摇摆，关键时刻需要自己拿主意。",
    "丙": "丙火如太阳，热情坦荡、感染力强，做事风风火火、藏不住心事；缺点是耐心不足、情绪来得快，细水长流的功夫要刻意练。",
    "丁": "丁火如灯烛，温和专注、洞察细腻，适合深耕一门手艺或学问；缺点是心思重、容易内耗，想法多而表达少。",
    "戊": "戊土如高山厚土，稳重可靠、包容能扛，是别人愿意托付事情的类型；缺点是行动偏慢、固执守成，变化面前容易迟疑。",
    "己": "己土如田园之土，温厚务实、善于经营与滋养，做事一步一个脚印；缺点是容易操心过度、边界感弱，把别人的事也扛在身上。",
    "庚": "庚金如刀剑矿石，刚毅果断、重义气、执行力强，认准目标一路推进；缺点是性子直、锋芒太露，言语容易伤人而不自知。",
    "辛": "辛金如珠玉首饰，精致敏锐、重体面与品质，审美与细节感出众；缺点是自尊心强、容易计较得失，受不得委屈。",
    "壬": "壬水如江河大海，聪明流动、见识广、适应力强，点子多、路子活；缺点是定力不足、兴趣易转移，需要把才华收束到一处。",
    "癸": "癸水如雨露泉水，细腻敏感、直觉强、善于体察人心，适合幕后策划与专业深耕；缺点是情绪起伏、容易多思多虑、行动偏保守。",
}

TEN_GOD_GROUP = {
    "比肩": "比劫", "劫财": "比劫", "食神": "食伤", "伤官": "食伤",
    "偏财": "财星", "正财": "财星", "七杀": "官杀", "正官": "官杀",
    "偏印": "印星", "正印": "印星",
}

ELEMENT_ORGAN = {"木": "肝胆、筋骨与眼睛", "火": "心脏、血液循环与睡眠", "土": "脾胃与消化系统",
                 "金": "肺、呼吸道与皮肤", "水": "肾、泌尿系统与腰膝"}


def _pillar_index(stem_index: int, branch_index: int) -> int:
    for i in range(60):
        if i % 10 == stem_index and i % 12 == branch_index:
            return i
    raise ValueError("干支组合不存在")


def _relation(day_element: str, other: str) -> str:
    """五行关系：同我/生我/我生/我克/克我。"""
    d, o = ELEMENTS.index(day_element), ELEMENTS.index(other)
    if d == o:
        return "同我"
    if (d + 4) % 5 == o:
        return "生我"
    if (d + 1) % 5 == o:
        return "我生"
    if (d + 2) % 5 == o:
        return "我克"
    return "克我"


def _four_pillars(solar: date, hour: int, minute: int):
    dt = datetime(solar.year, solar.month, solar.day, hour, minute)
    lichun = next(t for t, b in _jie_datetimes(solar.year) if b == 2)
    ganzhi_year = solar.year if dt >= lichun else solar.year - 1
    year = ((ganzhi_year - 4) % 10, (ganzhi_year - 4) % 12)
    prev_jie_time, month_branch = max(
        ((t, b) for t, b in _all_jie_around(dt) if t <= dt), key=lambda x: x[0])
    month_stem = (year[0] * 2 + 2 + ((month_branch - 2) % 12)) % 10
    month = (month_stem, month_branch)
    day_index = (54 + (solar - date(2000, 1, 1)).days) % 60
    day = (day_index % 10, day_index % 12)
    hour_branch = ((hour + 1) // 2) % 12
    hour_p = ((day[0] * 2 + hour_branch) % 10, hour_branch)
    return dt, {"year": year, "month": month, "day": day, "hour": hour_p}


def _strength(pillars: dict) -> dict:
    day_stem = pillars["day"][0]
    day_element = STEM_ELEMENT[day_stem]
    # 得令：月支本气与日主关系，满分 40
    month_main = HIDDEN[pillars["month"][1]][0]
    rel = _relation(day_element, STEM_ELEMENT[month_main])
    de_ling = {"同我": 40, "生我": 32, "我生": 18, "我克": 12, "克我": 5}[rel]
    # 得地：四支藏干根气，满分 35（同我全分，生我半分）
    root = 0.0
    root_detail = []
    for name in PILLAR_NAMES:
        branch = pillars[name][1]
        best = 0.0
        for pos, hs in enumerate(HIDDEN[branch]):
            r = _relation(day_element, STEM_ELEMENT[hs])
            base = [10, 6, 3][pos] if len(HIDDEN[branch]) > 1 else 10
            score = base if r == "同我" else base / 2 if r == "生我" else 0
            best = max(best, score)
        root += best
        if best > 0:
            root_detail.append(f"{PILLAR_LABELS[name]}{BRANCHES[branch]}")
    de_di = min(35.0, root)
    # 得势：年月时三干帮扶，满分 25
    shi = 0.0
    for name in ("year", "month", "hour"):
        r = _relation(day_element, STEM_ELEMENT[pillars[name][0]])
        shi += 8 if r == "同我" else 6 if r == "生我" else 0
    de_shi = min(25.0, shi)
    total = round(de_ling + de_di + de_shi)
    level = "身强" if total >= 55 else "身弱" if total <= 40 else "中和"
    return {
        "score": total, "level": level,
        "de_ling": de_ling, "de_di": round(de_di), "de_shi": round(de_shi),
        "month_relation": rel, "root_pillars": root_detail,
        "note": "得令40分（月令本气）+得地35分（地支根气）+得势25分（天干帮扶）的透明评分简化模型，未计合冲刑害与格局成败，仅供参考。",
    }


def _favorable(pillars: dict, strength: dict) -> dict:
    day_element = STEM_ELEMENT[pillars["day"][0]]
    ei = ELEMENTS.index(day_element)
    yin, bijie = ELEMENTS[(ei + 4) % 5], day_element
    shishang, cai, guansha = ELEMENTS[(ei + 1) % 5], ELEMENTS[(ei + 2) % 5], ELEMENTS[(ei + 3) % 5]
    month_branch = pillars["month"][1]
    # 调候：冬月喜火、夏月喜水、燥土月喜水润、湿土月喜火暖
    tiaohou = None
    if month_branch in (11, 0, 1):
        tiaohou = "火"
    elif month_branch in (5, 6, 7):
        tiaohou = "水"
    elif month_branch in (7, 10):
        tiaohou = "水"
    elif month_branch in (1, 4):
        tiaohou = "火"
    if strength["level"] == "身强":
        fav, unfav = [shishang, guansha, cai], [yin, bijie]
        reason = "日主偏强，喜泄（食伤）、克（官杀）、耗（财星）来疏通平衡，忌再生扶。"
    elif strength["level"] == "身弱":
        fav, unfav = [yin, bijie], [guansha, cai, shishang]
        reason = "日主偏弱，喜生（印星）、扶（比劫）来帮身，忌再被克、耗、泄。"
    else:
        fav, unfav = ([tiaohou] if tiaohou else [shishang]), [guansha]
        reason = "日主中和，以调候与流通为先，不宜大起大落的生克。"
    if tiaohou and tiaohou not in fav:
        fav = fav + [tiaohou]
        reason += f"生于{BRANCHES[month_branch]}月，另需{tiaohou}来调候寒暖燥湿。"
    elif tiaohou:
        reason += f"且生于{BRANCHES[month_branch]}月，{tiaohou}兼作调候。"
    return {"favorable": fav, "unfavorable": unfav, "tiaohou": tiaohou, "reason": reason,
            "note": "喜忌按强弱扶抑加调候的通行取法，流派之间（格局派、调候派等）结论可能不同，仅供参考。"}


def _pattern(pillars: dict) -> dict:
    day_stem = pillars["day"][0]
    month_branch = pillars["month"][1]
    if month_branch == LU_BRANCH[day_stem]:
        return {"name": "建禄格", "basis": f"月令{BRANCHES[month_branch]}为日主{STEMS[day_stem]}之禄位",
                "text": "建禄格主自立自强、靠自身能力立业，不喜依赖他人；宜取财官食伤为用，把旺气疏导到事业与收入上，忌比劫争财、合伙分利不清。"}
    if month_branch == YANGREN_BRANCH[day_stem]:
        return {"name": "羊刃格", "basis": f"月令{BRANCHES[month_branch]}为日主{STEMS[day_stem]}之羊刃",
                "text": "羊刃格气势刚烈、行动力与竞争力强，适合竞争性、开拓性领域；宜以官杀制刃、食伤泄秀，忌冲动行事与硬碰硬，凡事留三分余地。"}
    visible = {pillars[n][0] for n in ("year", "month", "hour")}
    chosen, through = None, False
    for hs in HIDDEN[month_branch]:
        if hs in visible:
            chosen, through = hs, True
            break
    if chosen is None:
        chosen = HIDDEN[month_branch][0]
    god = ten_god(STEMS[day_stem], STEMS[chosen])
    if god in ("比肩", "劫财"):
        name = "月劫格" if god == "劫财" else "建禄格"
    else:
        name = f"{god}格"
    texts = {
        "正官": "正官格重规矩、名誉与秩序，适合体制、管理和专业资质路线；官星清纯不杂则仕途与口碑俱佳，忌伤官见官与官杀混杂。",
        "七杀": "七杀格有魄力与危机意识，适合竞争、开拓、军警医法等高压领域；关键在有制化（食神制杀或印星化杀），无制则压力反噬。",
        "正财": "正财格务实守成、重视稳定收入与家庭责任，适合经营、财务与实体行业；忌比劫夺财，合伙与借贷须立规矩。",
        "偏财": "偏财格人缘活络、善于把握机会与资源整合，适合商业、销售与投资型收入；忌贪多冒进，财来财去更要落袋为安。",
        "食神": "食神格温和有福、才华与口福兼备，适合创作、餐饮、教育与技术输出；食神生财则才华能变现，忌枭神夺食、多思少行。",
        "伤官": "伤官格聪明锋芒、表现欲与创新力强，适合靠才华与名气吃饭；宜伤官生财或配印收锋，忌恃才傲物、与规则硬撞。",
        "正印": "正印格重学识、名誉与贵人缘，适合学术、教育、文化与体制内发展；印旺则安稳但易依赖与保守，宜以财星或食伤激活行动力。",
        "偏印": "偏印格思维独特、悟性高，适合偏门专业、研究、技术与玄学艺术；忌孤僻多疑、想多做少，落地能力是成败关键。",
        "月劫": "月劫格比劫当令，自我意识与竞争心强，适合独立创业或专业立身；忌合伙分财与冲动投资，宜取官杀约束、食伤生财。",
        "建禄": "建禄格主自立自强，宜取财官食伤为用。",
    }
    return {"name": name,
            "basis": f"月令{BRANCHES[month_branch]}藏{STEMS[chosen]}为{god}{'，透出天干' if through else '，未透干取本气'}",
            "text": texts.get(god, texts.get(name.replace('格', ''), ""))}


def _shensha(pillars: dict) -> list[dict]:
    day_stem = pillars["day"][0]
    branches = {name: pillars[name][1] for name in PILLAR_NAMES}

    def hits(targets):
        return [PILLAR_LABELS[n] for n in PILLAR_NAMES if branches[n] in targets]

    sanhe_targets = lambda table: {table[_SANHE[branches["year"]]], table[_SANHE[branches["day"]]]}
    items = [
        ("天乙贵人", hits(TIANYI[day_stem]), "逢凶化吉、易得贵人提携，遇事有人帮衬。"),
        ("文昌", hits([WENCHANG[day_stem]]), "主聪明好学、文书考试与表达才华。"),
        ("桃花", hits(sanhe_targets(TAOHUA)), "主异性缘与人缘魅力，也主情感丰富，宜善用分寸。"),
        ("驿马", hits(sanhe_targets(YIMA)), "主走动迁移、外出发展，动中求财求机会。"),
        ("华盖", hits(sanhe_targets(HUAGAI)), "主才华孤高、喜钻研与精神世界，适合专业与艺术。"),
        ("禄神", hits([LU_BRANCH[day_stem]]), "主衣禄与正财根基，靠自身能力得食禄。"),
        ("羊刃", hits([YANGREN_BRANCH[day_stem]]), "主刚烈果决与竞争力，宜以规则与目标约束锋芒。"),
    ]
    return [{"name": n, "pillars": p, "text": t} for n, p, t in items if p]


def _interpretations(pillars, strength, favorable, pattern, elements, gender):
    day_stem = STEMS[pillars["day"][0]]
    day_element = STEM_ELEMENT[pillars["day"][0]]
    month_branch = BRANCHES[pillars["month"][1]]
    # 十神分布（天干三柱 + 藏干本气）
    gods = [ten_god(day_stem, STEMS[pillars[n][0]]) for n in ("year", "month", "hour")]
    gods += [ten_god(day_stem, STEMS[HIDDEN[pillars[n][1]][0]]) for n in PILLAR_NAMES]
    groups = {}
    for g in gods:
        groups[TEN_GOD_GROUP[g]] = groups.get(TEN_GOD_GROUP[g], 0) + 1
    fav = "、".join(favorable["favorable"])

    summary = (
        f"日主{day_stem}{day_element}，生于{month_branch}月，{DAY_MASTER_TEXT[day_stem]}"
        f"强弱评分{strength['score']}分，属{strength['level']}：得令{strength['de_ling']}分、得地{strength['de_di']}分、得势{strength['de_shi']}分。"
        f"格局取{pattern['name']}（{pattern['basis']}）。一生用神方向在{fav}，"
        f"{'把旺气用在输出、目标与收入上，越动越有' if strength['level'] == '身强' else '先借平台、贵人与积累把根基扎稳，再图扩张' if strength['level'] == '身弱' else '顺势流通、寒暖调和，稳中求进'}，"
        f"这是这张盘最值得记住的一句话。"
    )

    cai, guan, shi, yin = groups.get("财星", 0), groups.get("官杀", 0), groups.get("食伤", 0), groups.get("印星", 0)
    career_parts = []
    if guan >= 2:
        career_parts.append("官杀有力，责任感与目标感强，适合有规则、有晋升通道的组织或专业资质路线，压力往往也是上升的台阶")
    if shi >= 2:
        career_parts.append("食伤旺，靠才华、表达与产品吃饭的命，适合创作、技术输出、咨询与内容型工作，作品即名片")
    if cai >= 2:
        career_parts.append("财星显露，对钱与机会敏感，适合经营、销售与资源整合，正财偏财都有路子，但要防贪多与合伙纠纷")
    if yin >= 2:
        career_parts.append("印星护身，贵人缘与学习力是底牌，适合学术、教育、文化或背靠大平台发展，资历越老越吃香")
    if not career_parts:
        career_parts.append("十神分布相对均衡，不靠单一标签吃饭，适合在专业深度与综合能力之间找平衡点，选对行业比拼命更重要")
    career = "；".join(career_parts) + f"。财运上喜{fav}之气：顺着喜用五行选行业、方位与合作伙伴，往往事半功倍；忌神年份与大运则宜守不宜攻、现金为王。"

    spouse_gods = ("正财", "偏财") if gender == "male" else ("正官", "七杀")
    spouse_count = sum(1 for g in gods if g in spouse_gods)
    palace_god = ten_god(day_stem, STEMS[HIDDEN[pillars["day"][1]][0]])
    spouse_name = "财星（妻星）" if gender == "male" else "官杀（夫星）"
    if spouse_count == 0:
        love = f"盘中{spouse_name}不显，感情缘分往往来得不张扬，多在工作、学习或熟人圈子里慢慢生根，不宜把婚姻当任务赶进度。"
    elif spouse_count >= 3:
        love = f"盘中{spouse_name}偏旺，异性缘与感情机会不少，但选择多也容易心不定，认定一人、立好边界，感情质量反而更高。"
    else:
        love = f"盘中{spouse_name}适中，感情观相对务实，配偶多半是能一起过日子、互相托底的类型。"
    love += f"夫妻宫（日支{BRANCHES[pillars['day'][1]]}）坐{palace_god}，"
    love += {
        "比肩": "配偶性格独立、与自己像战友，宜分工明确、财务透明。",
        "劫财": "配偶个性强、主见足，家里大事多商量，忌硬碰硬。",
        "食神": "配偶温和体贴、重生活品质，家庭氛围偏温馨。",
        "伤官": "配偶聪明有才华但锋芒也足，欣赏与包容是相处关键。",
        "正财": "配偶务实顾家、理财观念强，是能一起攒家底的人。",
        "偏财": "配偶人缘好、路子活，家庭社交与机会都靠两人一起经营。",
        "正官": "配偶自律有责任感、重体面，婚姻多半稳定有序。",
        "七杀": "配偶强势果断、气场足，彼此尊重与留空间很重要。",
        "正印": "配偶温厚包容、像港湾，感情里被照顾感强。",
        "偏印": "配偶思维独特、精神世界丰富，灵魂共鸣比热闹更重要。",
    }[palace_god]

    counts = elements["counts"]
    max_e = max(counts, key=counts.get)
    min_e = min(counts, key=counts.get)
    health = (
        f"五行中{max_e}最旺、{min_e}最弱。传统上{max_e}过旺易累及{ELEMENT_ORGAN[max_e]}，"
        f"{min_e}偏弱则{ELEMENT_ORGAN[min_e]}需要多养护。"
        f"日主{strength['level']}之人，{'精力旺但容易透支与上火，运动泄秀、规律作息是关键' if strength['level'] == '身强' else '精力要省着用，睡眠、饮食与借力休息比硬扛重要' if strength['level'] == '身弱' else '底子相对均衡，怕的是长期熬夜与情绪积压'}。"
        "以上为传统五行对应说法，不构成医学建议，身体不适请就医。"
    )
    return {"summary": summary, "career": career, "love": love, "health": health}


def calculate_bazi(gender: str, calendar: str, birth_date: str, birth_time: str,
                   is_leap_month: bool = False, today: date | None = None) -> dict:
    if gender not in ("male", "female"):
        raise ValueError("性别须为 male 或 female")
    if calendar not in ("solar", "lunar"):
        raise ValueError("历法须为 solar 或 lunar")
    try:
        iy, im, iday = (int(x) for x in birth_date.split("-"))
        hh, mm = (int(x) for x in birth_time.split(":"))
    except Exception as exc:
        raise ValueError("日期或时间格式不正确") from exc
    if not (0 <= hh <= 23 and 0 <= mm <= 59):
        raise ValueError("出生时间超出范围")
    if calendar == "lunar":
        solar = lunar_to_solar(iy, im, iday, is_leap_month)
        lunar = {"year": iy, "month": im, "day": iday, "is_leap": bool(is_leap_month)}
    else:
        solar = date(iy, im, iday)
        ly, lm, ld, leap = solar_to_lunar(solar)
        lunar = {"year": ly, "month": lm, "day": ld, "is_leap": leap}
    today = today or date.today()
    dt, pillars = _four_pillars(solar, hh, mm)
    day_stem = pillars["day"][0]

    pillar_out = {}
    for name in PILLAR_NAMES:
        si, bi = pillars[name]
        idx = _pillar_index(si, bi)
        xun_start_branch = (bi - (idx % 10)) % 12
        kong = [BRANCHES[(xun_start_branch - 2) % 12], BRANCHES[(xun_start_branch - 1) % 12]]
        pillar_out[name] = {
            "text": STEMS[si] + BRANCHES[bi], "stem": STEMS[si], "branch": BRANCHES[bi],
            "stem_element": STEM_ELEMENT[si],
            "ten_god": "日主" if name == "day" else ten_god(STEMS[day_stem], STEMS[si]),
            "hidden": [{"stem": STEMS[h], "element": STEM_ELEMENT[h],
                        "ten_god": ten_god(STEMS[day_stem], STEMS[h]),
                        "role": HIDDEN_ROLE[pos] if len(HIDDEN[bi]) > 1 else "本气"}
                       for pos, h in enumerate(HIDDEN[bi])],
            "nayin": NAYIN[idx // 2],
            "kong_wang": kong,
        }

    # 五行统计：天干各1，地支藏干本气1/中气0.5/余气0.3
    counts = {e: 0.0 for e in ELEMENTS}
    for name in PILLAR_NAMES:
        si, bi = pillars[name]
        counts[STEM_ELEMENT[si]] += 1
        for pos, h in enumerate(HIDDEN[bi]):
            counts[STEM_ELEMENT[h]] += HIDDEN_WEIGHT[pos] if len(HIDDEN[bi]) > 1 else 1.0
    total_w = sum(counts.values())
    elements = {
        "counts": {e: round(counts[e], 1) for e in ELEMENTS},
        "percent": {e: round(counts[e] / total_w * 100) for e in ELEMENTS},
        "note": "天干各计1，地支藏干本气1、中气0.5、余气0.3（独藏计1）。",
    }

    strength = _strength(pillars)
    favorable = _favorable(pillars, strength)
    pattern = _pattern(pillars)
    shensha = _shensha(pillars)

    # 大运
    year_stem = pillars["year"][0]
    forward = (year_stem % 2 == 0 and gender == "male") or (year_stem % 2 == 1 and gender == "female")
    jie = _all_jie_around(dt)
    target = min((t for t, _ in jie if t > dt), default=None) if forward else \
        max((t for t, _ in jie if t <= dt), default=None)
    days = abs((target - dt).total_seconds()) / 86400
    start_years_float = days / 3
    start_age_years = int(start_years_float)
    start_age_months = round((start_years_float - start_age_years) * 12)
    if start_age_months == 12:
        start_age_years, start_age_months = start_age_years + 1, 0
    month_idx = _pillar_index(*pillars["month"])
    age_now = (today - solar).days / 365.25
    cycles = []
    for k in range(10):
        idx = (month_idx + (k + 1) if forward else month_idx - (k + 1)) % 60
        si, bi = idx % 10, idx % 12
        god = ten_god(STEMS[day_stem], STEMS[si])
        age_start = start_years_float + k * 10
        stem_el, branch_el = STEM_ELEMENT[si], STEM_ELEMENT[HIDDEN[bi][0]]
        fav_hit = [e for e in (stem_el, branch_el) if e in favorable["favorable"]]
        unfav_hit = [e for e in (stem_el, branch_el) if e in favorable["unfavorable"]]
        if fav_hit and not unfav_hit:
            tone = "喜用得气，是适合主动进取、扩张与争取的十年"
        elif unfav_hit and not fav_hit:
            tone = "忌神当道，宜守成蓄势、控制风险，把根基打牢等待下个窗口"
        else:
            tone = "喜忌交杂，机会与压力并存，成败取决于选择与节奏"
        cycles.append({
            "pillar": STEMS[si] + BRANCHES[bi], "ten_god": god,
            "age_start": round(age_start, 1), "age_end": round(age_start + 10, 1),
            "year_start": solar.year + int(age_start), "year_end": solar.year + int(age_start + 10),
            "current": age_start <= age_now < age_start + 10,
            "interpretation": f"{STEMS[si]}{BRANCHES[bi]}运，天干{god}主事，{tone}。",
        })

    # 流年：当年起未来6年
    liunian = []
    for y in range(today.year, today.year + 6):
        idx = (y - 4) % 60
        si, bi = idx % 10, idx % 12
        god = ten_god(STEMS[day_stem], STEMS[si])
        el = STEM_ELEMENT[si]
        tag = "喜用" if el in favorable["favorable"] else "忌神" if el in favorable["unfavorable"] else "平"
        liunian.append({"year": y, "pillar": STEMS[si] + BRANCHES[bi], "ten_god": god,
                        "element": el, "tag": tag, "current": y == today.year})

    interp = _interpretations(pillars, strength, favorable, pattern, elements, gender)
    cur_cycle = next((c for c in cycles if c["current"]), None)
    cur_year = liunian[0]
    interp["current"] = (
        (f"当前行{cur_cycle['pillar']}大运（{cur_cycle['age_start']}–{cur_cycle['age_end']}岁），{cur_cycle['interpretation']}"
         if cur_cycle else f"尚未起运，{start_age_years}岁{start_age_months}个月起大运，少年阶段以家庭与学业积累为主。")
        + f"{cur_year['year']}年{cur_year['pillar']}流年，{cur_year['ten_god']}主事，属{cur_year['tag']}之气，"
        + ("适合主动争取与推进重要计划。" if cur_year["tag"] == "喜用"
           else "宜稳扎稳打、避免重大冒险与冲动决策。" if cur_year["tag"] == "忌神"
           else "节奏平稳，按计划推进即可。")
    )

    return {
        "gender": gender, "calendar": calendar,
        "solar_date": solar.isoformat(), "lunar_date": lunar,
        "birth_time": f"{hh:02d}:{mm:02d}",
        "late_zi": hh == 23,
        "pillars": pillar_out,
        "day_master": STEMS[day_stem], "day_element": STEM_ELEMENT[day_stem],
        "elements": elements, "strength": strength, "favorable": favorable,
        "pattern": pattern, "shensha": shensha,
        "dayun": {
            "forward": forward,
            "start_age_years": start_age_years, "start_age_months": start_age_months,
            "start_age": round(start_years_float, 1),
            "start_year": solar.year + start_age_years,
            "cycles": cycles,
        },
        "liunian": liunian,
        "interpretation": interp,
        "notes": [
            "年柱以立春为界、月柱以节气为界（子平法通行口径），与紫微斗数以正月初一分年不同。",
            "晚子时（23:00后）不换日，与本站鬼谷子推算口径一致；若按换日派，时柱与日柱会不同。",
            "未做真太阳时校正，出生时间临近时辰交界请对照相邻时辰。",
            "强弱评分为透明简化模型，格局与喜忌为通行取法，流派之间结论可能不同。",
        ],
    }
