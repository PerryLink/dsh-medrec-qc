# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Lokales Offline-Plugin (nur lesend)

## Überblick

`dsh-medrec-qc` ist ein lokales, offline arbeitendes Nur-Lese-Plugin für DeepSeek Harness (DSH) für Krankenhaus-Medizincontrolling und QM-Abteilungen. Es liest JSON- oder YAML-Exporte stationärer Krankenakten-Deckblätter (mit chinesischer/englischer Spaltennormalisierung) und prüft `MR-001`–`MR-015` aus `rules/medrec-qc.yaml` (`2026.1`): Pflichtfelder, minutengenaue Aufnahme-/Entlassungszeiten, Verweildauer-Arithmetik, Hauptdiagnose-/Hauptprozedur-Paarung und Codeformat, dreistufige Arztunterschriften, Entlassungsarten, Alters-/Neugeborenengewichtsformat sowie Geschlechts-Diagnose-Hinweise.

![dsh-medrec-qc Tool-Karte](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Schnellstart

1. Plugin in DSH installieren und aktivieren:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. Mitgeliefertes Beispiel (`samples/quickstart/input/MR-001-unsafe.yaml`) im Chat ausführen:

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. Offline-Reproduktion im Repository:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Erwartete Zusammenfassung: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (`samples/quickstart/expected/result.json`).

![Quickstart-Screenshot](docs/assets/quickstart.png)

## Kernfunktionen

- **15 Deckblatt-Regeln (`MR-001`–`MR-015`)**: 10 wörtlich belegte `error`-Regeln, 4 `warn`-Regeln und 1 `info`-Regel.
- **Chinesisch/Englisch-Spaltennormalisierung**: Ordnet Spalten wie `MEDICAL_RECORD_NO`, `ADMISSION_TIME` und `MAIN_DIAGNOSIS_CODE` zu und meldet unbekannte Spalten in `warnings` und `unknownColumns`.
- **Evidenzgestützte Schweregradgrenzen**: Nur wörtlich belegte Regeln geben `error` aus; abgeleitete Regeln sind auf `warn`, Hausvorgaben auf `info` begrenzt.
- **Transparentes `skipped`-Reporting**: Fehlende Spalten sowie Chargen ohne Operationen oder Todesfälle werden begründet unter `skipped` ausgewiesen.
- **Lokal & reproduzierbar**: Kein Netzwerk, kein Modellaufruf, kein Schreiben; gibt `rulesetVersion`, `markdown` und `reportJson` zurück.

## Funktionsweise

![dsh-medrec-qc Workflow](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

Registriert das Einzel-Tool `medrec_qc`. `parseMaterial()` normalisiert auf 21 kanonische Schlüssel, `runCheck()` prüft alle 15 Regeln und `buildView()` erzeugt `markdown` und `reportJson`.

## Befehle, Tools & UI

| Tool | Zweck | Wichtige Parameter |
|---|---|---|
| `medrec_qc` | Formale und arithmetische Prüfung `MR-001`–`MR-015` auf stationären Deckblatt-Exporten | `file`, `material` |

Alle Regeln und Parameter stehen in [docs/configuration.md](docs/configuration.md). Darstellung erfolgt über Standard-DSH-Tool-Karten.

## Konfiguration

Alle 5 Plugin-Schlüssel (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) lassen sich in `cordis.yml` / Profil-Patches konfigurieren; Regelparameter liegen in `rules/medrec-qc.yaml`. Siehe [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Berechtigungen**: Liest nur benannte lokale Dateien (`writes: []`, `network: false`, `external: []`), keine Telemetrie, kein Schreiben ([PRIVACY.md](PRIVACY.md)).
- **Klinische & regulatorische Grenze**: Meldet nur formale und rechnerische Abweichungen, beurteilt keine klinische Richtigkeit und blockiert keine Meldungen. `MR-014` ist ein `warn`-Prüfhinweis.
- **Quellen**: Gestützt auf `国卫办医发〔2016〕24号`, `卫医政发〔2011〕84号` und NHSA-Bekanntmachung Charge 21.
- **Klare Abgrenzung**: Für Pflegedokumentation `dsh-nurse-record-check`, für ICD-Kreuz/Stern-Regeln `dsh-icd-rule-check` verwenden.

## Kompatibilität

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Paketmanager**: `pnpm@11.28.5`
- **Laufzeit**: Vollständig offline unter Windows, macOS und Linux

## Erweiterungen & fortgeschrittene Nutzung

- **Eigene Pflichtfelder ergänzen**: `rules/medrec-qc.yaml` kopieren, `fields` in `MR-001` erweitern und per `rulesFile` laden.
- **Abteilungsspezifische Filter**: `disabledRules` (z. B. `MR-012` auf Erwachsenenstationen deaktivieren) oder `onlyRules` nutzen.
- **Kombiniertes QM**: Koexistiert konfliktfrei mit `dsh-nurse-record-check` und `dsh-icd-rule-check` im selben Profil.

## FAQ

**F: Löst ein einzelnes `-` in einem Pflichtfeld `MR-001` aus?**
A: Nein. Gemäß Anhang 1 von `国卫办医发〔2016〕24号` gilt `-` als gültige „nicht zutreffend“-Markierung für `MR-001`, zählt bei `MR-009` jedoch weiterhin als fehlende Unterschrift.

**F: Werden OP-Regeln stillschweigend bestanden, wenn keine Operationen vorliegen?**
A: Nein. `MR-007` wird explizit mit Begründung unter `skipped` aufgeführt.

**F: Garantiert „0 Abweichungen“ vollständige Konformität?**
A: Nein. Prüfen Sie stets auch `skipped` und `warnings`.

## Ökosystem & Interoperabilität

Teil der PerryLink-Plugin-Familie für DeepSeek Harness, kombinierbar mit `dsh-nurse-record-check` und `dsh-icd-rule-check`. Gesamtkatalog in [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```bash
pnpm install
pnpm run build
pnpm run check
```

Siehe [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) und [SECURITY.md](SECURITY.md). Lizenziert unter [Apache-2.0](LICENSE).
