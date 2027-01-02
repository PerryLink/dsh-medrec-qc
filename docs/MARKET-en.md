# Medical Record Front-Sheet QC (`dsh-medrec-qc`)

An offline, read-only DeepSeek Harness plugin for hospital medical-record departments and quality-control teams. It reads a JSON or YAML inpatient medical-record front-page export (with Chinese and English header normalization) and evaluates `MR-001`–`MR-015` in `rules/medrec-qc.yaml` (`2026.1`) covering required fields, minute-precision admission/discharge timestamps, length-of-stay arithmetic, principal diagnosis/procedure pairing and code format, three-tier physician signatures, discharge disposition codes, age and newborn weight precision, and sex-diagnosis review cues.

## Highlights

- **15 front-page QC rules**: 10 verbatim-cited `error` rules, 4 `warn` rules, and 1 `info` rule with load-time evidence-gated severity caps.
- **Chinese & English header normalization**: Maps national performance-evaluation, health-statistics, and local hospital export headers while reporting unmapped columns in `warnings` and `unknownColumns`.
- **Transparent `skipped` reporting**: Missing columns, batches without procedures, or batches without deceased cases are explicitly recorded in `skipped` with reasons.

## Try This First After Install

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

Bundled sample `samples/quickstart/input/MR-001-unsafe.yaml` outputs `medrec_qc: 1 issue(s) — error 1, warn 0, info 0` and `skipped: 2`.

## Install & Configure

```sh
dsh plugin --profile <name> add dsh-medrec-qc
```

Plugin-level keys: `rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, and `timeoutMs`. See `docs/configuration.md` for all 15 rules and rule-level parameters.

## Security & Scope Boundaries

- **Offline & read-only**: Declares `network: false`, `writes: []`, `external: []` with zero outbound requests, telemetry, or disk writes.
- **Clinical & regulatory boundary**: Grounded in NHC Notice `国卫办医发〔2016〕24号`, MOH Notice `卫医政发〔2011〕84号`, and NHSA Announcement Batch 21. Surfaces literal and arithmetic discrepancies only—never issues clinical or compliance rulings. Pair with `dsh-nurse-record-check` for nursing records and `dsh-icd-rule-check` for ICD dagger/asterisk coding rules.
