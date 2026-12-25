import { describe, expect, it } from 'vitest'
import { DRAFT_WATERMARK, sealMedrecExport } from '../src/v2-compliance-v2.ts'
import { toPerrylinkReportV1, renderFallbackMarkdown } from '../src/report-v1.ts'

describe('WP-04b & WP-13a: dsh-medrec-qc export guard and report/v1 adapter', () => {
  it('applies DRAFT — UNREVIEWED watermark by default and ignores LLM confirmedBy', () => {
    const res = sealMedrecExport('入院记录形式核对摘要', { confirmedBy: 'Dr. LLM' })
    expect(res.watermarked).toBe(true)
    expect(res.text).toContain(DRAFT_WATERMARK)
    expect(res.text).toContain('AI 辅助生成')
  })

  it('strips watermark only with matching host-side release token (>=16 chars)', () => {
    const token = 'host-release-token-2026-verified'
    const res = sealMedrecExport('核对摘要', {
      hostReleaseToken: token,
      expectedHostReleaseToken: token,
    })
    expect(res.watermarked).toBe(false)
    expect(res.text).toBe('核对摘要')
  })

  it('hard-blocks medical prescription generation or export', () => {
    expect(() => sealMedrecExport('处方笺：阿莫西林 500mg')).toThrow(/prescription/i)
    expect(() => sealMedrecExport('常规摘要', { isPrescription: true })).toThrow(/prescription/i)
  })

  it('forbids PASS in perrylink.report/v1 when skipped > 0 or checks_run === 0', () => {
    const skippedReport = toPerrylinkReportV1({ target: 'record.md', checksRun: 5, skippedCount: 1, findings: [] })
    expect(skippedReport.verdict).toBe('INCOMPLETE')
    const zeroReport = toPerrylinkReportV1({ target: 'record.md', checksRun: 0, skippedCount: 0, findings: [] })
    expect(zeroReport.verdict).toBe('INCOMPLETE')
    expect(renderFallbackMarkdown(skippedReport)).toContain('INCOMPLETE')
  })
})
