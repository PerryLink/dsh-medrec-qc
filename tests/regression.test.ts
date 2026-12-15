import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadRuleset } from '../src/shared/ruleset.ts'
import { parseMaterial } from '../src/parse.ts'
import { runCheck } from '../src/check.ts'
import type { Ruleset } from '../src/shared/rules.ts'

const here = dirname(fileURLToPath(import.meta.url))
const rulesPath = join(here, '..', 'rules', 'medrec-qc.yaml')
const fixture = join(here, 'fixtures', 'MR-007', 'MR-007-compliant.yaml')

async function loadPack(): Promise<Ruleset> {
  return loadRuleset(await readFile(rulesPath, 'utf8'))
}

function runOptions(overrides: { disabledRules?: string[]; onlyRules?: string[] } = {}) {
  return {
    plugin: 'dsh-medrec-qc',
    checkedAt: '2026-12-14T00:00:00.000Z',
    disabledRules: overrides.disabledRules ?? [],
    onlyRules: overrides.onlyRules ?? [],
  }
}

async function runText(text: string, overrides: Parameters<typeof runOptions>[0] = {}) {
  return runCheck(parseMaterial(text, 'inline'), await loadPack(), runOptions(overrides))
}

async function run(material: unknown, overrides: Parameters<typeof runOptions>[0] = {}) {
  return runText(JSON.stringify(material), overrides)
}

describe('regression: surgery fields and rule selection', () => {
  it('reports both surgery fields missing when surgery is flagged', async () => {
    const base = await readFile(fixture, 'utf8')
    const material = base
      .replace(/主要手术名称: .*/, '主要手术名称: ""')
      .replace(/主要手术编码: .*/, '主要手术编码: ""')
    const report = await runText(material, { onlyRules: ['MR-007'] })
    expect(report.issues.filter((issue) => issue.ruleId === 'MR-007')).toHaveLength(1)
  })

  it('does not execute a disabled rule', async () => {
    const report = await run({ cases: [{ 离院方式: 'Z' }] }, { disabledRules: ['MR-010'] })
    expect(report.issues.filter((issue) => issue.ruleId === 'MR-010')).toHaveLength(0)
    expect(report.skipped.some((entry) => entry.rule === 'MR-010')).toBe(true)
  })

  it('runs only the selected rule', async () => {
    const report = await run({ cases: [{ 离院方式: 'Z' }] }, { onlyRules: ['MR-001'] })
    expect(report.issues.filter((issue) => issue.ruleId === 'MR-010')).toHaveLength(0)
    expect(report.issues.every((issue) => issue.ruleId === 'MR-001')).toBe(true)
  })
})
