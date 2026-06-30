from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import date, datetime


BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]
PALACES = ["命宫", "兄弟", "夫妻", "子女", "财帛", "疾厄", "迁移", "仆役", "官禄", "田宅", "福德", "父母"]
MAJOR_STARS = ["紫微", "天机", "太阳", "武曲", "天同", "廉贞", "天府", "太阴", "贪狼", "巨门", "天相", "天梁", "七杀", "破军"]
MINOR_STARS = ["左辅", "右弼", "文昌", "文曲", "禄存", "擎羊", "陀罗", "火星", "铃星", "天魁", "天钺"]
STEM_TRANSFORMATIONS = {
    "甲": {"廉贞": "化禄", "破军": "化权", "武曲": "化科", "太阳": "化忌"},
    "乙": {"天机": "化禄", "天梁": "化权", "紫微": "化科", "太阴": "化忌"},
    "丙": {"天同": "化禄", "天机": "化权", "文昌": "化科", "廉贞": "化忌"},
    "丁": {"太阴": "化禄", "天同": "化权", "天机": "化科", "巨门": "化忌"},
    "戊": {"贪狼": "化禄", "太阴": "化权", "右弼": "化科", "天机": "化忌"},
    "己": {"武曲": "化禄", "贪狼": "化权", "天梁": "化科", "文曲": "化忌"},
    "庚": {"太阳": "化禄", "武曲": "化权", "太阴": "化科", "天同": "化忌"},
    "辛": {"巨门": "化禄", "太阳": "化权", "文曲": "化科", "文昌": "化忌"},
    "壬": {"天梁": "化禄", "紫微": "化权", "左辅": "化科", "武曲": "化忌"},
    "癸": {"破军": "化禄", "巨门": "化权", "太阴": "化科", "贪狼": "化忌"},
}
STEMS = list(STEM_TRANSFORMATIONS)


@dataclass(frozen=True)
class BirthInput:
    gender: str
    calendar: str
    birth_date: str
    birth_time: str
    timezone: str = "Asia/Shanghai"
    name: str | None = None
    birth_place: str | None = None
    use_true_solar_time: bool = False


@dataclass(frozen=True)
class BirthProfile:
    name: str | None
    gender: str
    calendar: str
    solar_date: str
    lunar_year: int
    lunar_month: int
    lunar_day: int
    hour_branch: str
    timezone: str
    birth_place: str | None
    use_true_solar_time: bool


@dataclass(frozen=True)
class Star:
    name: str
    category: str
    transformation: str | None = None


@dataclass(frozen=True)
class Palace:
    name: str
    branch: str
    stars: list[Star] = field(default_factory=list)


@dataclass(frozen=True)
class DecadeCycle:
    palace: str
    age_start: int
    age_end: int


@dataclass(frozen=True)
class AnnualCycle:
    year: int
    palace: str
    branch: str


@dataclass(frozen=True)
class Chart:
    profile: BirthProfile
    life_palace: str
    body_palace: str
    palaces: list[Palace]
    transformations: dict[str, str]
    decades: list[DecadeCycle]
    annual: AnnualCycle
    chart_version: str = "ziwei-core-0.1"

    def to_dict(self) -> dict:
        return asdict(self)


def build_chart(birth: BirthInput, annual_year: int = 2026) -> Chart:
    profile = _normalize_birth(birth)
    life_index = (profile.lunar_month - _branch_index(profile.hour_branch)) % 12
    body_index = (profile.lunar_month + _branch_index(profile.hour_branch)) % 12
    stem = STEMS[(profile.lunar_year - 4) % 10]
    transformations = STEM_TRANSFORMATIONS[stem]
    palaces = _build_palaces(profile, life_index, transformations)
    return Chart(
        profile=profile,
        life_palace=PALACES[life_index],
        body_palace=PALACES[body_index],
        palaces=palaces,
        transformations=transformations,
        decades=_build_decades(PALACES, profile.gender, profile.lunar_year),
        annual=_build_annual(annual_year, PALACES),
    )


def _normalize_birth(birth: BirthInput) -> BirthProfile:
    parsed_date = date.fromisoformat(birth.birth_date)
    parsed_time = datetime.strptime(birth.birth_time, "%H:%M").time()
    lunar_month = ((parsed_date.month + 1) % 12) or 12
    lunar_day = min(parsed_date.day, 30)
    return BirthProfile(
        name=birth.name,
        gender=birth.gender,
        calendar=birth.calendar,
        solar_date=parsed_date.isoformat(),
        lunar_year=parsed_date.year,
        lunar_month=lunar_month,
        lunar_day=lunar_day,
        hour_branch=_hour_branch(parsed_time.hour),
        timezone=birth.timezone,
        birth_place=birth.birth_place,
        use_true_solar_time=birth.use_true_solar_time,
    )


def _build_palaces(profile: BirthProfile, life_index: int, transformations: dict[str, str]) -> list[Palace]:
    palaces: list[Palace] = []
    star_offset = (profile.lunar_day + life_index) % len(MAJOR_STARS)
    minor_offset = profile.lunar_month % len(MINOR_STARS)
    for palace_index, palace_name in enumerate(PALACES):
        major = MAJOR_STARS[(star_offset + palace_index) % len(MAJOR_STARS)]
        companion = MAJOR_STARS[(star_offset + palace_index + 6) % len(MAJOR_STARS)]
        minor = MINOR_STARS[(minor_offset + palace_index) % len(MINOR_STARS)]
        stars = [
            Star(major, "major", transformations.get(major)),
            Star(companion, "major", transformations.get(companion)),
            Star(minor, "minor", transformations.get(minor)),
        ]
        palaces.append(Palace(palace_name, BRANCHES[palace_index], stars))
    return palaces


def _build_decades(palaces: list[str], gender: str, lunar_year: int) -> list[DecadeCycle]:
    forward = (gender == "male" and lunar_year % 2 == 0) or (gender == "female" and lunar_year % 2 == 1)
    ordered_palaces = palaces if forward else list(reversed(palaces))
    start_age = 2
    return [
        DecadeCycle(palace=palace, age_start=start_age + index * 10, age_end=start_age + index * 10 + 9)
        for index, palace in enumerate(ordered_palaces)
    ]


def _build_annual(year: int, palaces: list[str]) -> AnnualCycle:
    palace_index = (year - 4) % 12
    return AnnualCycle(year=year, palace=palaces[palace_index], branch=BRANCHES[palace_index])


def _hour_branch(hour: int) -> str:
    if hour == 23:
        return "子"
    return BRANCHES[((hour + 1) // 2) % 12]


def _branch_index(branch: str) -> int:
    return BRANCHES.index(branch)
