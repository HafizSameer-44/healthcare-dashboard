// All data here is FAKE sample data for demo purposes. Never put real patient data in this app.

export const payers = ['Aetna', 'Blue Cross', 'UnitedHealthcare', 'Cigna', 'Medicare', 'Humana']

export const kpiSeries = {
  recovered: [42, 48, 51, 49, 58, 63, 71, 76, 82, 91, 97, 108],
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  denialRate: [14.2, 13.8, 13.1, 12.6, 11.9, 11.2, 10.4, 9.8, 9.1, 8.6, 8.1, 7.4],
}

export const denialsByPayer = [
  { payer: 'Aetna', denied: 38, won: 27 },
  { payer: 'Blue Cross', denied: 52, won: 39 },
  { payer: 'UHC', denied: 61, won: 41 },
  { payer: 'Cigna', denied: 29, won: 22 },
  { payer: 'Medicare', denied: 44, won: 36 },
  { payer: 'Humana', denied: 21, won: 14 },
]

export const seedEligibility = [
  { id: 'EL-1001', patient: 'Maria Gonzalez', age: 58, payer: 'Aetna', plan: 'PPO Choice', visit: 'Tomorrow 9:00 AM', status: 'Active', deductible: 1500, deductibleMet: 1120, coinsurance: 20, copay: 35, note: '' },
  { id: 'EL-1002', patient: 'James Whitaker', age: 71, payer: 'Medicare', plan: 'Part B', visit: 'Tomorrow 10:30 AM', status: 'Active', deductible: 240, deductibleMet: 240, coinsurance: 20, copay: 0, note: '' },
  { id: 'EL-1003', patient: 'Priya Natarajan', age: 44, payer: 'Blue Cross', plan: 'HMO Select', visit: 'Tomorrow 1:15 PM', status: 'Needs attention', deductible: 3000, deductibleMet: 410, coinsurance: 30, copay: 50, note: 'Secondary coverage not on file' },
  { id: 'EL-1004', patient: 'Robert Chen', age: 63, payer: 'UnitedHealthcare', plan: 'Choice Plus', visit: 'Wed 8:45 AM', status: 'Inactive', deductible: 2000, deductibleMet: 0, coinsurance: 20, copay: 40, note: 'Coverage terminated 11/30' },
  { id: 'EL-1005', patient: 'Aisha Rahman', age: 36, payer: 'Cigna', plan: 'Open Access', visit: 'Wed 11:00 AM', status: 'Active', deductible: 1000, deductibleMet: 1000, coinsurance: 10, copay: 25, note: '' },
  { id: 'EL-1006', patient: 'Thomas Brennan', age: 67, payer: 'Humana', plan: 'Gold Plus', visit: 'Wed 2:30 PM', status: 'Needs attention', deductible: 500, deductibleMet: 120, coinsurance: 20, copay: 20, note: 'Plan ID mismatch' },
  { id: 'EL-1007', patient: 'Linda Okafor', age: 52, payer: 'Aetna', plan: 'HDHP', visit: 'Thu 9:30 AM', status: 'Active', deductible: 4000, deductibleMet: 2650, coinsurance: 20, copay: 0, note: '' },
  { id: 'EL-1008', patient: 'Daniel Kowalski', age: 49, payer: 'Blue Cross', plan: 'PPO Plus', visit: 'Thu 3:00 PM', status: 'Active', deductible: 1200, deductibleMet: 300, coinsurance: 20, copay: 30, note: '' },
]

export const seedPriorAuth = [
  { id: 'PA-2001', patient: 'Walter Hughes', item: 'CPAP machine (E0601)', payer: 'Medicare', stage: 'Needs Review', met: 9, total: 10, missing: ['Sleep study (AHI report)'], confidence: 92 },
  { id: 'PA-2002', patient: 'Evelyn Morris', item: 'Power wheelchair (K0823)', payer: 'Aetna', stage: 'Drafting', met: 6, total: 9, missing: ['Face-to-face exam note', 'Home assessment'], confidence: 71 },
  { id: 'PA-2003', patient: 'Carlos Mendes', item: 'MRI lumbar spine (72148)', payer: 'UnitedHealthcare', stage: 'Needs Review', met: 7, total: 7, missing: [], confidence: 96 },
  { id: 'PA-2004', patient: 'Hannah Lee', item: 'Knee arthroscopy (29881)', payer: 'Cigna', stage: 'Submitted', met: 8, total: 8, missing: [], confidence: 94 },
  { id: 'PA-2005', patient: 'George Adams', item: 'Oxygen concentrator (E1390)', payer: 'Medicare', stage: 'Approved', met: 6, total: 6, missing: [], confidence: 97 },
  { id: 'PA-2006', patient: 'Sofia Petrov', item: 'Hospital bed (E0260)', payer: 'Humana', stage: 'Drafting', met: 4, total: 8, missing: ['Physician order', 'Mobility assessment', 'Diagnosis support'], confidence: 58 },
]

