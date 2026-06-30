# 规则库维护说明

规则库位于 `data/rules/core_rules.json`，每条规则包含：

- `id`：稳定规则编号。
- `scope`：报告章节，例如 `personality`、`career`、`wealth`、`annual`。
- `conditions`：匹配条件，例如宫位、星曜类别、是否有四化、是否流年宫。
- `weight`：规则权重，用于综合评分和排序。
- `interpretation`：可直接进入 AI prompt 的解释片段。
- `cautions`：限制条件和谨慎说明。

## 设计原则

规则应输出证据链，而不是只输出结论。AI 只负责把命盘结构和规则证据组织成自然语言，不能绕过规则库直接“自由断盘”。

## 扩展建议

新增规则时优先覆盖高频专题：性格、事业、财帛、感情、迁移、健康、流年。每次扩展后运行：

```bash
python3 -m pytest apps/api/tests/test_rule_engine.py -q
```
