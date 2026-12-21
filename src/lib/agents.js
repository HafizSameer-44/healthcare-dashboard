// Free, rule-based helpers. No paid AI API is used.
// They give a real, working workflow today and mark where a live integration or LLM would plug in later.

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export const uid = (p) => `${p}-${crypto.randomUUID().slice(0, 8)}`

// Eligibility: without a clearinghouse connection we cannot verify live. We stamp the check time honestly.
export async function runEligibilityCheck(row) {
  await wait(700)
  return {
    ...row,
    lastChecked: new Date().toISOString(),
    note: row.status === 'Active' ? row.note : row.note || 'Review coverage with the payer portal',
  }
}

// ---------- Evidence extraction from pasted chart notes ----------
const keywordsByCode = {
  'CO-50': ['failed', 'therapy', 'conservative', 'nsaid', 'pain', 'weeks', 'imaging', 'mri', 'diagnos', 'symptom', 'necessary', 'radicul', 'exam'],
  'CO-197': ['urgent', 'emergency', 'authoriz', 'referral', 'approval', 'same day'],
  'CO-16': ['npi', 'referr', 'missing', 'form', 'signature', 'date of'],
  'CO-4': ['modifier', 'procedure', 'cpt', 'billed', 'code'],
  'CO-29': ['submitted', 'clearinghouse', 'accepted', 'filed', 'timely', 'receipt'],
  default: ['diagnos', 'history', 'exam', 'treatment', 'impression', 'plan', 'medical'],
}
const ICD = /\b[A-TV-Z]\d{2}(?:\.\d{1,4})?\b/

export function extractEvidence(notes, code) {
  const lines = notes.split(/\n+/).map((s) => s.trim()).filter(Boolean)
  const kws = keywordsByCode[code] || keywordsByCode.default
  const hits = []
  lines.forEach((line, i) => {
    const low = line.toLowerCase()
    if (kws.some((k) => low.includes(k)) || ICD.test(line)) hits.push({ page: `Note p. ${i + 1}`, text: line.length > 240 ? line.slice(0, 237) + '...' : line })
  })
  return hits.slice(0, 4)
}

// ---------- Appeals ----------
const templates = {
  'CO-50': (d, c) => `Re: Appeal of denial ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nTo the Appeals Department,\n\nWe request reconsideration of this denial. The service was medically necessary. The chart documents the qualifying diagnosis and prior treatment ${c(0)}. Supporting findings are also documented ${c(1)}.\n\nWe ask that the denial be overturned and the claim reprocessed.\n\nSincerely,\nBilling Department`,
  'CO-197': (d, c) => `Re: Retro-authorization request and appeal, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nTo the Appeals Department,\n\nThis claim was denied for missing prior authorization. The clinical circumstances on the date of service are documented ${c(0)}. We request a retrospective review and reprocessing.\n\nSincerely,\nBilling Department`,
  'CO-16': (d, c) => `Re: Corrected claim, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nThe original submission was missing required information. A corrected claim with the missing field is attached ${c(0)}. Please reprocess.\n\nSincerely,\nBilling Department`,
  'CO-4': (d, c) => `Re: Corrected claim, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nThe billing modifier did not match the procedure code. A corrected claim with the right modifier is attached ${c(0)}. Please reprocess.\n\nSincerely,\nBilling Department`,
  'CO-29': (d, c) => `Re: Timely filing appeal, ${d.claim} (Reason code ${d.code})\nPatient: ${d.patient}\n\nWe are appealing the timely filing denial. Proof of original submission is attached ${c(0)}.\n\nSincerely,\nBilling Department`,
}
const generic = (d, c) => `Re: Appeal of denial ${d.claim} (Reason code ${d.code}: ${d.reason})\nPatient: ${d.patient}\n\nTo the Appeals Department,\n\nWe request reconsideration of this denial. Supporting documentation is referenced here ${c(0)} ${c(1)}.\n\nPlease review and reprocess the claim.\n\nSincerely,\nBilling Department`

export async function draftAppeal(d, notes = '') {
  await wait(900)
  const ev = notes.trim() ? extractEvidence(notes, d.code) : []
  const c = (i) => (ev[i] ? `(${ev[i].page})` : '[attach supporting chart page]')
  const make = templates[d.code] || generic
  const evidence = [
    { page: 'ERA 835', text: `Denial code ${d.code}: ${d.reason}.` },
    ...(ev.length ? ev : [{ page: 'Missing', text: 'No chart notes were attached, so this draft has placeholders. Edit the draft or re-draft with chart notes pasted in.' }]),
  ]
  const icds = notes.match(new RegExp(ICD.source, 'g'))
  if (icds?.length) evidence.push({ page: 'Codes', text: `Possible ICD-10 codes found in your notes (verify before use): ${[...new Set(icds)].slice(0, 5).join(', ')}` })
  return {
    id: uid('RV'), type: 'Denial Appeal', title: `Appeal: ${d.patient}, ${d.claim}`, payer: d.payer, amount: d.amount,
    confidence: ev.length ? d.win : Math.max(20, d.win - 25), status: 'Pending', draft: make(d, c), evidence,
    sample: false, createdAt: new Date().toISOString(), refId: d.id,
  }
}

// ---------- Prior auth packet ----------
export async function buildAuthPacket(p) {
  await wait(800)
  const unmet = p.missing.length
  const lines = [
    `Prior Authorization Request: ${p.item}`,
    `Patient: ${p.patient}`,
    `Payer: ${p.payer}`,
    '',
    'Criteria summary (as entered by staff):',
    `- ${p.met} of ${p.total} policy criteria met`,
    ...p.missing.map((m) => `- NOT FOUND: ${m}`),
    '',
    unmet ? 'Recommend obtaining the missing documents before submission.' : 'All entered criteria are met. Recommend submission.',
  ]
  return {
    id: uid('RV'), type: 'Prior Auth', title: `${p.item.split(' (')[0]} packet: ${p.patient}`, payer: p.payer, amount: 0,
    confidence: p.confidence, status: 'Pending', draft: lines.join('\n'),
    evidence: [
      { page: 'Request', text: `${p.met} of ${p.total} policy criteria marked as met by staff.` },
      ...p.missing.map((m) => ({ page: 'Missing', text: `${m} not yet on file.` })),
    ],
    sample: false, createdAt: new Date().toISOString(), refId: p.id,
  }
}

export const fmtMoney = (n) => Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const fmtTime = (iso) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtVisit = (v) => (/^\d{4}-\d{2}-\d{2}/.test(v || '') ? new Date(v).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : v || '')
