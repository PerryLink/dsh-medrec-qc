# dsh-medrec-qc

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Plugin local de solo lectura sin conexión

## Descripción general

`dsh-medrec-qc` es un plugin local, sin conexión y de solo lectura para DeepSeek Harness (DSH) diseñado para departamentos de registros médicos y control de calidad hospitalario. Lee exportaciones JSON o YAML de portadas de historias clínicas (con normalización de encabezados en chino e inglés) y evalúa las reglas `MR-001`–`MR-015` en `rules/medrec-qc.yaml` (`2026.1`): campos obligatorios, marcas de tiempo al minuto, aritmética de días de estancia, emparejamiento y formato de diagnóstico/procedimiento principal, firmas médicas de tres niveles, códigos de alta, edad/peso neonatal e indicios de sexo-diagnóstico.

![Tarjeta de herramienta dsh-medrec-qc](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Inicio rápido

1. Instala y habilita el plugin en DSH:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. Ejecuta el ejemplo incluido (`samples/quickstart/input/MR-001-unsafe.yaml`) en el chat:

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. Para reproducir el resultado esperado sin conexión desde el repositorio:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Resumen esperado: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (`samples/quickstart/expected/result.json`).

![Captura quickstart](docs/assets/quickstart.png)

## Capacidades principales

- **15 reglas de control de portada (`MR-001`–`MR-015`)**: 10 reglas `error` con cita textual, 4 reglas `warn` y 1 regla `info`.
- **Normalización de encabezados chino/inglés**: Mapea columnas como `MEDICAL_RECORD_NO`, `ADMISSION_TIME` y `MAIN_DIAGNOSIS_CODE`, informando columnas no mapeadas en `warnings` y `unknownColumns`.
- **Topes de severidad por evidencia**: Solo reglas con extractos textuales emiten `error`; las derivadas de principios se limitan a `warn` y la configuración institucional a `info`.
- **Informe transparente de `skipped`**: Columnas faltantes o lotes sin cirugías/fallecimientos se registran explícitamente en `skipped`.
- **Local y reproducible**: Sin red, sin llamadas a modelos ni escritura en disco; devuelve `rulesetVersion`, `markdown` y `reportJson`.

## Cómo funciona

![Diagrama de flujo dsh-medrec-qc](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

Registra una única herramienta `medrec_qc`. `parseMaterial()` normaliza a 21 claves canónicas, `runCheck()` evalúa las 15 reglas y `buildView()` proyecta `markdown` y `reportJson`.

## Comandos, herramientas e interfaz

| Herramienta | Propósito | Parámetros clave |
|---|---|---|
| `medrec_qc` | Ejecuta comprobaciones formales y aritméticas `MR-001`–`MR-015` en portadas clínicas | `file`, `material` |

Consulta [docs/configuration.md](docs/configuration.md) para el catálogo completo. Se muestra mediante tarjetas estándar de DSH.

## Configuración

Las 5 claves del plugin (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) se configuran en `cordis.yml` / profile patches; los parámetros por regla residen en `rules/medrec-qc.yaml`. Ver [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos**: Lee solo archivos locales indicados (`writes: []`, `network: false`, `external: []`), sin telemetría ni escritura en disco ([PRIVACY.md](PRIVACY.md)).
- **Límite clínico y normativo**: Solo reporta discrepancias literales y aritméticas; no juzga precisión clínica ni bloquea notificaciones. `MR-014` es solo una advertencia `warn`.
- **Trazabilidad normativa**: Basado en `国卫办医发〔2016〕24号`, `卫医政发〔2011〕84号` y el Anuncio Lote 21 de la NHSA.
- **Separación de alcance**: Usa `dsh-nurse-record-check` para registros de enfermería y `dsh-icd-rule-check` para reglas ICD daga/asterisco.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Gestor de paquetes**: `pnpm@11.28.5`
- **Entorno**: Ejecución local offline en Windows, macOS y Linux

## Extensiones y uso avanzado

- **Añadir campos obligatorios locales**: Copia `rules/medrec-qc.yaml`, amplía `fields` en `MR-001` y cárgalo con `rulesFile`.
- **Filtrado por servicio**: Usa `disabledRules` (por ejemplo `MR-012` en salas de adultos) u `onlyRules`.
- **QC clínica combinada**: Convive sin conflictos con `dsh-nurse-record-check` y `dsh-icd-rule-check` en el mismo perfil.

## FAQ

**P: ¿Un guion único `-` en un campo obligatorio dispara `MR-001`?**
R: No. Según el Anexo 1 de `国卫办医发〔2016〕24号`, un `-` se acepta como "no aplica" en `MR-001`, aunque en `MR-009` sigue contando como firma faltante.

**P: Si un lote no tiene cirugías, ¿las reglas quirúrgicas pasan en silencio?**
R: No. `MR-007` se registra explícitamente en `skipped` con su motivo.

**P: ¿Cero hallazgos garantiza cumplimiento total?**
R: No. Revisa siempre `skipped` y `warnings` junto con el conteo de hallazgos.

## Ecosistema e interoperabilidad

Parte de la familia de plugins DeepSeek Harness de PerryLink, complementaria a `dsh-nurse-record-check` y `dsh-icd-rule-check`. Catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run build
pnpm run check
```

Consulta [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) y [SECURITY.md](SECURITY.md). Licencia [Apache-2.0](LICENSE).
