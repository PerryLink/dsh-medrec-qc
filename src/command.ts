import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Config as ConfigShape } from './config.ts'
import { runCheck } from './check.ts'
import { parseMaterial } from './parse.ts'
import { buildView } from './view.ts'
import { loadRulesetFile } from './shared/memo.ts'

export const COMMAND_NAME = 'medrec-qc'

interface CommandRegistryLike {
  register(def: {
    name: string
    description: string
    input?: { hint?: string }
    handler: (invocation: { rawInput: string; signal?: AbortSignal }) => Promise<{ kind: 'success' | 'error'; text: string }>
  }): (() => void) | void
}

function splitTokens(raw: string): string[] {
  const out: string[] = []
  let current = ''
  let quote: '"' | "'" | undefined
  for (const ch of raw.trim()) {
    if (quote !== undefined) {
      if (ch === quote) quote = undefined
      else current += ch
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (/\s/u.test(ch)) {
      if (current !== '') {
        out.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current !== '') out.push(current)
  return out
}

export function registerMedrecCommand(
  ctx: { commands?: CommandRegistryLike },
  config: ConfigShape,
  pluginName: string,
  resolvePackageFile: (relative: string) => string,
): (() => void) | undefined {
  if (!ctx.commands) return undefined
  const dispose = ctx.commands.register({
    name: COMMAND_NAME,
    description: '核对病案首页台账（支持 JSON/YAML/CSV/TSV，不经过模型）',
    input: { hint: '<材料文件路径> [--json]' },
    async handler(invocation) {
      const parts = splitTokens(invocation.rawInput)
      const json = parts.includes('--json')
      const files = parts.filter((p) => !p.startsWith('--'))
      if (files.length !== 1) return { kind: 'error', text: '用法：/medrec-qc <材料文件路径> [--json]' }
      try {
        const target = resolve(files[0]!)
        const [rawText, ruleset] = await Promise.all([
          readFile(target, { encoding: 'utf8', signal: invocation.signal }),
          loadRulesetFile(resolvePackageFile(config.rulesFile)),
        ])
        const input = parseMaterial(rawText, target)
        const report = runCheck(input, ruleset, {
          plugin: pluginName,
          checkedAt: new Date().toISOString(),
          disabledRules: config.disabledRules,
          onlyRules: config.onlyRules,
          skipNotes: config.skipNotes === '' ? undefined : config.skipNotes,
        })
        const view = buildView(report)
        return { kind: 'success', text: json ? view.reportJson : view.markdown }
      } catch (error: unknown) {
        return { kind: 'error', text: error instanceof Error ? error.message : String(error) }
      }
    },
  })
  return typeof dispose === 'function' ? dispose : undefined
}
