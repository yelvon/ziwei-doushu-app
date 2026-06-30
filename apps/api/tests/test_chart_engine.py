from ziwei_api.core.chart import BirthInput, build_chart


def test_build_chart_returns_core_palaces_and_major_stars():
    chart = build_chart(
        BirthInput(
            name="Demo",
            gender="male",
            calendar="solar",
            birth_date="1990-05-17",
            birth_time="08:30",
            timezone="Asia/Shanghai",
            use_true_solar_time=False,
        )
    )

    assert chart.profile.lunar_year == 1990
    assert chart.profile.hour_branch == "辰"
    assert len(chart.palaces) == 12
    assert chart.life_palace in [palace.name for palace in chart.palaces]
    assert chart.body_palace in [palace.name for palace in chart.palaces]
    assert "紫微" in {star.name for palace in chart.palaces for star in palace.stars}
    assert "武曲" in chart.transformations


def test_build_chart_includes_decade_and_annual_cycles():
    chart = build_chart(
        BirthInput(
            gender="female",
            calendar="solar",
            birth_date="1988-11-03",
            birth_time="23:15",
            timezone="Asia/Shanghai",
        )
    )

    assert len(chart.decades) == 12
    assert chart.decades[0].age_start == 2
    assert chart.decades[-1].age_end == 121
    assert chart.annual.year == 2026
    assert chart.annual.palace in [palace.name for palace in chart.palaces]


def test_chart_can_be_serialized_for_api_consumers():
    chart = build_chart(
        BirthInput(
            gender="male",
            calendar="solar",
            birth_date="2001-02-14",
            birth_time="12:00",
        )
    )

    payload = chart.to_dict()

    assert payload["profile"]["gender"] == "male"
    assert payload["life_palace"]
    assert len(payload["palaces"]) == 12
    assert payload["palaces"][0]["stars"][0]["category"] == "major"
    assert payload["annual"]["year"] == 2026
