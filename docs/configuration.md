# dsh-medrec-qc 配置与规则参考

本文档汇总 `dsh-medrec-qc` 的全部插件配置键、规则级参数、15 条内置规则明细、依据标准与病案首页材料格式契约。

## 插件配置键（`src/config.ts`）

| 键 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `rulesFile` | `string` | `rules/medrec-qc.yaml` | 规则库文件路径（相对插件包根目录）；替换文件即可切换规则集版本 |
| `disabledRules` | `string[]` | `[]` | 要停用的规则 ID 列表；停用规则会列入报告 `skipped` |
| `onlyRules` | `string[]` | `[]` | 仅执行指定的规则 ID；留空表示执行全部规则 |
| `skipNotes` | `string` | `""` | 附加到每条 `skipped` 说明后的备注（如本院实施细则） |
| `timeoutMs` | `number` | `120000` | 工具协作式超时预算（毫秒） |

### Profile Patch 覆盖示例

```yaml
- insert:
    - id: dsh-medrec-qc
      name: dsh-medrec-qc
      config:
        disabledRules: [MR-012]
        onlyRules: []
        skipNotes: 本机构实施细则 2026 版
        timeoutMs: 120000
```

## 内置规则清单（`rules/medrec-qc.yaml`，版本 `2026.1`）

加载期强制校验：仅逐字取得条款原文的规则允许 `error`；`derived-from-principle` 封顶 `warn`；`institutional-configuration` 封顶 `info`。

| 规则 ID | 核对内容 | 严重级 |
|---|---|---|
| `MR-001` | 必填栏不得为空（单个 `-` 为规范允许的无可填内容标注） | `error` |
| `MR-002` | 入院时间与出院时间应填写且精确到分钟 | `error` |
| `MR-003` | 出院时间不应早于入院时间 | `error` |
| `MR-004` | 实际住院天数应与入出院日期一致 | `error` |
| `MR-005` | 主要诊断名称与编码应同时填写 | `error` |
| `MR-006` | 主要诊断编码应使用 ICD-10 形式 | `error` |
| `MR-007` | 有手术或操作时，主要手术名称与编码应同时填写 | `error` |
| `MR-008` | 主要手术编码应使用 ICD-9-CM-3 形式 | `error` |
| `MR-009` | 医师签名应体现三级医师负责制 | `error` |
| `MR-010` | 离院方式应填写规定代码 | `error` |
| `MR-011` | 年龄应按实足年龄与月龄分数形式填写 | `warn` |
| `MR-012` | 新生儿体重应精确到 10 克 | `warn` |
| `MR-013` | 其他诊断应按病情与治疗顺序填写 | `warn` |
| `MR-014` | 诊断与患者性别不符的情形需人工核实 | `warn` |
| `MR-015` | 离院方式为死亡时，出院时间应为死亡时间 | `info` |

### 常用规则级参数

- **`MR-001` (`fields`)**：必填栏目清单（源自国卫办医发〔2016〕24号 附件1），可在规则库中追加本院自定义必填栏。
- **`MR-011` (`underOnePattern` / `adultPattern`)**：认可的年龄书写格式正则。
- **`MR-013` (`maxChecked`)**：其他诊断条数超过该值时提示人工核对排序。
- **`MR-014` (`rules`)**：性别与诊断术语对照表，形如 `{ sex, label, pattern }`。

## 依据标准

| 文件 | 文号 | 引用规则 |
|---|---|---|
| 《住院病案首页数据质量管理与控制指标（2016版）》 | 国卫办医发〔2016〕24号 | `MR-001` |
| 《住院病案首页数据填写质量规范（暂行）》 | 国卫办医发〔2016〕24号 | `MR-002`, `MR-003`, `MR-005`, `MR-006`, `MR-007`, `MR-008`, `MR-013`, `MR-015` |
| 《卫生部关于修订住院病案首页的通知》 | 卫医政发〔2011〕84号 | `MR-004`, `MR-009`, `MR-010`, `MR-011`, `MR-012` |
| 国家医疗保障局「两库」知识点（诊断与患者性别不符） | 国家医疗保障局公告（第二十一批） | `MR-014` |

## 材料格式与输出字段

输入接受 JSON 或 YAML（`cases` 列表或裸列表），通过共享字典自动映射中文列名及 `MEDICAL_RECORD_NO`、`ADMISSION_TIME`、`DISCHARGE_TIME`、`MAIN_DIAGNOSIS_CODE` 等英文导出表头；无法映射的列记录在 `warnings` 与 `unknownColumns` 中。

| 输出字段 | 含义 |
|---|---|
| `summary` | `error` / `warn` / `info` 三档问题计数 |
| `issueCount` / `skippedCount` | 差异条数 / 未执行检查条数 |
| `warnings` | 材料读取阶段的非致命提示（未知列名、不可解析时间戳等） |
| `markdown` | 人类可读核对清单 |
| `reportJson` | 结构化 JSON 报告 |
| `rulesetVersion` | 规则库版本（便于复现） |
