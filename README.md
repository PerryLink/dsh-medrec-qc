# dsh-medrec-qc

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 轴1 执行隔离：Plugin Local-Only（插件零外联） · 轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自证，取决于宿主机模型端点）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**6,697**（2026-10-07 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-medrec-qc)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

## 简介

`dsh-medrec-qc` 是一款面向病案室与质控科的 DeepSeek Harness（DSH）纯本地只读核查插件。插件读取 JSON 或 YAML 格式的住院病案首页导出表（每行一例出院病例，支持中英文表头归一），依据随包规则库 `rules/medrec-qc.yaml`（`MR-001`–`MR-015`，版本 `2026.1`）逐项核对必填项、入出院时间精度与先后、实际住院天数算术、主要诊断与主要手术名称/编码配对及书写形式、三级医师签名、离院方式代码、年龄与新生儿体重格式及诊断性别提示，输出逐行可溯源的复核差异清单。

![dsh-medrec-qc 工具卡片截图](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## 快速上手

1. 在 DSH 中安装并启用插件：

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. 在对话中使用随包快速体验样例（`samples/quickstart/input/MR-001-unsafe.yaml`）：

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. 如需在本地仓库目录离线复现预期结果，可执行：

```bash
pnpm run build && node samples/quickstart/run.mjs
```

预期摘要：`medrec_qc: 1 issue(s) — error 1, warn 0, info 0`，`skipped: 2`（完整结果见 `samples/quickstart/expected/result.json`）。

![快速上手运行截图](docs/assets/quickstart.png)


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **15 条规则覆盖首页全要素（`MR-001`–`MR-015`）**：10 条逐字引文支撑的 `error` 规则（必填项含单个 `-` 标注、分钟级入出院时间、住院天数重算、主要诊断/手术配对及 ICD-10 / ICD-9-CM-3 形式、三级医师签名、离院方式代码）、4 条 `warn` 规则（年龄/月龄分数、新生儿体重 10 克精度、其他诊断排序提示、诊断与性别不符人工核实）与 1 条 `info` 规则（死亡病例出院时间口径）。
- **中英文导出表头归一**：通过共享字典自动映射国家绩效考核、卫生统计与医院本地导出的中英文列名（如 `MEDICAL_RECORD_NO`、`ADMISSION_TIME`、`MAIN_DIAGNOSIS_CODE`），未命中列名显式记入 `warnings` 与 `unknownColumns`。
- **引文门禁与证据分级**：仅逐字取得条款原文的规则允许 `error`（如 `MR-001` 依据国卫办医发〔2016〕24号 附件1 表末注释），原则推论封顶 `warn`，机构配置封顶 `info`，加载期强制校验。
- **未执行检查透明列报**：缺列、整批无手术记录或无死亡病例时，相关规则写入 `skipped` 并写明原因，不静默通过。
- **纯本地可复现**：不联网、不调用模型、不改写源文件，输出包含 `rulesetVersion`、`markdown` 与 `reportJson`。

## 工作原理

![dsh-medrec-qc 工作流程图](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

插件注册单个工具 `medrec_qc`。输入病案首页导出表先经 `parseMaterial()` 归一为 21 个规范键，再由 `runCheck()` 按 `rules/medrec-qc.yaml` 逐条执行 15 条规则，将无法适用的检查写入 `skipped[]`，最后通过 `buildView()` 投影为人类可读的 `markdown` 与机器可读的 `reportJson`。

## 命令、工具与界面

| 工具名 | 作用 | 主要参数 |
|---|---|---|
| `medrec_qc` | 对住院病案首页导出表执行 `MR-001`–`MR-015` 形式与算术质控 | `file`、`material` |

完整插件配置键、15 条规则清单、规则级参数及依据标准详见 [docs/configuration.md](docs/configuration.md)。插件不新增独立面板或斜杠命令，结果通过 DSH 工具卡片展示。

## 配置

全部 5 个插件配置键（`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`）均在 `cordis.yml` / profile patch 中调整；规则级参数（如 `MR-001` 必填字段表、`MR-011` 年龄格式正则、`MR-013` 其他诊断条数上限、`MR-014` 诊断性别术语表）保存在 `rules/medrec-qc.yaml` 中。完整配置表与覆盖示例见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **权限声明**：仅读取用户指定的本地病案导出文件（`writes: []`、`network: false`、`external: []`），不联网、不带遥测、不写盘，数据保留于本地与宿主会话存储（隐私说明见 [PRIVACY.md](PRIVACY.md)）。
- **质控与临床边界**：插件仅报出首页导出数据与所引条款之间的字面及算术差异，不判定临床诊断正确性、不作合规裁决、也不阻断上报；`MR-014`（诊断与性别不符）仅作 `warn` 级人工核实提示，不涵盖医保未公开的 O 章强制拦截逻辑。
- **引文与来源透明**：依据文件涵盖国卫办医发〔2016〕24号、卫医政发〔2011〕84号及国家医保局公告（第二十一批）；`MR-001` 所引附件1 表末注释采自河南省病案质量控制中心汇编件（详见 `rules/evidence/` 取证记录）。
- **明确分工**：本插件仅核对住院病案首页；护理文书时限请使用 [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)，ICD 编码与剑号/星号配对请使用 [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **包管理器**：`pnpm@11.7.0`
- **运行方式**：纯本地离线，支持 Windows / macOS / Linux

## 扩展与进阶

- **追加本院必填栏**：复制 `rules/medrec-qc.yaml`，在 `MR-001` 的 `fields` 中追加本院自定义必填栏目，通过 `rulesFile` 加载即可生效。
- **按科室或场景裁剪**：使用 `disabledRules`（例如成人科室停用 `MR-012` 新生儿体重检查）或 `onlyRules` 聚焦重点规则。
- **医疗文书多插件协同**：可与 [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)、[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) 共存于同一 profile，互不冲突。

## FAQ

**Q：必填栏目留空填了单个 `-`，会被 `MR-001` 报出吗？**
A：不会。依据国卫办医发〔2016〕24号 附件1 表末注释，单个 `-` 视为无可填写内容的规范标注，仅真正留空时才报出；但在 `MR-009` 医师签名核对中，`-` 仍视为签名缺失。

**Q：整批导出数据里没有手术记录，手术类规则会静默通过吗？**
A：不会。`MR-007` 会显式进入 `skipped` 并说明“材料中没有手术或操作记录、配对检查不适用”。

**Q：返回 0 条差异是否代表病案首页完全合规？**
A：不是。“0 条差异”仅表示已执行的规则未发现字面不符，请务必同时检查 `skipped` 与 `warnings`（如未映射列名）。

## 生态与互操作

`dsh-medrec-qc` 属于 PerryLink DeepSeek Harness 插件家族（99 个 Apache-2.0 插件），可与 [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)、[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) 组成完整的住院病案质控工具链。完整家族目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` 依次执行 `typecheck`、`test`、`check:citations`、`check:readmes`、`verify:self-contained` 与 `check:lockfile`。问题排查见 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)，变更记录见 [CHANGELOG.md](CHANGELOG.md)，安全披露见 [SECURITY.md](SECURITY.md)。本项目基于 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- /automd:footer -->
