# dsh-medrec-qc

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Plugin local offline somente leitura
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **6,697** (2026-10-07 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-medrec-qc); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Visão geral

`dsh-medrec-qc` é um plugin local, offline e somente leitura para DeepSeek Harness (DSH) voltado a departamentos de prontuário médico hospitalar e equipes de controle de qualidade. Ele lê uma exportação de folha de rosto de prontuário de internação em JSON ou YAML (um caso de alta por linha, com normalização de cabeçalhos em chinês e inglês) e avalia as regras `MR-001` a `MR-015` em `rules/medrec-qc.yaml` (`2026.1`), cobrindo campos obrigatórios, timestamps de admissão/alta ao minuto, aritmética de tempo de permanência, pareamento e formato de diagnóstico/procedimento principal, assinaturas médicas em três níveis, códigos de alta, formatação de idade e peso neonatal, e pistas de revisão sexo-diagnóstico.

![dsh-medrec-qc tool card screenshot](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Início rápido

1. Instale e habilite o plugin no DSH:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. Execute o exemplo incluído (`samples/quickstart/input/MR-001-unsafe.yaml`) no chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Para reproduzir a saída esperada offline a partir do diretório do repositório:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Resumo esperado: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (saída completa em `samples/quickstart/expected/result.json`).

![Quickstart screenshot](docs/assets/quickstart.png)

## Principais recursos

- **15 regras em dimensões de qualidade da folha de rosto (`MR-001`–`MR-015`)**: 10 regras `error` com citação literal (campos obrigatórios com marcador `-`, timestamps ao minuto, recálculo de permanência, pareamento e formatos ICD-10 / ICD-9-CM-3, assinaturas médicas em três níveis e códigos de alta), 4 regras `warn` (frações de idade/mês, precisão de 10 g no peso neonatal, pista de contagem de diagnósticos secundários e revisão sexo-diagnóstico) e 1 regra `info` (alinhamento de horário de alta por óbito).
- **Mapeamento de cabeçalhos em chinês e inglês**: Mapeia cabeçalhos de avaliação nacional, estatísticas de saúde e exportações hospitalares locais (incluindo chaves ASCII como `MEDICAL_RECORD_NO`, `ADMISSION_TIME`, `MAIN_DIAGNOSIS_CODE`) via dicionário compartilhado, reportando colunas não mapeadas em `warnings` e `unknownColumns`.
- **Tetos de severidade baseados em evidência**: Apenas regras apoiadas por trechos literais podem emitir `error`; `derived-from-principle` é limitada a `warn` e `institutional-configuration` a `info`, aplicado no carregamento do conjunto de regras.
- **Relatório transparente de `skipped`**: Colunas ausentes, lotes sem registros cirúrgicos ou lotes sem óbitos são registrados explicitamente em `skipped` com seus motivos.
- **Local e reproduzível**: Zero chamadas de rede, zero invocações de modelo e zero gravações em disco; retorna `rulesetVersion`, `markdown` e `reportJson`.

## Como funciona

![dsh-medrec-qc workflow diagram](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

O plugin registra uma única ferramenta, `medrec_qc`. Os dados exportados são normalizados por `parseMaterial()` em 21 chaves canônicas, avaliados por `runCheck()` frente às 15 regras em `rules/medrec-qc.yaml`, com verificações não aplicáveis direcionadas para `skipped[]`, e projetados por `buildView()` em `markdown` legível e `reportJson` estruturado.

## Comandos, ferramentas e UI

| Ferramenta | Finalidade | Parâmetros principais |
|---|---|---|
| `medrec_qc` | Executar verificações formais e aritméticas `MR-001`–`MR-015` em exportações de folha de rosto hospitalar | `file`, `material` |

Consulte [docs/configuration.md](docs/configuration.md) para todas as chaves de configuração, a tabela de 15 regras, parâmetros e normas citadas. O plugin renderiza via cartões de ferramenta padrão do DSH sem adicionar painéis UI ou comandos slash personalizados.

## Configuração

Todas as 5 chaves de configuração (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) são configuráveis via `cordis.yml` / patches de perfil. Parâmetros por regra (campos obrigatórios de `MR-001`, padrões de idade de `MR-011`, limite de diagnósticos secundários de `MR-013`, terminologia sexo-diagnóstico de `MR-014`) são mantidos em `rules/medrec-qc.yaml`. Veja [docs/configuration.md](docs/configuration.md) para detalhes completos.

## Limites de segurança, permissões e limitações conhecidas

- **Permissões**: Lê apenas arquivos locais especificados pelo usuário (`writes: []`, `network: false`, `external: []`). Não faz requisições de rede, não envia telemetria, não grava em disco e mantém todos os dados locais (veja [PRIVACY.md](PRIVACY.md)).
- **Limite clínico e regulatório**: Aponta apenas divergências literais e aritméticas; não julga precisão clínica, não emite decisões de conformidade nem bloqueia envios. `MR-014` (incompatibilidade sexo-diagnóstico) é estritamente uma pista de revisão `warn`.
- **Procedência de citações**: Baseado na Notificação NHC `国卫办医发〔2016〕24号`, Notificação MOH `卫医政发〔2011〕84号` e Anúncio NHSA Lote 21; logs de verificação da nota de rodapé do Anexo 1 de `MR-001` ficam em `rules/evidence/`.
- **Separação clara de escopo**: Cobre apenas exportações de folha de rosto hospitalar; use [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) para registros de enfermagem e [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para regras de codificação ICD adaga/asterisco.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25`
- **Gerenciador de pacotes**: `pnpm@11.7.0`
- **Runtime**: Execução local totalmente offline em Windows, macOS e Linux

## Extensões e uso avançado

- **Adicionar campos obrigatórios do hospital**: Copie `rules/medrec-qc.yaml`, estenda a lista `fields` de `MR-001` e carregue via `rulesFile`.
- **Conjuntos de regras por setor**: Use `disabledRules` (por exemplo, desativando `MR-012` em enfermarias adultas) ou `onlyRules` para focar em verificações prioritárias.
- **Controle de qualidade combinado**: Instale junto com [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) e [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) no mesmo perfil sem conflitos.

## Perguntas frequentes

**P: Um `-` isolado em um campo obrigatório aciona `MR-001`?**
R: Não. Pelo Anexo 1 de `国卫办医发〔2016〕24号`, um `-` isolado é aceito como "não aplicável" em `MR-001`, embora ainda conte como assinatura ausente em `MR-009`.

**P: Se um lote não tiver procedimentos cirúrgicos, as regras de procedimento passam silenciosamente?**
R: Não. `MR-007` se registra explicitamente em `skipped` informando que não havia registros cirúrgicos ou de procedimento.

**P: Zero problemas garante conformidade total?**
R: Não. Significa apenas que as regras executadas não encontraram divergências literais; revise sempre `skipped` e `warnings` (como colunas não mapeadas).

## Ecossistema e interoperabilidade

`dsh-medrec-qc` faz parte da família de plugins DeepSeek Harness de PerryLink (99 plugins Apache-2.0) e combina com [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) e [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para controle de qualidade documental hospitalar. Veja o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` executa `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` e `check:lockfile`. Veja [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) e [SECURITY.md](SECURITY.md) para mais detalhes. Licenciado sob [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
