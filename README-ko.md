# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 오프라인 읽기 전용 로컬 플러그인

## 개요

`dsh-medrec-qc`는 병원 의무기록실과 질 관리팀을 위한 DeepSeek Harness(DSH) 오프라인 읽기 전용 점검 플러그인입니다. JSON 또는 YAML 형식의 입원 의무기록 표지 내보내기(중·영문 헤더 정규화 지원)를 읽어 `rules/medrec-qc.yaml`(`MR-001`–`MR-015`, 버전 `2026.1`)으로 필수 항목, 분 단위 입·퇴원 시각, 재원일수 산술, 주진단/주수술 쌍 및 코드 형식, 3단계 의사 서명, 퇴원 방식 코드, 연령 및 신생아 체중 정밀도, 성별-진단 검토 안내를 점검합니다.

![dsh-medrec-qc 도구 카드](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## 빠른 시작

1. DSH에서 플러그인을 설치하고 활성화합니다.

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. 대화에서 기본 샘플(`samples/quickstart/input/MR-001-unsafe.yaml`)을 실행합니다.

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. 로컬 저장소에서 오프라인 재현하려면 다음을 실행합니다.

```bash
pnpm run build && node samples/quickstart/run.mjs
```

예상 요약: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2`(상세 결과는 `samples/quickstart/expected/result.json`).

![빠른 시작 실행 스크린샷](docs/assets/quickstart.png)

## 핵심 기능

- **15개 규칙으로 표지 전 요소 점검(`MR-001`–`MR-015`)**: 원문 인용 기반 `error` 10개, `warn` 4개, `info` 1개.
- **중·영문 헤더 자동 정규화**: `MEDICAL_RECORD_NO`, `ADMISSION_TIME`, `MAIN_DIAGNOSIS_CODE` 등을 자동 매핑하며 미매핑 열은 `warnings`와 `unknownColumns`에 기록합니다.
- **근거 계층별 심각도 상한**: 원문 조항이 있는 규칙만 `error`를 허용하며 원칙 도출은 `warn`, 기관 설정은 `info`로 제한합니다.
- **투명한 `skipped` 보고**: 누락 열, 수술 기록 없음, 사망 사례 없음 시 사유와 함께 `skipped`에 기록합니다.
- **완전 로컬 재현성**: 네트워크·모델 호출·디스크 쓰기 없이 `rulesetVersion`, `markdown`, `reportJson`을 반환합니다.

## 동작 방식

![dsh-medrec-qc 워크플로](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

단일 도구 `medrec_qc`를 등록합니다. `parseMaterial()`로 21개 표준 키로 정규화한 뒤 `runCheck()`로 15개 규칙을 평가하고 `buildView()`로 `markdown`과 `reportJson`을 생성합니다.

## 명령어, 도구 및 UI

| 도구명 | 용도 | 주요 매개변수 |
|---|---|---|
| `medrec_qc` | 입원 의무기록 표지 내보내기에 대한 `MR-001`–`MR-015` 형식·산술 점검 | `file`, `material` |

전체 규칙과 매개변수는 [docs/configuration.md](docs/configuration.md)를 참고하세요. DSH 표준 도구 카드로 표시됩니다.

## 구성

5개 플러그인 구성 키(`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`)를 `cordis.yml`/프로파일 패치에서 조정할 수 있으며, 규칙별 매개변수는 `rules/medrec-qc.yaml`에서 관리합니다. 자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 보안 경계, 권한 및 알려진 제한사항

- **권한**: 사용자가 지정한 로컬 파일만 읽기(`writes: []`, `network: false`, `external: []`). 네트워크·원격측정·쓰기 없음([PRIVACY.md](PRIVACY.md)).
- **임상 및 규제 경계**: 문자·산술 차이만 보고하며 임상 진단의 적정성 판정이나 보고 차단을 수행하지 않습니다. `MR-014`는 `warn` 수준 검토 안내입니다.
- **근거 문서**: 국위판의발〔2016〕24호, 위의정발〔2011〕84호, 국가의료보험국 공고(제21차).
- **역할 분담**: 간호 기록은 `dsh-nurse-record-check`, ICD 검표/별표 쌍은 `dsh-icd-rule-check`를 사용하세요.

## 호환성

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **패키지 관리자**: `pnpm@11.28.5`
- **실행 환경**: 완전 오프라인(Windows / macOS / Linux)

## 확장 및 고급 사용법

- **병원별 필수 항목 추가**: `rules/medrec-qc.yaml`을 복사해 `MR-001`의 `fields`에 추가하고 `rulesFile`로 로드하세요.
- **진료과별 맞춤 필터**: `disabledRules`(예: 성인 병동에서 `MR-012` 비활성화) 또는 `onlyRules`를 활용하세요.
- **의료 문서 플러그인 협업**: `dsh-nurse-record-check`, `dsh-icd-rule-check`와 동일 프로파일에서 충돌 없이 공존합니다.

## FAQ

**Q: 필수 항목에 단일 `-`가 입력되면 `MR-001` 오류가 발생하나요?**
A: 아니요. 국위판의발〔2016〕24호 부속서 1 주석에 따라 해당 없음 표시로 허용됩니다(단, `MR-009` 의사 서명에서는 `-`가 서명 누락으로 간주됩니다).

**Q: 수술 기록이 없는 배치에서 수술 규칙이 조용히 통과되나요?**
A: 아니요. `MR-007`이 사유와 함께 `skipped`에 명시적으로 기록됩니다.

**Q: 차이가 0건이면 완전 적합을 의미하나요?**
A: 아닙니다. 반드시 `skipped`와 `warnings`도 함께 확인하세요.

## 생태계 및 상호운용성

PerryLink DeepSeek Harness 플러그인 제품군에 속하며 `dsh-nurse-record-check`, `dsh-icd-rule-check`와 함께 입원 의무기록 품질 관리 체인을 구성합니다. 전체 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

```bash
pnpm install
pnpm run build
pnpm run check
```

[TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md)를 참고하세요. [Apache-2.0](LICENSE) 라이선스로 배포됩니다.
