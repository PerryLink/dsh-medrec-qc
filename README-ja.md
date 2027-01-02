# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · オフライン読み取り専用ローカルプラグイン

## 概要

`dsh-medrec-qc` は、病院の診療録管理部門・品質管理部門向けの DeepSeek Harness（DSH）オフライン読み取り専用監査プラグインです。JSON または YAML 形式の入院診療録表紙エクスポート（中英ヘッダー正規化対応）を読み込み、`rules/medrec-qc.yaml`（`MR-001`–`MR-015`、`2026.1`）に基づき必須項目、分単位の入退院時刻、在院日数計算、主病名・主手術のペアリングとコード形式、3 段階医師署名、退院転帰コード、年齢・新生児体重精度、性別・診断不整合ヒントを検査します。

![dsh-medrec-qc ツールカード](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## クイックスタート

1. DSH にプラグインをインストールして有効化します。

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. チャットで同梱サンプル（`samples/quickstart/input/MR-001-unsafe.yaml`）を実行します。

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. ローカルリポジトリでオフライン再現する場合：

```bash
pnpm run build && node samples/quickstart/run.mjs
```

期待サマリー：`medrec_qc: 1 issue(s) — error 1, warn 0, info 0`、`skipped: 2`（詳細は `samples/quickstart/expected/result.json`）。

![クイックスタート実行結果](docs/assets/quickstart.png)

## 主な機能

- **15 ルールによる表紙全項目の網羅（`MR-001`–`MR-015`）**：逐語引用に基づく `error` 10 件、`warn` 4 件、`info` 1 件。
- **中英ヘッダー正規化**：`MEDICAL_RECORD_NO`、`ADMISSION_TIME`、`MAIN_DIAGNOSIS_CODE` 等の中英列名を自動マッピングし、未対応列を `warnings` と `unknownColumns` に報告します。
- **根拠連動の重大度上限**：逐語条文のあるルールのみ `error` を許可し、`derived-from-principle` は `warn`、`institutional-configuration` は `info` を上限とします。
- **透明な `skipped` 報告**：欠損列や手術なし・死亡例なしのバッチでは理由付きで `skipped` に記録します。
- **完全ローカル・再現可能**：外部通信・モデル呼び出し・ディスク書き込みゼロで `rulesetVersion`、`markdown`、`reportJson` を出力します。

## 動作の仕組み

![dsh-medrec-qc ワークフロー](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

単一ツール `medrec_qc` を登録します。`parseMaterial()` で 21 正規化キーに変換し、`runCheck()` で 15 ルールを評価、不適用項目を `skipped[]` に記録し、`buildView()` で `markdown` と `reportJson` を生成します。

## コマンド・ツール・UI

| ツール名 | 用途 | 主なパラメータ |
|---|---|---|
| `medrec_qc` | 入院診療録表紙エクスポートに対する `MR-001`–`MR-015` 形式・算術監査 | `file`, `material` |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。DSH 標準ツールカードで表示されます。

## 設定

5 つのプラグイン設定キー（`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`）は `cordis.yml` / プロファイルパッチで設定できます。ルール別パラメータは `rules/medrec-qc.yaml` で管理します。詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## セキュリティ境界・権限・制限事項

- **権限**：指定されたローカルファイルのみ読み取り（`writes: []`、`network: false`、`external: []`）。通信・テレメトリ・書き込みは一切ありません（[PRIVACY.md](PRIVACY.md)）。
- **臨床・規制上の境界**：字面および算術上の差分のみを提示し、臨床診断の妥当性判定や報告ブロックは行いません。`MR-014` は `warn` レベルの確認ヒントです。
- **根拠文書**：国衛辦医発〔2016〕24号、衛医政発〔2011〕84号、国家医保局公告（第21批）。
- **役割分担**：看護記録は `dsh-nurse-record-check`、ICD 星剣号ペアは `dsh-icd-rule-check` を併用してください。

## 互換性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**：`^24.22.3 || >=26.13.1`
- **パッケージマネージャ**：`pnpm@11.28.5`
- **動作環境**：完全オフライン（Windows / macOS / Linux）

## 拡張と応用

- **院内必須項目の追加**：`rules/medrec-qc.yaml` を複製して `MR-001` の `fields` に追加し、`rulesFile` で指定します。
- **診療科別の絞り込み**：`disabledRules`（例：成人病棟で `MR-012` 無効化）や `onlyRules` を利用できます。
- **医療文書プラグイン連携**：`dsh-nurse-record-check`・`dsh-icd-rule-check` と同一プロファイルで競合なく併用できます。

## FAQ

**Q：必須項目に単一の `-` が入っている場合、`MR-001` でエラーになりますか？**
A：いいえ。国衛辦医発〔2016〕24号 附件1 の注記により該当なし表記として許容されます（ただし `MR-009` の医師署名欄では `-` は署名欠損として扱われます）。

**Q：手術記録がないバッチで手術ルールは自動的に合格になりますか？**
A：いいえ。`MR-007` は理由付きで `skipped` に記録されます。

**Q：差分 0 件であれば完全に適合していますか？**
A：いいえ。必ず `skipped` と `warnings` も併せて確認してください。

## エコシステムと相互運用

PerryLink DeepSeek Harness プラグインファミリーの一員であり、`dsh-nurse-record-check` や `dsh-icd-rule-check` と連携できます。一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```bash
pnpm install
pnpm run build
pnpm run check
```

詳細は [TROUBLESHOOTING.md](TROUBLESHOOTING.md)、[CHANGELOG.md](CHANGELOG.md)、[SECURITY.md](SECURITY.md) を参照してください。[Apache-2.0](LICENSE) ライセンスで公開されています。
