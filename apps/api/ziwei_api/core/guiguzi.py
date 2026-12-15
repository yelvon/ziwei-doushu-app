from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import lru_cache
from pathlib import Path

STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"]
BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]
STEM_ELEMENT = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"]
BRANCH_ELEMENT = ["水", "土", "木", "木", "土", "火", "火", "土", "金", "金", "土", "水"]
ELEMENTS = ["木", "火", "土", "金", "水"]
# 日柱锚点：1994-05-25 为辛亥日（六十甲子序号 47，甲子=0）
_DAY_ANCHOR = date(1994, 5, 25)
_DAY_ANCHOR_INDEX = 47


def _data_dir() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        candidate = parent / "data" / "guiguzi"
        if (candidate / "calendar.json").exists():
            return candidate
    raise FileNotFoundError("data/guiguzi/calendar.json not found")


@lru_cache(maxsize=1)
def _calendar() -> dict:
    return json.loads((_data_dir() / "calendar.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def _dataset() -> dict[str, dict]:
    path = _data_dir() / "liangtouqian.json"
    if not path.exists():
        return {}
    entries = json.loads(path.read_text(encoding="utf-8"))
    return {entry["key"]: entry for entry in entries}


def lunar_to_solar(year: int, month: int, day: int, is_leap: bool = False) -> date:
    info = _calendar()["lunar"].get(str(year))
    if info is None:
        raise ValueError(f"农历年份超出支持范围（1900-2100）：{year}")
    offset = 0
    for m, leap, days in info["months"]:
        if m == month and bool(leap) == is_leap:
            if not 1 <= day <= days:
                raise ValueError(f"农历{year}年{'闰' if is_leap else ''}{month}月只有{days}天")
            return date.fromisoformat(info["new_year"]) + timedelta(days=offset + day - 1)
        offset += days
    raise ValueError(f"农历{year}年没有{'闰' if is_leap else ''}{month}月")


def solar_to_lunar(solar: date) -> tuple[int, int, int, bool]:
    lunar = _calendar()["lunar"]
    year = solar.year
    if solar < date.fromisoformat(lunar[str(year)]["new_year"]):
        year -= 1
    info = lunar[str(year)]
    offset = (solar - date.fromisoformat(info["new_year"])).days
    for m, leap, days in info["months"]:
        if offset < days:
            return year, m, offset + 1, bool(leap)
        offset -= days
    raise ValueError("日期超出农历表范围")


def _jie_datetimes(year: int) -> list[tuple[datetime, int]]:
    """某公历年内 12 个节的时刻与所开月支序号。"""
    result = []
    for month, day, hour, minute, branch in _calendar()["jie"].get(str(year), []):
        result.append((datetime(year, month, day, hour, minute), branch))
    return result


def _all_jie_around(dt: datetime) -> list[tuple[datetime, int]]:
    items: list[tuple[datetime, int]] = []
    for year in (dt.year - 1, dt.year, dt.year + 1):
        items.extend(_jie_datetimes(year))
    return sorted(items)


@dataclass(frozen=True)
class Pillar:
    stem: str
    branch: str

    @property
    def text(self) -> str:
        return self.stem + self.branch

    @property
    def stem_index(self) -> int:
        return STEMS.index(self.stem)

    @property
    def branch_index(self) -> int:
        return BRANCHES.index(self.branch)


def _pillar_from_index(index: int) -> Pillar:
    return Pillar(STEMS[index % 10], BRANCHES[index % 12])


def four_pillars(dt: datetime) -> dict[str, Pillar]:
    # 年柱以立春为界
    lichun = next(t for t, b in _jie_datetimes(dt.year) if b == 2)
    ganzhi_year = dt.year if dt >= lichun else dt.year - 1
    year = _pillar_from_index(ganzhi_year - 4)
    # 月柱以节为界
    prev_jie = [item for item in _all_jie_around(dt) if item[0] <= dt][-1]
    month_branch = prev_jie[1]
    month_stem = (year.stem_index * 2 + 2 + (month_branch - 2) % 12) % 10
    month = Pillar(STEMS[month_stem], BRANCHES[month_branch])
    # 日柱（晚子时 23 点后不换日，与前端一致）
    day_index = (_DAY_ANCHOR_INDEX + (dt.date() - _DAY_ANCHOR).days) % 60
    day = _pillar_from_index(day_index)
    # 时柱五鼠遁
    hour_branch = ((dt.hour + 1) // 2) % 12
    hour_stem = (day.stem_index * 2 + hour_branch) % 10
    hour = Pillar(STEMS[hour_stem], BRANCHES[hour_branch])
    return {"year": year, "month": month, "day": day, "hour": hour}


def ten_god(day_stem: str, other_stem: str) -> str:
    d, o = STEMS.index(day_stem), STEMS.index(other_stem)
    de, oe = STEM_ELEMENT[d], STEM_ELEMENT[o]
    same_polarity = (d % 2) == (o % 2)
    if de == oe:
        return "比肩" if same_polarity else "劫财"
    if ELEMENTS[(ELEMENTS.index(de) + 1) % 5] == oe:  # 我生
        return "食神" if same_polarity else "伤官"
    if ELEMENTS[(ELEMENTS.index(de) + 2) % 5] == oe:  # 我克
        return "偏财" if same_polarity else "正财"
    if ELEMENTS[(ELEMENTS.index(oe) + 2) % 5] == de:  # 克我
        return "七杀" if same_polarity else "正官"
    return "偏印" if same_polarity else "正印"  # 生我


def dayun(dt: datetime, gender: str, pillars: dict[str, Pillar], today: date | None = None) -> dict:
    today = today or date.today()
    year_stem_yang = pillars["year"].stem_index % 2 == 0
    forward = (year_stem_yang and gender == "male") or (not year_stem_yang and gender == "female")
    jie = _all_jie_around(dt)
    if forward:
        target = next(t for t, _ in jie if t > dt)
        days = (target - dt).total_seconds() / 86400
    else:
        target = [t for t, _ in jie if t <= dt][-1]
        days = (dt - target).total_seconds() / 86400
    start_age = days / 3.0
    month_index = next(i for i in range(60) if _pillar_from_index(i) == pillars["month"])
    current_age = (today - dt.date()).days / 365.25
    cycles = []
    for i in range(1, 9):
        pillar = _pillar_from_index(month_index + i if forward else month_index - i)
        age_start = start_age + (i - 1) * 10
        age_end = age_start + 10
        cycles.append({
            "pillar": pillar.text,
            "stem": pillar.stem,
            "branch": pillar.branch,
            "ten_god": ten_god(pillars["day"].stem, pillar.stem),
            "age_start": round(age_start, 1),
            "age_end": round(age_end, 1),
            "year_start": dt.year + int(age_start),
            "year_end": dt.year + int(age_end),
            "current": age_start <= current_age < age_end,
        })
    return {
        "forward": forward,
        "start_age": round(start_age, 1),
        "start_year": dt.year + int(start_age),
        "cycles": cycles,
    }


def _element_summary(pillars: dict[str, Pillar]) -> dict:
    counts = {e: 0 for e in ELEMENTS}
    for pillar in pillars.values():
        counts[STEM_ELEMENT[pillar.stem_index]] += 1
        counts[BRANCH_ELEMENT[pillar.branch_index]] += 1
    day_element = STEM_ELEMENT[pillars["day"].stem_index]
    idx = ELEMENTS.index(day_element)
    support = counts[day_element] + counts[ELEMENTS[(idx - 1) % 5]]
    weak = support <= 3
    favorable = [ELEMENTS[(idx - 1) % 5], day_element] if weak else [ELEMENTS[(idx + 1) % 5], ELEMENTS[(idx + 2) % 5]]
    unfavorable = [ELEMENTS[(idx + 2) % 5], ELEMENTS[(idx + 1) % 5]] if weak else [ELEMENTS[(idx - 1) % 5], day_element]
    return {
        "counts": counts,
        "day_master": pillars["day"].stem,
        "day_element": day_element,
        "strength": "偏弱" if weak else "偏旺",
        "favorable": favorable,
        "unfavorable": unfavorable,
    }


def calculate_guiguzi(
    gender: str,
    calendar: str,
    birth_date: str,
    birth_time: str,
    is_leap_month: bool = False,
    today: date | None = None,
) -> dict:
    if gender not in ("male", "female"):
        raise ValueError("gender 必须是 male 或 female")
    y, m, d = (int(part) for part in birth_date.split("-"))
    hh, mm = (int(part) for part in birth_time.split(":")[:2])
    if calendar == "lunar":
        solar = lunar_to_solar(y, m, d, is_leap_month)
        lunar = (y, m, d, is_leap_month)
    elif calendar == "solar":
        solar = date(y, m, d)
        lunar = solar_to_lunar(solar)
    else:
        raise ValueError("calendar 必须是 solar 或 lunar")
    dt = datetime(solar.year, solar.month, solar.day, hh, mm)
    pillars = four_pillars(dt)
    key = pillars["year"].stem + pillars["hour"].stem
    index = pillars["year"].stem_index * 10 + pillars["hour"].stem_index + 1
    entry = _dataset().get(key)
    hour_entry = None
    if entry:
        hour_entry = next((h for h in entry.get("hours", []) if h["pillar"] == pillars["hour"].text), None)
    return {
        "gender": gender,
        "calendar": calendar,
        "solar_date": solar.isoformat(),
        "lunar_date": {"year": lunar[0], "month": lunar[1], "day": lunar[2], "is_leap": lunar[3]},
        "birth_time": f"{hh:02d}:{mm:02d}",
        "pillars": {
            name: {
                "text": p.text,
                "stem": p.stem,
                "branch": p.branch,
                "ten_god": "日主" if name == "day" else ten_god(pillars["day"].stem, p.stem),
            }
            for name, p in pillars.items()
        },
        "liangtouqian": {
            "index": index,
            "key": key,
            "hexagram": entry.get("hexagram") if entry else None,
            "ge_name": entry.get("ge_name") if entry else None,
            "poem": entry.get("poem") if entry else None,
            "judgement": entry.get("judgement") if entry else None,
            "shuyun": entry.get("shuyun") if entry else None,
            "hour": hour_entry,
            "sections": entry.get("sections") if entry else None,
            "data_missing": entry is None,
        },
        "dayun": dayun(dt, gender, pillars, today=today),
        "elements": _element_summary(pillars),
    }
