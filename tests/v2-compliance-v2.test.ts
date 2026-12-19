import { describe, it, expect } from 'vitest';
import { runMedrecQcV2 } from '../src/v2-compliance-v2.js';

describe('dsh-medrec-qc v2 compliance', () => {
  it('blocks admission note exceeding 24h and enforces medical offlineOnly guard', () => {
    const res = runMedrecQcV2(
      { docId: 'MR-10', text: 'Inpatient chart', fields: { admissionNoteDelayHours: 30 } },
      undefined,
      { asOfDate: '2026-06-01' },
    );
    expect(res.offlineOnlyEnforced).toBe(true);
    expect(res.passedDeterministicGate).toBe(false);
  });
});
