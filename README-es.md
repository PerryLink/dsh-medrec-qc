# dsh-medrec-qc

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Complemento local sin conexión de solo lectura
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **6,697** (2026-10-07 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-medrec-qc); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Descripción general

`dsh-medrec-qc` es un complemento local, sin conexión y de solo lectura para DeepSeek Harness (DSH) dirigido a departamentos hospitalarios de historiales médicos y equipos de control de calidad. Lee una exportación de portada de historia clínica hospitalaria en JSON o YAML (un caso de alta por fila, con normalización de encabezados en chino e inglés) y evalúa las reglas `MR-001` a `MR-015` de `rules/medrec-qc.yaml` (`2026.1`), cubriendo campos obligatorios, marcas de tiempo de ingreso/alta al minuto, aritmética de estancia, emparejamiento y formato de diagnóstico/procedimiento principal, firmas médicas de tres niveles, códigos de disposición al alta, formato de edad y peso neonatal, e indicios de revisión sexo-diagnóstico.

![dsh-medrec-qc tool card screenshot](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## Inicio rápido

1. Instala y habilita el complemento en DSH:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. Ejecuta el ejemplo incluido (`samples/quickstart/input/MR-001-unsafe.yaml`) en el chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Para reproducir la salida esperada sin conexión desde el directorio del repositorio:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

Resumen esperado: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (salida completa en `samples/quickstart/expected/result.json`).

![Quickstart screenshot](docs/assets/quickstart.png)

## Capacidades principales

- **15 reglas en las dimensiones de calidad de portada (`MR-001`–`MR-015`)**: 10 reglas `error` con cita literal (campos obligatorios con marcador `-`, marcas de tiempo al minuto, recálculo de estancia, emparejamiento y formatos ICD-10 / ICD-9-CM-3, firmas médicas de tres niveles y códigos de alta), 4 reglas `warn` (fracciones de edad/mes, precisión de 10 g en peso neonatal, aviso de recuento de diagnósticos secundarios y revisión sexo-diagnóstico) y 1 regla `info` (alineación de hora de alta por fallecimiento).
- **Mapeo de encabezados en chino e inglés**: Mapea encabezados de evaluación nacional, estadísticas sanitarias y exportaciones hospitalarias locales (incluidas claves ASCII como `MEDICAL_RECORD_NO`, `ADMISSION_TIME`, `MAIN_DIAGNOSIS_CODE`) mediante un diccionario compartido, informando columnas no mapeadas en `warnings` y `unknownColumns`.
- **Topes de severidad basados en evidencia**: Solo las reglas respaldadas por extractos literales pueden emitir `error`; `derived-from-principle` se limita a `warn` e `institutional-configuration` a `info`, aplicado al cargar el conjunto de reglas.
- **Informe transparente de `skipped`**: Columnas ausentes, lotes sin cirugías o lotes sin fallecimientos se registran explícitamente en `skipped` con sus motivos.
- **Local y reproducible**: Cero llamadas a red, cero invocaciones a modelos y cero escritura en disco; devuelve `rulesetVersion`, `markdown` y `reportJson`.

## Cómo funciona

![dsh-medrec-qc workflow diagram](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

El complemento registra una única herramienta, `medrec_qc`. Los datos exportados se normalizan con `parseMaterial()` en 21 claves canónicas, se evalúan con `runCheck()` frente a las 15 reglas de `rules/medrec-qc.yaml`, enrutando las comprobaciones no aplicables a `skipped[]`, y se proyectan con `buildView()` en `markdown` legible y `reportJson` estructurado.

## Comandos, herramientas e interfaz

| Herramienta | Propósito | Parámetros clave |
|---|---|---|
| `medrec_qc` | Ejecutar comprobaciones formales y aritméticas `MR-001`–`MR-015` sobre exportaciones de portada hospitalaria | `file`, `material` |

Consulta [docs/configuration.md](docs/configuration.md) para todas las claves de configuración, la tabla de 15 reglas, parámetros y normas citadas. El complemento se renderiza mediante tarjetas de herramienta estándar de DSH sin paneles UI ni comandos de barra personalizados.

## Configuración

Las 5 claves de configuración (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) se configuran en `cordis.yml` / parches de perfil. Los parámetros por regla (campos obligatorios de `MR-001`, patrones de edad de `MR-011`, límite de diagnósticos secundarios de `MR-013`, terminología sexo-diagnóstico de `MR-014`) se mantienen en `rules/medrec-qc.yaml`. Consulta [docs/configuration.md](docs/configuration.md) para más detalles.

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos**: Lee únicamente archivos locales indicados por el usuario (`writes: []`, `network: false`, `external: []`). No realiza solicitudes de red, no envía telemetría, no escribe en disco y mantiene todos los datos en local (consulta [PRIVACY.md](PRIVACY.md)).
- **Límite clínico y normativo**: Solo señala discrepancias literales y aritméticas; no juzga la precisión clínica, no emite dictámenes de cumplimiento ni bloquea informes. `MR-014` (desajuste sexo-diagnóstico) es estrictamente una señal de revisión `warn`.
- **Procedencia de citas**: Basado en la Notificación NHC `国卫办医发〔2016〕24号`, la Notificación MOH `卫医政发〔2011〕84号` y el Anuncio NHSA Lote 21; los registros de verificación de la nota al pie del Anexo 1 de `MR-001` se archivan en `rules/evidence/`.
- **Separación clara de alcance**: Cubre solo exportaciones de portada hospitalaria; usa [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) para registros de enfermería y [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para reglas de codificación ICD daga/asterisco.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25`
- **Gestor de paquetes**: `pnpm@11.7.0`
- **Entorno de ejecución**: Ejecución local completamente sin conexión en Windows, macOS y Linux

## Extensiones y uso avanzado

- **Añadir campos obligatorios propios del hospital**: Copia `rules/medrec-qc.yaml`, amplía la lista `fields` de `MR-001` y cárgala mediante `rulesFile`.
- **Conjuntos de reglas por servicio**: Usa `disabledRules` (por ejemplo, desactivando `MR-012` en plantas de adultos) o `onlyRules` para centrarte en comprobaciones prioritarias.
- **Control de calidad combinado**: Instala junto con [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) y [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) en el mismo perfil sin conflictos.

## Preguntas frecuentes

**P: ¿Un `-` único en un campo obligatorio activa `MR-001`?**
R: No. Según el Anexo 1 de `国卫办医发〔2016〕24号`, un `-` independiente es un marcador válido de "no aplicable" para `MR-001`, aunque sigue contando como firma faltante en `MR-009`.

**P: Si un lote no tiene procedimientos quirúrgicos, ¿las reglas de procedimiento se aprueban en silencio?**
R: No. `MR-007` se registra explícitamente en `skipped` indicando que no había registros quirúrgicos o de procedimiento.

**P: ¿Cero problemas garantiza el cumplimiento total?**
R: No. Solo significa que las reglas ejecutadas no hallaron discrepancias literales; revisa siempre también `skipped` y `warnings` (como columnas no mapeadas).

## Ecosistema e interoperabilidad

`dsh-medrec-qc` forma parte de la familia de complementos DeepSeek Harness de PerryLink (99 complementos Apache-2.0) y se combina con [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) y [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para el control de calidad documental hospitalario. Consulta el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` ejecuta `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` y `check:lockfile`. Consulta [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) y [SECURITY.md](SECURITY.md) para más detalles. Licencia [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
