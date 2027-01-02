# 病案首页质控（dsh-medrec-qc）

面向病案室与质控科的 DeepSeek Harness 纯本地只读核查插件。读取 JSON 或 YAML 格式的住院病案首页导出表（支持中英文表头归一），依据随包规则库 `rules/medrec-qc.yaml`（`MR-001`–`MR-015`，版本 `2026.1`）逐项核对必填项、分钟级入出院时间、住院天数算术、主要诊断与主要手术配对及编码形式、三级医师签名、离院方式代码、年龄与新生儿体重格式及诊断性别提示，输出逐行可溯源的复核差异清单。

## 核心亮点

- **15 条规则覆盖首页全要素**：含 10 条逐字引文支撑的 `error` 规则、4 条 `warn` 规则与 1 条 `info` 规则，严格执行证据分级封顶。
- **中英文表头自动归一**：映射国家绩效考核、卫生统计与医院本地导出的中英文列名，未命中列名显式记入 `warnings` 与 `unknownColumns`。
- **透明 `skipped` 列报**：缺列、整批无手术记录或无死亡病例时，相关规则写入 `skipped` 并说明原因，不静默通过。

## 装完后第一句试试

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

默认样例 `samples/quickstart/input/MR-001-unsafe.yaml` 预期返回 `medrec_qc: 1 issue(s) — error 1, warn 0, info 0` 与 `skipped: 2`。

## 安装与配置

```sh
dsh plugin --profile <name> add dsh-medrec-qc
```

插件级配置键：`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`。详见 `docs/configuration.md`。

## 安全边界与声明

- **纯本地只读**：`network: false`、`writes: []`、`external: []`，不联网、不带遥测、不写盘，数据保留于本地。
- **临床与质控边界**：依据国卫办医发〔2016〕24号、卫医政发〔2011〕84号及国家医保局公告（第二十一批），仅报出字面及算术差异，不判定临床诊断正确性或阻断上报；`MR-014` 仅作 `warn` 级人工核实提示。护理文书时限请配合 `dsh-nurse-record-check`，ICD 星剑号配对请配合 `dsh-icd-rule-check`。
