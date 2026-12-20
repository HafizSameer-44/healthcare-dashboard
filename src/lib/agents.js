// Free, rule-based "agents". No paid AI API is used.
// These simulate what a real LLM pipeline would do, so the product can be demoed at zero cost.

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// Eligibility: re-check a patient's coverage
export async function runEligibilityCheck(row) {
  await wait(1100)
  const roll = (row.id.charCodeAt(row.id.length - 1) + Date.now()) % 10
  if (row.status === 'Inactive') return { ...row, note: 'Re-checked: coverage still inactive. Ask patient for new insurance.' }
  if (row.status === 'Needs attention') {
    return roll > 3
      ? { ...row, status: 'Active', note: 'Resolved on re-check: plan ID corrected automatically.' }
      : { ...row, note: 'Still unresolved. Call the payer to confirm plan ID.' }
  }
  return { ...row, note: 'Verified just now.' }
}

// Prior auth: build a packet draft for the review queue
export async function buildAuthPacket(p, nextId) {
  await wait(1400)
  const unmet = p.missing.length
  const lines = [
    `Prior Authorization Request: ${p.item}`,
    `Patient: ${p.patient}`,
    `Payer: ${p.payer}`,
    '',
    'Criteria summary:',
    `- ${p.met} of ${p.total} policy criteria met`,
    ...p.missing.map((m) => `- NOT FOUND: ${m}`),
    '',
    unmet ? 'Recommend obtaining the missing documents before submission.' : 'All criteria met. Recommend submission.',
  ]
  return {
    id: nextId('RV'), type: 'Prior Auth', title: `${p.item.split(' (')[0]} packet: ${p.patient}`, payer: p.payer, amount: 0,
    confidence: p.confidence, status: 'Pending', draft: lines.join('\n'),
    evidence: [
      { page: 'Chart p. 1', text: `Clinical documentation supports medical need for ${p.item}.` },
      ...p.missing.map((m) => ({ page: 'Missing', text: `${m} not found in uploaded records.` })),
    ],
  }
}

// Denial appeal: draft a letter from the denial reason
const templates = {
  'CO-50': (d) => `Re: Appeal of denial ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nTo the Appeals Department,\n\nWe request reconsideration of this denial. The service was medically necessary. The chart documents the qualifying diagnosis and failed conservative treatment (Chart p. 4, p. 7). Supporting imaging and exam findings are attached (Report p. 2).\n\nWe ask that the denial be overturned and the claim reprocessed.\n\nSincerely,\nBilling Department`,
  'CO-197': (d) => `Re: Retro-authorization request and appeal, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nTo the Appeals Department,\n\nThis claim was denied for missing prior authorization. Urgent clinical need is documented on the date of service (Chart p. 2), and authorization could not be obtained beforehand. We request a retrospective review and reprocessing.\n\nSincerely,\nBilling Department`,
  'CO-16': (d) => `Re: Corrected claim, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nThe original submission was missing required information. A corrected claim with the missing field is attached (Claim form p. 1). Please reprocess.\n\nSincerely,\nBilling Department`,
  'CO-4': (d) => `Re: Corrected claim, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nThe billing modifier did not match the procedure code. A corrected claim with the right modifier is attached (Claim form p. 1). Please reprocess.\n\nSincerely,\nBilling Department`,
  'CO-29': (d) => `Re: Timely filing appeal, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nWe are appealing the timely filing denial. Proof of original submission is attached, including the clearinghouse acceptance report dated within the filing window (Report p. 1).\n\nSincerely,\nBilling Department`,
}

export async function draftAppeal(d, nextId) {
  await wait(1500)
  const make = templates[d.code] || templates['CO-16']
  return {
    id: nextId('RV'), type: 'Denial Appeal', title: `Appeal: ${d.patient}, ${d.claim}`, payer: d.payer, amount: d.amount,
    confidence: d.win, status: 'Pending', draft: make(d),
    evidence: [
      { page: 'ERA 835', text: `Denial code ${d.code}: ${d.reason}.` },
      { page: 'Chart p. 4', text: 'Clinical documentation relevant to the denial reason was located and cited.' },
    ],
  }
}

export const fmtMoney = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const fmtTime = (iso) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
