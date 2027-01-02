# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Plugin local somente leitura e offline

## Visão geral

`dsh-medrec-qc` é um plugin local, offline e somente leitura para DeepSeek Harness (DSH) voltado a setores de prontuário médico e controle de qualidade hospitalar. Lê exportações JSON ou YAML de capas de prontuário de internação (com normalização de cabeçalhos em chinês e inglês) e avalia `MR-001`–`MR-015` em `rules/medrec-qc.yaml` (`2026.1`): campos obrigatórios, horários ao minuto, aritmética de dias de internação, pareamento e formato de diagnóstico/procedimento principal, assinaturas médicas em três níveis, códigos de alta, idade/peso neonatal e indícios sexo-diagnóstico.

![Cartão de ferramenta dsh-medrec-qc](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Início rápido

1. Instale e ative o plugin no DSH:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. Execute a amostra incluída (`samples/quickstart/input/MR-001-unsafe.yaml`) no chat:

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. Para reproduzir offline a partir do repositório:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Resumo esperado: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (`samples/quickstart/expected/result.json`).

![Captura quickstart](docs/assets/quickstart.png)

## Principais recursos

- **15 regras de controle da capa (`MR-001`–`MR-015`)**: 10 regras `error` com citação literal, 4 regras `warn` e 1 regra `info`.
- **Normalização de cabeçalhos chinês/inglês**: Mapeia colunas como `MEDICAL_RECORD_NO`, `ADMISSION_TIME` e `MAIN_DIAGNOSIS_CODE`, reportando colunas não mapeadas em `warnings` e `unknownColumns`.
- **Tetos de severidade por evidência**: Apenas regras com citação literal emitem `error`; princípios derivam em `warn` e configurações institucionais em `info`.
- **Relatório transparente de `skipped`**: Colunas ausentes ou lotes sem cirurgias/óbitos aparecem explicitamente em `skipped`.
- **Local e reproduzível**: Sem rede, sem chamadas de modelo nem gravação em disco; retorna `rulesetVersion`, `markdown` e `reportJson`.

## Como funciona

![Fluxograma dsh-medrec-qc](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

Registra uma única ferramenta `medrec_qc`. `parseMaterial()` normaliza para 21 chaves canônicas, `runCheck()` avalia as 15 regras e `buildView()` gera `markdown` e `reportJson`.

## Comandos, ferramentas e interface

| Ferramenta | Finalidade | Parâmetros principais |
|---|---|---|
| `medrec_qc` | Executa checagens formais e aritméticas `MR-001`–`MR-015` em capas de prontuário | `file`, `material` |

Veja [docs/configuration.md](docs/configuration.md) para detalhes completos. Renderiza via cartões padrão do DSH.

## Configuração

As 5 chaves do plugin (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) são configuradas em `cordis.yml` / profile patches; parâmetros de regra ficam em `rules/medrec-qc.yaml`. Veja [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Permissões**: Lê apenas arquivos locais especificados (`writes: []`, `network: false`, `external: []`), sem telemetria nem escrita em disco ([PRIVACY.md](PRIVACY.md)).
- **Limite clínico e regulatório**: Aponta apenas discrepâncias literais e aritméticas, sem parecer clínico nem bloqueio de envio. `MR-014` é apenas um alerta `warn`.
- **Fontes normativas**: Baseado em `国卫办医发〔2016〕24号`, `卫医政发〔2011〕84号` e Anúncio Lote 21 da NHSA.
- **Separação de escopo**: Use `dsh-nurse-record-check` para registros de enfermagem e `dsh-icd-rule-check` para regras ICD adaga/asterisco.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Gerenciador de pacotes**: `pnpm@11.28.5`
- **Runtime**: Execução local offline em Windows, macOS e Linux

## Extensões e uso avançado

- **Adicionar campos obrigatórios do hospital**: Copie `rules/medrec-qc.yaml`, amplie `fields` na `MR-001` e carregue via `rulesFile`.
- **Filtro por setor**: Use `disabledRules` (ex.: desativar `MR-012` em alas adultas) ou `onlyRules`.
- **QC clínica integrada**: Funciona no mesmo perfil com `dsh-nurse-record-check` e `dsh-icd-rule-check` sem conflitos.

## FAQ

**P: Um único `-` em campo obrigatório dispara `MR-001`?**
R: Não. Pelo Anexo 1 de `国卫办医发〔2016〕24号`, `-` é aceito como "não aplicável" em `MR-001`, embora em `MR-009` continue contando como assinatura ausente.

**P: Se um lote não tiver cirurgias, as regras cirúrgicas passam em silêncio?**
R: Não. `MR-007` entra explicitamente em `skipped` com justificativa.

**P: Zero divergências garante conformidade total?**
R: Não. Revise sempre `skipped` e `warnings` em conjunto.

## Ecossistema e interoperabilidade

Parte da família de plugins DeepSeek Harness da PerryLink, combinando-se com `dsh-nurse-record-check` e `dsh-icd-rule-check`. Catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run build
pnpm run check
```

Consulte [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) e [SECURITY.md](SECURITY.md). Licença [Apache-2.0](LICENSE).
