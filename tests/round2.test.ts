import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadRuleset } from '../src/shared/ruleset.ts'
import { parseMaterial } from '../src/parse.ts'
import { runCheck } from '../src/check.ts'
import { buildView } from '../src/view.ts'
import type { Ruleset } from '../src/shared/rules.ts'

const here = dirname(fileURLToPath(import.meta.url))
const rulesPath = join(here, '..', 'rules', 'medrec-qc.yaml')

function options(onlyRules: string[] = []) {
  return {
    plugin: 'dsh-medrec-qc',
    checkedAt: '2026-12-14T00:00:00.000Z',
    disabledRules: [],
    onlyRules,
  }
}

async function loadPack(): Promise<Ruleset> {
  return loadRuleset(await readFile(rulesPath, 'utf8'))
}

async function run(material: unknown, onlyRules: string[] = []) {
  return runCheck(parseMaterial(JSON.stringify(material), 'inline'), await loadPack(), options(onlyRules))
}

describe('round 2: warnings, guard and allowDash', () => {
  it('includes parser warnings in the report and view', async () => {
    const report = await run({ cases: [{ 病案号: 'A-1' }] })
    expect(report.warnings.length).toBeGreaterThan(0)
    const view = buildView(report)
    expect(view.warnings).toEqual(report.warnings)
    expect(view.markdown).toContain('材料解析提示')
  })

  it('guards generated labels but not material text', async () => {
    const report = await run({ cases: [{ 离院方式: 'Z' }] })
    const view = buildView({ ...report, target: '不合规材料', warnings: ['材料含违规字样'] })
    expect(view.markdown).toContain('不合规材料')
    expect(view.warnings).toEqual(['材料含违规字样'])
    const materialProbe = {
      id: 'material-probe',
      ruleId: 'PROBE-002',
      severity: 'warn' as const,
      locator: {},
      found: '材料原文含违规字样',
      expected: '字段应填写',
      basis: '依据说明',
    }
    const materialView = buildView({ ...report, issues: [...report.issues, materialProbe] })
    expect(materialView.markdown).toContain('材料原文含违规字样')
    const authorProbe = {
      id: 'author-probe',
      ruleId: 'PROBE-001',
      severity: 'warn' as const,
      locator: {},
      found: '材料原文',
      expected: '该材料构成违规',
      basis: '探针',
    }
    expect(() => buildView({ ...report, issues: [...report.issues, authorProbe] })).toThrow(/forbidden/)
    expect(() => buildView({ ...report, plugin: '违规插件' })).toThrow(/forbidden/)
  })

  it('reports a dash when allowDash is disabled', async () => {
    const pack = await loadPack()
    const ruleset: Ruleset = {
      ...pack,
      rules: pack.rules.map((rule) =>
        rule.id === 'MR-001' ? { ...rule, params: { ...rule.params, allowDash: false } } : rule,
      ),
    }
    const report = await runCheck(parseMaterial(JSON.stringify({ cases: [{ 病案号: '-' }] }), 'inline'), ruleset, options(['MR-001']))
    const issues = report.issues.filter((issue) => issue.ruleId === 'MR-001')
    expect(issues).toHaveLength(1)
    expect(issues[0]?.found).toContain('为空')
  })
})