export const seedDenials = [
  { id: 'DN-3001', patient: 'Frank Delgado', claim: 'CLM-88214', payer: 'Aetna', amount: 1840, code: 'CO-50', reason: 'Not medically necessary', plain: 'The payer says the chart does not prove this service was needed. Add clinical notes that show the diagnosis and failed prior treatment.', win: 82, status: 'Open' },
  { id: 'DN-3002', patient: 'Nina Sharma', claim: 'CLM-88307', payer: 'UnitedHealthcare', amount: 2275, code: 'CO-197', reason: 'Prior authorization missing', plain: 'No approval number was attached. Attach the authorization or request a retro-authorization.', win: 64, status: 'Open' },
  { id: 'DN-3003', patient: 'Oscar Ruiz', claim: 'CLM-88390', payer: 'Blue Cross', amount: 960, code: 'CO-16', reason: 'Missing information', plain: 'A required field or document was missing. Resubmit with the missing item and the corrected form.', win: 91, status: 'Open' },
  { id: 'DN-3004', patient: 'Grace Tanaka', claim: 'CLM-88411', payer: 'Medicare', amount: 3120, code: 'CO-4', reason: 'Modifier inconsistent with code', plain: 'The billing modifier does not match the procedure code. Correct the modifier and resubmit.', win: 88, status: 'Open' },
  { id: 'DN-3005', patient: 'Victor Almeida', claim: 'CLM-88502', payer: 'Cigna', amount: 1415, code: 'CO-29', reason: 'Timely filing limit passed', plain: 'The claim was filed after the deadline. Appeal only with proof of earlier submission.', win: 31, status: 'Open' },
]

