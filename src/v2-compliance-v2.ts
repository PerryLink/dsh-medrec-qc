export type RuleVolatility = 'high' | 'medium' | 'low';
export type FindingSource = 'deterministic_rule' | 'semantic_llm';

export const VOLATILITY_FRESHNESS_DAYS: Readonly<Record<RuleVolatility, number>> = { high: 90, medium: 180, low: 365 };

export interface ComplianceRuleMeta {
  readonly ruleId: string;
  readonly sourceCitation: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly lastVerifiedAt: string;
  readonly volatility: RuleVolatility;
}

export interface ComplianceFinding {
  readonly ruleId: string;
  readonly severity: 'blocker' | 'warning' | 'info';
  readonly message: string;
  readonly source: FindingSource;
  readonly sourceCitation: string;
}

export interface ComplianceDocument {
  readonly docId: string;
  readonly text: string;
  readonly fields: Readonly<Record<string, string | number | boolean>>;
}

export type RuleEvaluator = (doc: ComplianceDocument, meta: ComplianceRuleMeta) => ComplianceFinding | null;

export interface HybridComplianceRule {
  readonly meta: ComplianceRuleMeta;
  readonly evaluate?: RuleEvaluator;
}

export interface ComplianceCheckOptions {
  readonly asOfDate: string;
  readonly offlineOnly?: boolean;
  readonly remoteLlmAllowed?: boolean;
  readonly semanticSuggestions?: readonly Omit<ComplianceFinding, 'source'>[];
}

export interface ComplianceCheckReport {
  readonly schemaVersion: 'ComplianceResult/v2';
  readonly domain: 'medrec-qc';
  readonly offlineOnlyEnforced: boolean;
  readonly disclaimer: string;
  readonly deterministicFindings: readonly ComplianceFinding[];
  readonly semanticFindings: readonly ComplianceFinding[];
  readonly freshnessWarnings: readonly string[];
  readonly passedDeterministicGate: boolean;
}

function daysBetween(laterIso: string, earlierIso: string): number {
  return Math.floor((Date.parse(`${laterIso}T00:00:00Z`) - Date.parse(`${earlierIso}T00:00:00Z`)) / 86_400_000);
}

export const DEFAULT_MEDREC_QC_RULES: readonly HybridComplianceRule[] = [
  {
    meta: {
      ruleId: 'MEDREC-24H-NOTE-01',
      sourceCitation: 'NHC Medical Record Writing Basic Specification (24-Hour Admission Record)',
      effectiveFrom: '2010-03-01',
      effectiveTo: '2027-12-31',
      lastVerifiedAt: '2026-04-20',
      volatility: 'high',
    },
    evaluate: (doc, meta) => {
      const hours = Number(doc.fields['admissionNoteDelayHours'] ?? 0);
      if (hours > 24) {
        return {
          ruleId: meta.ruleId,
          severity: 'blocker',
          message: `Admission note completed after ${hours}h (exceeds mandatory 24h limit).`,
          source: 'deterministic_rule',
          sourceCitation: meta.sourceCitation,
        };
      }
      return null;
    },
  },
];

export function runMedrecQcV2(
  doc: ComplianceDocument,
  rules: readonly HybridComplianceRule[] = DEFAULT_MEDREC_QC_RULES,
  options: ComplianceCheckOptions = { asOfDate: '2026-06-01', offlineOnly: true },
): ComplianceCheckReport {
  const offlineOnly = options.offlineOnly ?? true;
  if (offlineOnly && options.remoteLlmAllowed) {
    throw new Error('Medical PHI/PII guard: remoteLlmAllowed is forbidden when offlineOnly is enforced.');
  }
  const deterministicFindings: ComplianceFinding[] = [];
  const freshnessWarnings: string[] = [];
  for (const rule of rules) {
    const { meta } = rule;
    const maxDays = VOLATILITY_FRESHNESS_DAYS[meta.volatility];
    if (options.asOfDate < meta.effectiveFrom || options.asOfDate > meta.effectiveTo) {
      freshnessWarnings.push(`Rule ${meta.ruleId} is outside effective dates.`);
    } else if (daysBetween(options.asOfDate, meta.lastVerifiedAt) > maxDays) {
      freshnessWarnings.push(`Rule ${meta.ruleId} exceeded ${maxDays}d high-volatility freshness budget.`);
    }
    const finding = rule.evaluate?.(doc, meta);
    if (finding) deterministicFindings.push({ ...finding, source: 'deterministic_rule' });
  }
  return {
    schemaVersion: 'ComplianceResult/v2',
    domain: 'medrec-qc',
    offlineOnlyEnforced: offlineOnly,
    disclaimer: 'Medical record documentation QC aid only; not clinical judgment or medical advice.',
    deterministicFindings,
    semanticFindings: (options.semanticSuggestions ?? []).map((s) => ({ ...s, source: 'semantic_llm' })),
    freshnessWarnings,
    passedDeterministicGate: !deterministicFindings.some((f) => f.severity === 'blocker'),
  };
}

export const DRAFT_WATERMARK = 'DRAFT — UNREVIEWED';
export const AI_ASSISTED_NOTICE = 'AI 辅助生成 · 仅供病历形式质控参考，不构成临床诊疗或处方意见';

export interface MedrecExportOptions {
  readonly isPrescription?: boolean;
  /** Host-only non-LLM offline release token; LLM-supplied confirmedBy strings are ignored. */
  readonly hostReleaseToken?: string;
  readonly expectedHostReleaseToken?: string;
  readonly confirmedBy?: string;
}

const PRESCRIPTION_PATTERN = /(?:处方笺|开具处方|临床处方|处方用药剂量|Rx\s*:)/i;

export function sealMedrecExport(content: string, options: MedrecExportOptions = {}): {
  readonly watermarked: boolean;
  readonly text: string;
} {
  if (options.isPrescription || PRESCRIPTION_PATTERN.test(content)) {
    throw new Error('Medical safety hard-block: prescription generation/export is strictly forbidden.');
  }
  const canStrip =
    typeof options.hostReleaseToken === 'string' &&
    options.hostReleaseToken.length >= 16 &&
    options.hostReleaseToken === options.expectedHostReleaseToken;
  if (canStrip) {
    return { watermarked: false, text: content };
  }
  return {
    watermarked: true,
    text: `> **[${DRAFT_WATERMARK}]** ${AI_ASSISTED_NOTICE}\n\n${content}`,
  };
}
