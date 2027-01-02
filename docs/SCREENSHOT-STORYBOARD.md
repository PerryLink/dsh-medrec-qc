# Screenshot Storyboard — `dsh-medrec-qc`

## Existing Verified Assets (Preserve Untouched)

- `docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png`: Tool card output for `medrec_qc`.
- `docs/assets/quickstart.png`: Quickstart sample output against `samples/quickstart/input/MR-001-unsafe.yaml`.
- `docs/assets/dsh-medrec-qc-flow-v5-light.svg`: Inpatient front-page QC workflow diagram.

## Capture Plan for Future Refresh (1440x900, Sanitized)

1. **Quickstart Audit Card (`1440x900`)**: Run `medrec_qc` on `samples/quickstart/input/MR-001-unsafe.yaml`; show `1 issue(s) — error 1, warn 0, info 0` and `skipped: 2` with verbatim clause citations.
2. **Header Normalization & Unknown Columns**: Run on an English ASCII-header export (`MEDICAL_RECORD_NO`, `ADMISSION_TIME`) showing canonical mapping plus `unknownColumns` in `warnings`.
3. **Ward-Specific Rule Pruning**: Show `disabledRules: [MR-012]` for adult wards alongside `dsh-icd-rule-check` and `dsh-nurse-record-check`.