// Review queue: AI drafts waiting for a human decision
export const seedReview = [
  {
    id: 'RV-4001', type: 'Denial Appeal', title: 'Appeal: Frank Delgado, CLM-88214', payer: 'Aetna', amount: 1840, confidence: 92, status: 'Pending',
    draft: `Re: Appeal of denial CLM-88214 (Reason code CO-50)\nPatient: Frank Delgado\n\nTo the Appeals Department,\n\nWe are requesting reconsideration of the above denial. The service was medically necessary. The patient has documented chronic lumbar radiculopathy (ICD-10 M54.16) with six weeks of failed conservative therapy, including physical therapy and NSAIDs (Chart p. 4, p. 7).\n\nImaging on 10/02 confirms L4-L5 disc protrusion with nerve root contact (Radiology report p. 2). These findings meet the payer policy criteria for the requested procedure.\n\nWe respectfully ask that the denial be overturned and the claim be reprocessed.\n\nSincerely,\nBilling Department`,
    evidence: [
      { page: 'Chart p. 4', text: 'Chronic lumbar radiculopathy, ICD-10 M54.16. Symptoms ongoing for more than 8 weeks.' },
      { page: 'Chart p. 7', text: 'Failed 6 weeks of physical therapy and NSAID treatment with no sustained relief.' },
      { page: 'Radiology p. 2', text: 'L4-L5 disc protrusion with contact on the exiting nerve root.' },
    ],
  },
  {
    id: 'RV-4002', type: 'Prior Auth', title: 'CPAP packet: Walter Hughes', payer: 'Medicare', amount: 0, confidence: 88, status: 'Pending',
    draft: `Prior Authorization Request: CPAP (HCPCS E0601)\nPatient: Walter Hughes\nDiagnosis: Obstructive sleep apnea (ICD-10 G47.33)\n\nCriteria summary:\n- Face-to-face evaluation completed within 6 months: MET (Chart p. 2)\n- Apnea-hypopnea index of 15 or higher: NOT FOUND (sleep study report missing)\n- Documented symptoms of daytime sleepiness: MET (Chart p. 3)\n\nStatus: 9 of 10 criteria met. Recommend obtaining the sleep study report before submission.`,
    evidence: [
      { page: 'Chart p. 2', text: 'Face-to-face evaluation by Dr. Patel on 09/18 documents snoring and witnessed apneas.' },
      { page: 'Chart p. 3', text: 'Epworth sleepiness score 14, indicating excessive daytime sleepiness.' },
      { page: 'Missing', text: 'No sleep study (AHI) report found in the uploaded records.' },
    ],
  },
  {
    id: 'RV-4003', type: 'Denial Appeal', title: 'Appeal: Oscar Ruiz, CLM-88390', payer: 'Blue Cross', amount: 960, confidence: 95, status: 'Pending',
    draft: `Re: Corrected claim and appeal, CLM-88390 (Reason code CO-16)\nPatient: Oscar Ruiz\n\nThe original submission was missing the referring provider NPI. A corrected claim is attached with NPI 1234567890 added in box 17b (Claim form p. 1).\n\nPlease reprocess the claim with the corrected information.\n\nSincerely,\nBilling Department`,
    evidence: [
      { page: 'Claim p. 1', text: 'Referring provider NPI field was blank on original submission.' },
      { page: 'Referral p. 1', text: 'Referral from Dr. Susan Cole, NPI 1234567890, dated 10/20.' },
    ],
  },
  {
    id: 'RV-4004', type: 'Prior Auth', title: 'MRI packet: Carlos Mendes', payer: 'UnitedHealthcare', amount: 0, confidence: 96, status: 'Pending',
    draft: `Prior Authorization Request: MRI lumbar spine (CPT 72148)\nPatient: Carlos Mendes\nDiagnosis: Low back pain with radiculopathy (ICD-10 M54.17)\n\nAll 7 policy criteria met:\n- Pain for more than 6 weeks: MET (Chart p. 1)\n- Conservative treatment tried and failed: MET (Chart p. 3)\n- Neurological deficit documented: MET (Chart p. 4)\n\nRecommend submission.`,
    evidence: [
      { page: 'Chart p. 1', text: 'Low back pain radiating to right leg for 9 weeks.' },
      { page: 'Chart p. 3', text: 'Completed physical therapy and a course of NSAIDs without improvement.' },
      { page: 'Chart p. 4', text: 'Decreased sensation in the right L5 dermatome on exam.' },
    ],
  },
  {
    id: 'RV-4005', type: 'Denial Appeal', title: 'Appeal: Grace Tanaka, CLM-88411', payer: 'Medicare', amount: 3120, confidence: 74, status: 'Pending',
    draft: `Re: Corrected claim, CLM-88411 (Reason code CO-4)\nPatient: Grace Tanaka\n\nThe original claim used modifier 59 with procedure 97110. The correct modifier is GP. A corrected claim has been prepared (Claim form p. 1).\n\nPlease reprocess.\n\nSincerely,\nBilling Department`,
    evidence: [
      { page: 'Claim p. 1', text: 'Procedure 97110 billed with modifier 59.' },
      { page: 'Therapy note p. 2', text: 'Therapeutic exercise delivered under a physical therapy plan of care.' },
    ],
  },
]

export const seedAudit = [
  { id: 'AU-9001', ts: '2026-12-19T16:42:00', user: 'Dana (Biller)', action: 'Approved', target: 'RV-3990 Prior Auth: Hannah Lee', detail: 'Packet approved and submitted' },
  { id: 'AU-9002', ts: '2026-12-19T15:10:00', user: 'AI Agent', action: 'Drafted', target: 'RV-3994 Appeal: Nina Sharma', detail: 'Appeal drafted with 3 citations' },
  { id: 'AU-9003', ts: '2026-12-19T14:05:00', user: 'Marcus (Manager)', action: 'Edited', target: 'RV-3988 Appeal: Oscar Ruiz', detail: 'Edited paragraph 2 before approval' },
  { id: 'AU-9004', ts: '2026-12-19T11:30:00', user: 'Dana (Biller)', action: 'Rejected', target: 'RV-3981 Prior Auth: Sofia Petrov', detail: 'Rejected: missing physician order' },
  { id: 'AU-9005', ts: '2026-12-19T08:00:00', user: 'AI Agent', action: 'Checked', target: 'Eligibility batch (8 patients)', detail: '6 active, 1 inactive, 1 needs attention' },
]
