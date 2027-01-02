# dsh-medrec-qc

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Axis 1 Execution: Plugin Local-Only (zero plugin egress) · Axis 2 E2E Boundary: `Egress: Unknown (Host-Managed)` (not an `E2E-Airgapped` guarantee)
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **6,697** (2026-10-07 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-medrec-qc); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Overview

`dsh-medrec-qc` is an offline, local read-only DeepSeek Harness (DSH) plugin for hospital medical-record departments and quality-control teams. It reads a JSON or YAML inpatient medical-record front-page export (one discharge case per row, with Chinese and English header normalization) and evaluates rules `MR-001` through `MR-015` in `rules/medrec-qc.yaml` (`2026.1`) covering required fields, minute-precision admission/discharge timestamps, length-of-stay arithmetic, principal diagnosis/procedure pairing and code format, three-tier physician signatures, discharge disposition codes, age and newborn weight formatting, and sex-diagnosis review cues.

![dsh-medrec-qc tool card screenshot](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Quick Start

1. Install and enable the plugin in DSH:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

### Try this first after install

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

*(Bundled sample: `samples/quickstart/input/MR-001-unsafe.yaml`)*


2. Run the bundled quickstart sample (`samples/quickstart/input/MR-001-unsafe.yaml`) in chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. To reproduce the expected output offline from the repository directory:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Expected summary: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (full output in `samples/quickstart/expected/result.json`).

![Quickstart screenshot](docs/assets/quickstart.png)

## Core Capabilities

- **15 rules across front-page quality dimensions (`MR-001`–`MR-015`)**: 10 verbatim-cited `error` rules (required fields with `-` placeholder allowance, minute-precision timestamps, length-of-stay recalculation, diagnosis/procedure pairing and ICD-10 / ICD-9-CM-3 formats, three-tier physician signatures, discharge codes), 4 `warn` rules (age/month fractions, 10 g newborn weight precision, secondary diagnosis count cue, sex-diagnosis review cue), and 1 `info` rule (deceased discharge timestamp alignment).
- **Chinese & English header mapping**: Maps national performance-evaluation, health-statistics, and local hospital export headers (including ASCII keys like `MEDICAL_RECORD_NO`, `ADMISSION_TIME`, `MAIN_DIAGNOSIS_CODE`) via a shared dictionary, reporting unmapped columns in `warnings` and `unknownColumns`.
- **Evidence-gated severity caps**: Only rules backed by verbatim clause excerpts may emit `error`; `derived-from-principle` is capped at `warn` and `institutional-configuration` at `info`, enforced at ruleset load time.
- **Transparent `skipped` reporting**: Missing columns, batches without surgical records, or batches without deceased cases are explicitly recorded in `skipped` with reasons.
- **Local & reproducible**: Zero network calls, zero model invocations, and zero disk writes; returns `rulesetVersion`, `markdown`, and `reportJson`.

## How It Works

![dsh-medrec-qc workflow diagram](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

The plugin registers a single tool, `medrec_qc`. Exported front-page data is normalized by `parseMaterial()` into 21 canonical keys, evaluated by `runCheck()` against all 15 rules in `rules/medrec-qc.yaml`, with non-applicable checks routed to `skipped[]`, and projected by `buildView()` into human-readable `markdown` and structured `reportJson`.

## Commands, Tools & UI

| Tool | Purpose | Key Parameters |
|---|---|---|
| `medrec_qc` | Run `MR-001`–`MR-015` formal and arithmetic checks on inpatient front-page exports | `file`, `material` |

See [docs/configuration.md](docs/configuration.md) for all configuration keys, the 15-rule table, rule parameters, and cited standards. The plugin renders via standard DSH tool cards without adding custom UI panels or slash commands.

## Configuration

All 5 plugin configuration keys (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) are configurable via `cordis.yml` / profile patches. Rule-level parameters (`MR-001` required fields, `MR-011` age patterns, `MR-013` secondary diagnosis limit, `MR-014` sex-diagnosis terminology) are maintained in `rules/medrec-qc.yaml`. See [docs/configuration.md](docs/configuration.md) for full details.

## Security Boundaries, Permissions & Known Limitations

- **Permissions**: Reads only user-specified local files (`writes: []`, `network: false`, `external: []`). Makes no network requests, sends no telemetry, writes nothing to disk, and keeps all data local (see [PRIVACY.md](PRIVACY.md)).
- **Clinical & regulatory boundary**: Surfaces literal and arithmetic discrepancies only; it does not judge clinical accuracy, issue compliance rulings, or block reporting. `MR-014` (sex-diagnosis mismatch) is strictly a `warn`-level review cue.
- **Citation provenance**: Grounded in NHC Notice `国卫办医发〔2016〕24号`, MOH Notice `卫医政发〔2011〕84号`, and NHSA Announcement Batch 21; verification logs for `MR-001`'s Attachment 1 footnote are archived under `rules/evidence/`.
- **Clear scope separation**: Covers inpatient front-page exports only; use [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) for nursing records and [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) for ICD dagger/asterisk coding rules.

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Package Manager**: `pnpm@11.7.0`
- **Runtime**: Fully offline local execution on Windows, macOS, and Linux

## Extensions & Advanced Usage

- **Add hospital-specific required fields**: Copy `rules/medrec-qc.yaml`, extend `MR-001`'s `fields` list, and load it via `rulesFile`.
- **Department-specific rule sets**: Use `disabledRules` (for instance, disabling `MR-012` for adult wards) or `onlyRules` to focus on priority checks.
- **Combined medical-record QC**: Install alongside [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) and [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) in the same profile with zero conflicts.

## FAQ

**Q: Will a single `-` in a required field trigger `MR-001`?**
A: No. Per Attachment 1 of `国卫办医发〔2016〕24号`, a standalone `-` is an accepted "not applicable" marker for `MR-001`, though it still counts as a missing signature under `MR-009`.

**Q: If a batch has no surgical procedures, do procedure rules silently pass?**
A: No. `MR-007` explicitly records itself in `skipped` stating that no surgical or procedure records were present.

**Q: Does zero issues guarantee full compliance?**
A: No. It only means executed rules found no literal discrepancies; always review `skipped` and `warnings` (such as unmapped columns) as well.

## Ecosystem & Interoperability

`dsh-medrec-qc` is part of the PerryLink DeepSeek Harness plugin family (99 Apache-2.0 plugins) and pairs with [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) and [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) for inpatient documentation QC. See the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` runs `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained`, and `check:lockfile`. See [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md), and [SECURITY.md](SECURITY.md) for more details. Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
