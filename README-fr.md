# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Plugin local hors ligne en lecture seule

## Aperçu

`dsh-medrec-qc` est un plugin DeepSeek Harness (DSH) local, hors ligne et en lecture seule pour les services d'information médicale et d'assurance qualité hospitalière. Il lit un export JSON ou YAML de fiches de synthèse d'hospitalisation (normalisation des en-têtes chinois et anglais) et évalue `MR-001`–`MR-015` dans `rules/medrec-qc.yaml` (`2026.1`) : champs obligatoires, horodatages à la minute, calcul de durée de séjour, appariement et format diagnostic/acte principal, signatures médicales à trois niveaux, codes de sortie, âge/poids néonatal et alertes sexe-diagnostic.

![Carte outil dsh-medrec-qc](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Démarrage rapide

1. Installer et activer le plugin dans DSH :

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. Lancer l'exemple fourni (`samples/quickstart/input/MR-001-unsafe.yaml`) dans le chat :

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. Pour reproduire localement hors ligne depuis le dépôt :

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Résumé attendu : `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (`samples/quickstart/expected/result.json`).

![Capture quickstart](docs/assets/quickstart.png)

## Capacités principales

- **15 règles couvrant la fiche d'hospitalisation (`MR-001`–`MR-015`)** : 10 règles `error` citées mot pour mot, 4 règles `warn` et 1 règle `info`.
- **Normalisation d'en-têtes chinois/anglais** : Mappe `MEDICAL_RECORD_NO`, `ADMISSION_TIME`, `MAIN_DIAGNOSIS_CODE`, etc., et signale les colonnes non mappées dans `warnings` et `unknownColumns`.
- **Plafonds de sévérité fondés sur preuve** : Seules les clauses littérales autorisent `error` ; les principes plafonnent à `warn` et la configuration locale à `info`.
- **Rapport `skipped` transparent** : Les colonnes absentes ou lots sans chirurgie/décès sont listés dans `skipped` avec motif.
- **Local et reproductible** : Zéro réseau, zéro appel modèle, zéro écriture disque ; renvoie `rulesetVersion`, `markdown` et `reportJson`.

## Fonctionnement

![Workflow dsh-medrec-qc](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

Enregistre un unique outil `medrec_qc`. `parseMaterial()` normalise vers 21 clés canoniques, `runCheck()` exécute les 15 règles et `buildView()` génère `markdown` et `reportJson`.

## Commandes, outils et interface

| Outil | Rôle | Paramètres clés |
|---|---|---|
| `medrec_qc` | Exécute les contrôles formels et arithmétiques `MR-001`–`MR-015` sur les fiches d'hospitalisation | `file`, `material` |

Voir [docs/configuration.md](docs/configuration.md) pour le détail complet. Rendu via les cartes outil standard DSH.

## Configuration

Les 5 clés du plugin (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) se règlent dans `cordis.yml` / profile patches ; les paramètres par règle figurent dans `rules/medrec-qc.yaml`. Voir [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et limitations connues

- **Permissions** : Lecture seule des fichiers locaux indiqués (`writes: []`, `network: false`, `external: []`), sans télémétrie ni écriture disque ([PRIVACY.md](PRIVACY.md)).
- **Limite clinique et réglementaire** : Signale uniquement les écarts littéraux et arithmétiques sans jugement clinique ni blocage de transmission. `MR-014` reste un avertissement `warn`.
- **Sources** : Appuyé sur `国卫办医发〔2016〕24号`, `卫医政发〔2011〕84号` et l'Annonce Lot 21 de la NHSA.
- **Périmètre distinct** : Utilisez `dsh-nurse-record-check` pour les dossiers infirmiers et `dsh-icd-rule-check` pour les règles ICD dague/astérisque.

## Compatibilité

- **DeepSeek Harness** : `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js** : `^24.22.3 || >=26.13.1`
- **Gestionnaire de paquets** : `pnpm@11.28.5`
- **Runtime** : Exécution locale hors ligne sous Windows, macOS et Linux

## Extensions et usage avancé

- **Champs obligatoires locaux** : Copiez `rules/medrec-qc.yaml`, complétez `fields` dans `MR-001` et chargez via `rulesFile`.
- **Filtrage par service** : Utilisez `disabledRules` (ex. désactiver `MR-012` en service adulte) ou `onlyRules`.
- **Chaîne qualité médicale** : Fonctionne avec `dsh-nurse-record-check` et `dsh-icd-rule-check` dans le même profil sans conflit.

## FAQ

**Q : Un tiret unique `-` dans un champ obligatoire déclenche-t-il `MR-001` ?**
R : Non. Selon l'Annexe 1 de `国卫办医发〔2016〕24号`, `-` vaut « sans objet » pour `MR-001`, mais reste une signature manquante pour `MR-009`.

**Q : Si un lot ne contient aucune chirurgie, les règles opératoires passent-elles en silence ?**
R : Non. `MR-007` figure explicitement dans `skipped` avec la raison.

**Q : Zéro écart garantit-il la conformité totale ?**
R : Non. Vérifiez toujours `skipped` et `warnings` en parallèle.

## Écosystème et interopérabilité

Membre de la famille de plugins DeepSeek Harness de PerryLink, complémentaire à `dsh-nurse-record-check` et `dsh-icd-rule-check`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```bash
pnpm install
pnpm run build
pnpm run check
```

Voir [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) et [SECURITY.md](SECURITY.md). Licence [Apache-2.0](LICENSE).
