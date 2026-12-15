# Ziwei Doushu App

Web/H5 first, mini-program ready Ziwei Doushu system.

## Layout

- `apps/api`: FastAPI backend for chart calculation, rule interpretation, AI report orchestration, and report storage.
- `apps/web`: Taro + React client for input, chart display, and report pages.
- `packages/shared`: Shared domain constants and TypeScript types.
- `data/rules`: Versioned interpretation rule library.
- `docs`: Product, algorithm, and deployment notes.

## Backend Quick Start

```bash
cd apps/api
python3 -m pytest
uvicorn ziwei_api.main:app --reload
```

## Frontend Quick Start

```bash
cd apps/web
npm install
npm run dev:h5
```

## 鬼谷子两头钳（Guiguzi Liangtouqian）

输入性别、公历/农历出生日期与出生时间，输出四柱八字、两头钳定位
（年干+时干=第几数、卦名、格名、时辰小题）、格诗、判断、
基业/兄弟/行藏/婚姻/子息/收成六项断辞、大运与五行喜忌简版。

- 前端页面：`apps/web/src/pages/guiguzi`（首页有入口），纯前端计算，
  静态部署无后端也能用；逻辑在 `apps/web/src/services/guiguzi.ts`。
- 后端 API：`POST /api/v1/guiguzi`，逻辑在
  `apps/api/ziwei_api/core/guiguzi.py`，与前端保持一致。
- 四柱规则：农历↔公历换算（1900-2100 农历表，含闰月）、年柱以立春为界、
  月柱以节气为界、日柱干支、时柱五鼠遁（晚子时不换日）、
  大运阳男阴女顺行/阴男阳女逆行，起运岁数=到节气天数/3。
- 数据：`data/guiguzi/liangtouqian.json` 为 100 目全本（甲甲到癸癸），
  每目含卦名、格名、格诗、判断、6 个时辰小题与六项断辞，
  源自公开流传的《两头钳全本》文本（四柱预测学网帖，缺格以 enter.tw
  同源条文补齐），古籍原文属公版；个别格名有异名（如乙壬
  雁渡长沙格/雁过长江格）；仅丙壬壬午时小题在源本缺失，保留为 null 未编造。`data/guiguzi/calendar.json` 为农历与节气表。
  前端打包同一份数据在 `apps/web/src/data/`，改数据后需同步两处。
- 测试：`apps/api/tests/test_guiguzi.py` 覆盖两个已知案例与数据集完整度。
- 部署：H5 静态产物部署到 Cloudflare Pages 项目 `ziwei-doushu-app`
  （https://ziwei-doushu-app.pages.dev，部署完成后生效）。

## 紫微斗数（Ziwei Doushu）

纯前端排盘（三合派通行口径），静态部署无后端也能用；后端同步提供
`POST /api/v1/ziwei`，逻辑在 `apps/api/ziwei_api/core/ziwei.py`，
前端在 `apps/web/src/services/ziwei.ts`，两端输出一致。

- 排盘要素：命宫/身宫、十二宫与宫干（五虎遁）、五行局（命宫纳音）、
  紫微定位（补数法）、十四主星、常用辅星（左右昌曲魁钺禄羊陀火铃空劫马）、
  生年四化、大限（起限=局数，阳男阴女顺行/阴男阳女逆行）、
  十四主星庙旺得利平不陷（《紫微斗数全书》卷二表）、命主/身主。
- 口径：年干支以农历正月初一为界；闰月十五（含）前按本月、十六日起
  按下月；晚子时（23:00 后）按次日子时；未做真太阳时校正；
  四化用三合派通行表（戊、庚、壬年个别流派有异文）。
- 解读：命格总评、十二宫逐宫白话、生年四化落宫、当前大限，
  均为模板组合生成的传统文化参考。
- 验证：`apps/api/tests/test_ziwei.py` 用公开合成案例断言命宫、五行局、
  紫微位置、主星/辅星落宫与四化，并与开源引擎 iztro 交叉核对一致；
  不使用任何真实个人生辰做案例或默认值。

## 子平八字（Bazi）

纯前端排盘，静态部署无后端也能用；后端同步提供 `POST /api/v1/bazi`，
逻辑在 `apps/api/ziwei_api/core/bazi.py`，前端在
`apps/web/src/services/bazi.ts`，两端输出一致。

- 排盘要素：四柱（天干十神、地支藏干及藏干十神、纳音、空亡）、
  五行统计（天干各1，藏干本气1/中气0.5/余气0.3）、日主强弱透明评分
  （得令40+得地35+得势25，简化模型）、喜用/忌神（扶抑+调候）、
  月令取格、常用神煞（天乙贵人/文昌/桃花/驿马/华盖/禄神/羊刃）、
  十步大运（起运精确到岁月）、当年起六年流年。
- 口径：年柱以立春为界、月柱以节气为界、晚子时不换日
  （与鬼谷子推算一致）；未做真太阳时校正。
- 解读：日主总评、事业财运、婚姻感情、健康提醒、每步大运与当前流年，
  均为模板组合生成的传统文化参考，不下死结论。
- 验证：`apps/api/tests/test_bazi.py` 用合成日期断言四柱、十神与起运，
  含立春/惊蛰交界与晚子时案例，并与开源库 lunar_python 交叉核对一致
  （晚子时时干口径不同，已注明）；不使用任何真实个人生辰。

## 袁天罡称骨（Chenggu）

纯前端计算，静态部署无后端也能用；后端同步提供 `POST /api/v1/chenggu`，
逻辑在 `apps/api/ziwei_api/core/chenggu.py`，前端在
`apps/web/src/services/chenggu.ts`，两端输出一致。

- 要素：年（六十甲子）/月（农历）/日（农历）/时（十二时辰）四项骨重
  明细、总重与档位（轻/平轻/中平/偏重/厚重，五十一档位置与组合占比）、
  称骨歌原文逐句 + 白话深化解读（逐句与整体），原文/白话对照切换。
- 口径：年干支以农历正月初一换年（与八字立春换年不同）；闰月上半月
  按本月、下半月按下一月；23:00 后按次日子时。通行单本不分男女。
- 数据：骨重表与称骨歌经多源交叉核对（癸亥年取六钱、农历二十取
  一两五钱，各另有一说；七两二钱歌四表算不到未收），来源与版本取舍见
  `data/chenggu/SOURCES.md`。托名袁天罡的民俗简法，仅供文化参考。
- 验证：`apps/api/tests/test_chenggu.py` 用合成日期手工按表核算总重，
  并校验五十一档歌诗覆盖完整；不使用任何真实个人生辰。
