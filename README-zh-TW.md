# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · Node `^24.22.3 || >=26.13.1` · 軸1 執行隔離：Plugin Local-Only · 軸2 端到端資料邊界：`Egress: Unknown (Host-Managed)`

## 簡介

`dsh-medrec-qc` 是一款面向病案室與質控科的 DeepSeek Harness（DSH）純本地唯讀核查外掛。外掛讀取 JSON 或 YAML 格式的住院病案首頁匯出表（每行一例出院病例，支援中英文表頭歸一），依據隨包規則庫 `rules/medrec-qc.yaml`（`MR-001`–`MR-015`，版本 `2026.1`）逐項核對必填項、入出院時間精度與先後、實際住院天數算術、主要診斷與主要手術名稱/編碼配對及書寫形式、三級醫師簽名、離院方式代碼、年齡與新生兒體重格式及診斷性別提示，輸出逐行可溯源的覆核差異清單。

![dsh-medrec-qc 工具卡片截圖](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## 快速上手

1. 在 DSH 中安裝並啟用外掛：

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. 在對話中使用隨包快速體驗範例（`samples/quickstart/input/MR-001-unsafe.yaml`）：

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. 如需在本地倉庫目錄離線復現預期結果，可執行：

```bash
pnpm run build && node samples/quickstart/run.mjs
```

預期摘要：`medrec_qc: 1 issue(s) — error 1, warn 0, info 0`，`skipped: 2`（完整結果見 `samples/quickstart/expected/result.json`）。

![快速上手執行截圖](docs/assets/quickstart.png)

## 核心能力

- **15 條規則涵蓋首頁全要素（`MR-001`–`MR-015`）**：10 條逐字引文支撐的 `error` 規則、4 條 `warn` 規則與 1 條 `info` 規則。
- **中英文匯出表頭歸一**：自動映射國家績效考核、衛生統計與醫院本地匯出的中英文欄名（如 `MEDICAL_RECORD_NO`、`ADMISSION_TIME`、`MAIN_DIAGNOSIS_CODE`），未命中欄名顯式記入 `warnings` 與 `unknownColumns`。
- **引文門禁與證據分級**：僅逐字取得條款原文的規則允許 `error`，原則推論封頂 `warn`，機構設定封頂 `info`，載入期強制校驗。
- **未執行檢查透明列報**：缺欄、整批無手術紀錄或無死亡病例時，相關規則寫入 `skipped` 並寫明原因。
- **純本地可復現**：不連網、不呼叫模型、不改寫來源檔案，輸出 `rulesetVersion`、`markdown` 與 `reportJson`。

## 工作原理

![dsh-medrec-qc 工作流程圖](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

外掛註冊單一工具 `medrec_qc`。輸入病案首頁匯出表經 `parseMaterial()` 歸一為 21 個規範鍵，由 `runCheck()` 按 `rules/medrec-qc.yaml` 執行 15 條規則，將不適用項目寫入 `skipped[]`，最後經 `buildView()` 輸出 `markdown` 與 `reportJson`。

## 命令、工具與介面

| 工具名 | 作用 | 主要參數 |
|---|---|---|
| `medrec_qc` | 對住院病案首頁匯出表執行 `MR-001`–`MR-015` 形式與算術質控 | `file`、`material` |

完整設定鍵、15 條規則清單與依據標準見 [docs/configuration.md](docs/configuration.md)。結果透過 DSH 標準工具卡片展示。

## 配置

全部 5 個外掛設定鍵（`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`）均在 `cordis.yml` / profile patch 中調整；規則級參數保存在 `rules/medrec-qc.yaml` 中。詳見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **權限聲明**：僅讀取使用者指定的本地病案匯出檔案（`writes: []`、`network: false`、`external: []`），不連網、無遙測、不寫盤（見 [PRIVACY.md](PRIVACY.md)）。
- **質控與臨床邊界**：僅報出字面及算術差異，不判定臨床診斷正確性、不作合規裁決；`MR-014` 僅作 `warn` 級人工核實提示。
- **引文與來源透明**：依據國衛辦醫發〔2016〕24號、衛醫政發〔2011〕84號及國家醫保局公告（第二十一批）。
- **明確分工**：本外掛僅核對住院病案首頁；護理文書時限請使用 `dsh-nurse-record-check`，ICD 星劍號配對請使用 `dsh-icd-rule-check`。

## 相容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **套件管理器**：`pnpm@11.28.5`
- **執行方式**：純本地離線，支援 Windows / macOS / Linux

## 擴展與進階

- **追加本院必填欄**：複製 `rules/medrec-qc.yaml`，在 `MR-001` 的 `fields` 中追加欄位，透過 `rulesFile` 載入。
- **按科室或場景裁剪**：使用 `disabledRules`（如成人科室停用 `MR-012`）或 `onlyRules` 聚焦重點規則。
- **醫療文書多外掛協同**：可與 `dsh-nurse-record-check`、`dsh-icd-rule-check` 共存於同一 profile。

## FAQ

**Q：必填欄位留空填了單個 `-`，會被 `MR-001` 報出嗎？**
A：不會。依據國衛辦醫發〔2016〕24號 附件1 表末註釋，單個 `-` 視為無可填寫內容的規範標註；但在 `MR-009` 醫師簽名核對中，`-` 仍視為簽名缺失。

**Q：整批匯出資料裡沒有手術紀錄，手術類規則會靜默通過嗎？**
A：不會。`MR-007` 會顯式進入 `skipped` 並說明原因。

**Q：回傳 0 條差異是否代表病案首頁完全合規？**
A：不是。請務必同時檢查 `skipped` 與 `warnings`（如未映射欄名）。

## 生態與互操作

`dsh-medrec-qc` 屬於 PerryLink DeepSeek Harness 外掛家族，可與 `dsh-nurse-record-check`、`dsh-icd-rule-check` 組成住院病案質控工具鏈。完整目錄見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```bash
pnpm install
pnpm run build
pnpm run check
```

問題排查見 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)，變更紀錄見 [CHANGELOG.md](CHANGELOG.md)，安全揭露見 [SECURITY.md](SECURITY.md)。本專案基於 [Apache-2.0](LICENSE) 授權條款開源。
