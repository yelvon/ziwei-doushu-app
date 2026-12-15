"""袁天罡称骨算命引擎，与前端 apps/web/src/services/chenggu.ts 保持一致。

口径：年干支以农历正月初一换年；闰月上半月按本月、下半月按下一月；
23:00 后按次日子时。骨重表与称骨歌见 data/chenggu/chenggu.json，
来源与版本取舍见 data/chenggu/SOURCES.md。通行单本不分男女。
"""
from __future__ import annotations

import json
from datetime import date, timedelta
from pathlib import Path

from ziwei_api.core.guiguzi import BRANCHES, STEMS, lunar_to_solar, solar_to_lunar

_ROOT = Path(__file__).parents[4]
_DATA = json.loads((_ROOT / "data" / "chenggu" / "chenggu.json").read_text(encoding="utf-8"))
_INTERP_PATH = _ROOT / "data" / "chenggu" / "interpretations.json"
_INTERP = json.loads(_INTERP_PATH.read_text(encoding="utf-8")) if _INTERP_PATH.exists() else {}

MONTH_NAMES = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"]
DAY_NAMES = ["初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
             "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
             "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"]
_CN = "一二三四五六七八九"


def format_weight(qian: int) -> str:
    liang, rest = divmod(qian, 10)
    if liang and rest:
        return f"{_CN[liang - 1]}两{_CN[rest - 1]}钱"
    if liang:
        return f"{_CN[liang - 1]}两"
    return f"{_CN[rest - 1]}钱"


def _percentile(total: int) -> float:
    """全部年月日时组合等权下，骨重不超过 total 的占比（%）。"""
    below = count = 0
    for y in _DATA["year_weights"]:
        for m in _DATA["month_weights"]:
            for d in _DATA["day_weights"]:
                base = y + m + d
                for h in _DATA["hour_weights"]:
                    count += 1
                    if base + h <= total:
                        below += 1
    return round(below / count * 100, 1)


def calculate_chenggu(gender: str = "male", calendar: str = "solar", birth_date: str = "2000-01-01",
                      birth_time: str = "08:00", is_leap_month: bool = False, today: date | None = None) -> dict:
    hh, mm = (int(x) for x in birth_time.split(":"))
    if not (0 <= hh <= 23 and 0 <= mm <= 59):
        raise ValueError("出生时间不合法")
    if calendar == "lunar":
        y, m, d = (int(x) for x in birth_date.split("-"))
        solar = lunar_to_solar(y, m, d, is_leap_month)
    elif calendar == "solar":
        solar = date.fromisoformat(birth_date)
    else:
        raise ValueError("历法只能是 solar 或 lunar")

    late_zi = hh >= 23
    if late_zi:  # 23 点后按次日子时，日期进一天再取农历
        solar = solar + timedelta(days=1)
    ly, lm, ld, lleap = solar_to_lunar(solar)
    lunar = {"year": ly, "month": lm, "day": ld, "is_leap": lleap}
    solar_iso = solar.isoformat()

    hour_branch = ((hh + 1) // 2) % 12
    year_index = (lunar["year"] - 4) % 60
    ganzhi = STEMS[year_index % 10] + BRANCHES[year_index % 12]

    month_used = lunar["month"]
    leap_note = None
    if lunar["is_leap"]:
        if lunar["day"] > 15:
            month_used = lunar["month"] % 12 + 1
            leap_note = f"闰{lunar['month']}月下半月，按{MONTH_NAMES[month_used - 1]}计"
        else:
            leap_note = f"闰{lunar['month']}月上半月，按{MONTH_NAMES[month_used - 1]}计"

    parts = [
        {"key": "year", "label": "年", "basis": f"{ganzhi}年", "qian": _DATA["year_weights"][year_index]},
        {"key": "month", "label": "月", "basis": MONTH_NAMES[month_used - 1], "qian": _DATA["month_weights"][month_used - 1]},
        {"key": "day", "label": "日", "basis": DAY_NAMES[lunar["day"] - 1], "qian": _DATA["day_weights"][lunar["day"] - 1]},
        {"key": "hour", "label": "时", "basis": f"{BRANCHES[hour_branch]}时", "qian": _DATA["hour_weights"][hour_branch]},
    ]
    for p in parts:
        p["weight"] = format_weight(p["qian"])
    total = sum(p["qian"] for p in parts)
    song = _DATA["songs"][str(total)]
    interp = _INTERP.get(str(total), {})

    return {
        "calendar": calendar,
        "solar_date": solar_iso,
        "lunar_date": lunar,
        "birth_time": f"{hh:02d}:{mm:02d}",
        "late_zi": late_zi,
        "leap_note": leap_note,
        "year_ganzhi": ganzhi,
        "parts": parts,
        "total_qian": total,
        "total_weight": format_weight(total),
        "level": song["level"],
        "rank": total - 20,  # 51 档中第几档（21 钱为第 1 档）
        "percentile": _percentile(total),
        "song": {"lines": song["lines"], "line_notes": interp.get("lines", []), "summary": interp.get("summary", "")},
    }
