export const DEFAULT_COMPLIANCE_CATEGORIES = [
  'GST',
  'Income Tax',
  'TDS/TCS',
  'ROC (MCA)',
  'Audit & Assurance',
  'Accounting & MIS',
  'PF & ESI',
  'FEMA',
  'Customs & FTP'
];

export const COMPLIANCE_CHECKLISTS: Record<string, string[]> = {
  'GST': [
    'Sales Register Reconciliation (GSTR-1 vs Books)',
    'Purchase Register Reconciliation (GSTR-3B vs Books)',
    'ITC Reconciliation (GSTR-2B vs Books)',
    'RCM Liability Identification',
    'E-Way Bill vs Invoice Matching',
    'Tax Computation & Offset',
    'Draft GSTR-1/3B Review',
    'Client Approval for Tax Liability',
    'Final Filing & ARN Generation'
  ],
  'Income Tax': [
    'Advance Tax Computation',
    'Tax Audit Data Preparation',
    'Form 26AS/AIS/TIS Reconciliation',
    'Computation of Total Income',
    'Chapter VI-A Deductions Verification',
    'MAT/AMT Calculation',
    'Draft ITR Review',
    'Final Filing & E-Verification'
  ],
  'TDS/TCS': [
    'TDS Liability Calculation',
    'Payment of TDS (Challan 281)',
    'Quarterly Return Preparation (24Q/26Q/27Q)',
    'PAN Verification of Deductees',
    'Lower Deduction Certificates Check',
    'Filing of Returns',
    'Form 16/16A Generation'
  ],
  'ROC (MCA)': [
    'Board Meeting Minutes Preparation',
    'Annual General Meeting (AGM) Docs',
    'AOC-4 (Financials) Preparation',
    'MGT-7 (Annual Return) Preparation',
    'Director Disclosure (DIR-8/MBP-1)',
    'DPT-3 (Deposits) Filing',
    'MSME-1 Filing'
  ],
  'PF & ESI': [
    'Monthly Contribution Calculation',
    'New Employee UAN Generation',
    'Monthly Return Filing (ECR)',
    'Challan Generation & Payment',
    'Annual Return Filing'
  ],
  'Audit & Assurance': [
    'Engagement Letter Execution',
    'Internal Control Testing',
    'Vouching & Verification',
    'External Confirmations (Bank/Debtors)',
    'Fixed Asset Physical Verification',
    'Drafting Audit Report',
    'Management Representation Letter'
  ],
  'Default': [
    'Data Collection',
    'Work in Progress',
    'Review & Quality Check',
    'Client Approval',
    'Final Submission/Filing'
  ]
};
