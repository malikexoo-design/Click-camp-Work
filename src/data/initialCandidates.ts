import { CandidateRecord } from '../types';
import { WORKSPACE_DOMAINS } from '../lib/hrOnboardingBridge';

export interface CompensationBreakdown {
  annualCtc: number;
  monthlyGross: number;
  basicAnnual: number;
  basicMonthly: number;
  hraAnnual: number;
  hraMonthly: number;
  specialAllowanceAnnual: number;
  specialAllowanceMonthly: number;
  employeePfMonthly: number;
  employeePfAnnual: number;
  employerPfMonthly: number;
  employerPfAnnual: number;
  gratuityMonthly: number;
  gratuityAnnual: number;
  professionalTaxMonthly: number;
  professionalTaxAnnual: number;
  netMonthlyTakeHome: number;
  netAnnualTakeHome: number;
}

export function calculateCompensationBreakdown(
  annualPackage: number,
  monthlyPfAmount: number,
  employerPfAmount: number,
  professionalTaxMonthly: number = 200,
  includeGratuity: boolean = false
): CompensationBreakdown {
  const safeAnnual = Math.max(0, Number(annualPackage) || 0);
  const empPfM = Math.max(0, Number(monthlyPfAmount) || 0);
  const emprPfM = Math.max(0, Number(monthlyPfAmount ? employerPfAmount : 0) || 0);
  const ptM = Math.max(0, Number(professionalTaxMonthly) || 0);

  const employerPfAnnual = emprPfM * 12;
  const employeePfAnnual = empPfM * 12;
  const professionalTaxAnnual = ptM * 12;

  // Standard 50% of CTC as Basic, 40% of Basic as HRA
  const basicAnnual = Math.round(safeAnnual * 0.5);
  const basicMonthly = Math.round(basicAnnual / 12);

  // Gratuity at 4.81% of Basic if enabled
  const gratuityAnnual = includeGratuity ? Math.round(basicAnnual * 0.0481) : 0;
  const gratuityMonthly = includeGratuity ? Math.round(gratuityAnnual / 12) : 0;

  // Gross salary excludes employer PF and statutory gratuity provision
  const annualGross = Math.max(0, safeAnnual - employerPfAnnual - gratuityAnnual);
  const monthlyGross = Math.round(annualGross / 12);

  const hraAnnual = Math.round(basicAnnual * 0.4);
  const hraMonthly = Math.round(hraAnnual / 12);

  const specialAllowanceAnnual = Math.max(0, annualGross - basicAnnual - hraAnnual);
  const specialAllowanceMonthly = Math.max(0, monthlyGross - basicMonthly - hraMonthly);

  const netMonthlyTakeHome = Math.max(0, monthlyGross - empPfM - ptM);
  const netAnnualTakeHome = netMonthlyTakeHome * 12;

  return {
    annualCtc: safeAnnual,
    monthlyGross,
    basicAnnual,
    basicMonthly,
    hraAnnual,
    hraMonthly,
    specialAllowanceAnnual,
    specialAllowanceMonthly,
    employeePfMonthly: empPfM,
    employeePfAnnual,
    employerPfMonthly: emprPfM,
    employerPfAnnual,
    gratuityMonthly,
    gratuityAnnual,
    professionalTaxMonthly: ptM,
    professionalTaxAnnual,
    netMonthlyTakeHome,
    netAnnualTakeHome,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateCredentialsForCandidate(candidate: CandidateRecord, indexOffset: number = 1) {
  const cleanFirst = candidate.fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)[0] || 'employee';
  const cleanLast = candidate.fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .slice(1)
    .join('') || 'cc';

  const randomSuffix = String(840 + indexOffset).padStart(4, '0');
  const employeeId = candidate.credentials?.employeeId || `CC-2026-${randomSuffix}`;
  const corporateEmail = `${cleanFirst}.${cleanLast}@${WORKSPACE_DOMAINS.WEBMAIL_DOMAIN}`;
  const capFirst = cleanFirst.charAt(0).toUpperCase() + cleanFirst.slice(1, 4);
  const temporaryPassword = `Cc#${capFirst}${randomSuffix}!9x`;
  const workspaceHandle = `@${cleanFirst}.${cleanLast}`;
  const twoFactorSetupCode = `CC2FA-${randomSuffix}-${cleanFirst.slice(0, 3).toUpperCase()}9`;

  const deptAccessMap: Record<CandidateRecord['department'], string[]> = {
    'Enterprise Sales': ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp CRM Pro', 'HubSpot Revenue Suite'],
    'Growth & Performance': ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp AdOps Console', 'Looker Attribution'],
    'Product Engineering': ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp GitHub Org', 'AWS Production IAM'],
    'Client Success': ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp Client Portal', 'Retention Analytics'],
    'Creative Strategy': ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp Brand Cloud', 'Figma Enterprise'],
  };

  return {
    employeeId,
    corporateEmail,
    temporaryPassword,
    portalUrl: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
    workspaceHandle,
    twoFactorSetupCode,
    accessGroups: deptAccessMap[candidate.department] || ['ClickCamp Workspace', 'Zoho Webmail'],
    generatedAt: new Date().toISOString().split('T')[0],
  };
}

export const COMMISSION_PRESETS = [
  {
    label: 'Enterprise Sales Tiered (8% - 12%)',
    commissionEligible: true,
    commissionPercentage: '8% Base / 12% Accelerator',
    monthlyQuotaTarget: 'INR 12,00,000 Net New ARR',
    commissionPayoutFrequency: 'Monthly' as const,
    commissionCriteria:
      'Eligible for 8% commission on Net Realized Revenue once monthly collected billing exceeds the baseline quota of INR 12,00,000. Achievements above 125% of monthly quota unlock a 12% accelerator rate on incremental revenue. Disbursed on the 10th of the following month upon invoice realization.',
  },
  {
    label: 'Growth & Ad-Spend ROAS Bonus (5%)',
    commissionEligible: true,
    commissionPercentage: '5% of Retainer Upsell + Performance Bonus',
    monthlyQuotaTarget: 'INR 25,00,000 Managed Ad Spend @ 3.2x ROAS',
    commissionPayoutFrequency: 'Quarterly' as const,
    commissionCriteria:
      'Entitled to 5% variable commission on net client retainer expansion and a quarterly performance bonus of INR 45,000 when portfolio blended ROAS meets or exceeds 3.2x across active ClickCamp performance accounts for two consecutive months.',
  },
  {
    label: 'Client Success Retention & NRR (6%)',
    commissionEligible: true,
    commissionPercentage: '6% on Contract Renewals & Expansion',
    monthlyQuotaTarget: '95% Gross Retention + INR 6,00,000 Upsell',
    commissionPayoutFrequency: 'Quarterly' as const,
    commissionCriteria:
      '6% commission payable on multi-quarter contract renewals and account expansion upgrades, subject to maintaining a minimum 95% gross logo retention rate across assigned ClickCamp key accounts.',
  },
  {
    label: 'Fixed Package Only (Zero Commission)',
    commissionEligible: false,
    commissionPercentage: '0% (Fixed CTC Structure)',
    monthlyQuotaTarget: 'Not Applicable',
    commissionPayoutFrequency: 'Not Applicable' as const,
    commissionCriteria:
      'This role operates on a 100% fixed compensation structure. Any discretionary annual performance bonus will be governed by ClickCamp Engineering & Product OKR review cycles.',
  },
];

export const INITIAL_CANDIDATES: CandidateRecord[] = [
  {
    id: 'cand-101',
    referenceCode: 'CC/HR/2026/OFF-841',
    fullName: 'Aarav Singhania',
    personalEmail: 'aarav.singhania@gmail.com',
    phone: '+91 98204 71290',
    designation: 'Senior Enterprise Account Executive',
    department: 'Enterprise Sales',
    reportingManager: 'Adnan Malik (Founder & Managing Director)',
    workLocation: 'Bengaluru HQ / Telangana Hybrid',
    employmentType: 'Full-Time Permanent',
    joiningDate: '2026-11-16',
    offerValidUntil: '2026-11-14',
    probationMonths: 3,
    noticePeriodDays: 60,
    annualPackage: 1850000,
    monthlyPfAmount: 3600,
    employerPfAmount: 3600,
    professionalTaxMonthly: 200,
    includeGratuity: true,
    panVerified: true,
    aadhaarVerified: true,
    uanVerified: true,
    commissionEligible: true,
    commissionPercentage: '8% Base / 12% Accelerator',
    monthlyQuotaTarget: 'INR 12,00,000 Net New ARR',
    commissionPayoutFrequency: 'Monthly',
    commissionCriteria:
      'Eligible for 8% commission on Net Realized Revenue once monthly collected billing exceeds the baseline quota of INR 12,00,000. Achievements above 125% of monthly quota unlock a 12% accelerator rate on incremental revenue. Disbursed on the 10th of the following month upon invoice realization.',
    stage: 'Login Credentials Generated',
    offerDeliveredAt: '2026-11-01',
    appointmentIssuedAt: '2026-11-05',
    syncedToWorkspace: true,
    lastSyncedAt: '2026-11-09 11:40 IST',
    credentials: {
      employeeId: 'CC-2026-0841',
      corporateEmail: 'aarav.singhania@clickcamp.site',
      temporaryPassword: 'Cc#Aara0841!9x',
      portalUrl: 'https://business.clickcamp.site/login',
      workspaceHandle: '@aarav.singhania',
      twoFactorSetupCode: 'CC2FA-0841-AAR9',
      accessGroups: ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp CRM Pro', 'HubSpot Revenue Suite'],
      generatedAt: '2026-11-08',
    },
    signatoryName: 'Umama Sheikh',
    signatoryTitle: 'Head of People Operations & HR',
    specialClauses:
      'Includes INR 36,000 annual communication and client travel reimbursement allowance billed against actuals.',
  },
  {
    id: 'cand-102',
    referenceCode: 'CC/HR/2026/OFF-842',
    fullName: 'Niharika Deshmukh',
    personalEmail: 'niharika.d94@outlook.com',
    phone: '+91 97651 33810',
    designation: 'Performance Marketing Lead',
    department: 'Growth & Performance',
    reportingManager: 'Adnan Malik (Founder & Managing Director)',
    workLocation: 'Bengaluru HQ / Telangana Hybrid',
    employmentType: 'Full-Time Permanent',
    joiningDate: '2026-11-20',
    offerValidUntil: '2026-11-15',
    probationMonths: 3,
    noticePeriodDays: 60,
    annualPackage: 1560000,
    monthlyPfAmount: 3600,
    employerPfAmount: 3600,
    professionalTaxMonthly: 200,
    includeGratuity: false,
    panVerified: true,
    aadhaarVerified: true,
    uanVerified: false,
    commissionEligible: true,
    commissionPercentage: '5% of Retainer Upsell + Performance Bonus',
    monthlyQuotaTarget: 'INR 25,00,000 Managed Ad Spend @ 3.2x ROAS',
    commissionPayoutFrequency: 'Quarterly',
    commissionCriteria:
      'Entitled to 5% variable commission on net client retainer expansion and a quarterly performance bonus of INR 45,000 when portfolio blended ROAS meets or exceeds 3.2x across active ClickCamp performance accounts for two consecutive months.',
    stage: 'Appointment Letter Issued',
    offerDeliveredAt: '2026-11-04',
    appointmentIssuedAt: '2026-11-08',
    syncedToWorkspace: false,
    signatoryName: 'Umama Sheikh',
    signatoryTitle: 'Head of People Operations & HR',
    specialClauses:
      'Subject to standard non-solicitation of ClickCamp managed agency clients for a period of 12 months post-separation.',
  },
  {
    id: 'cand-103',
    referenceCode: 'CC/HR/2026/OFF-843',
    fullName: 'Kabir Satpathy',
    personalEmail: 'kabir.satpathy@hey.com',
    phone: '+91 99108 45219',
    designation: 'Client Success & Retention Manager',
    department: 'Client Success',
    reportingManager: 'Umama Sheikh (Head of People Operations & HR)',
    workLocation: 'Bengaluru HQ — Indiranagar (On-Site)',
    employmentType: 'Full-Time Probationary',
    joiningDate: '2026-11-24',
    offerValidUntil: '2026-11-18',
    probationMonths: 6,
    noticePeriodDays: 45,
    annualPackage: 1140000,
    monthlyPfAmount: 1800,
    employerPfAmount: 1800,
    professionalTaxMonthly: 200,
    includeGratuity: false,
    panVerified: true,
    aadhaarVerified: false,
    uanVerified: false,
    commissionEligible: true,
    commissionPercentage: '6% on Contract Renewals & Expansion',
    monthlyQuotaTarget: '95% Gross Retention + INR 6,00,000 Upsell',
    commissionPayoutFrequency: 'Quarterly',
    commissionCriteria:
      '6% commission payable on multi-quarter contract renewals and account expansion upgrades, subject to maintaining a minimum 95% gross logo retention rate across assigned ClickCamp key accounts.',
    stage: 'Offer Letter Delivered',
    offerDeliveredAt: '2026-11-09',
    syncedToWorkspace: false,
    signatoryName: 'Umama Sheikh',
    signatoryTitle: 'Head of People Operations & HR',
    specialClauses:
      'Probation review scheduled at 90 days; eligible for early confirmation upon achieving 100% Q1 renewal target.',
  },
  {
    id: 'cand-104',
    referenceCode: 'CC/HR/2026/OFF-839',
    fullName: 'Devika Nair',
    personalEmail: 'devika.nair.dev@gmail.com',
    phone: '+91 94471 82044',
    designation: 'Senior Attribution & MarTech Engineer',
    department: 'Product Engineering',
    reportingManager: 'Adnan Malik (Founder & Managing Director)',
    workLocation: 'Remote — India',
    employmentType: 'Full-Time Permanent',
    joiningDate: '2026-11-12',
    offerValidUntil: '2026-11-10',
    probationMonths: 3,
    noticePeriodDays: 60,
    annualPackage: 2200000,
    monthlyPfAmount: 4500,
    employerPfAmount: 4500,
    professionalTaxMonthly: 200,
    includeGratuity: true,
    panVerified: true,
    aadhaarVerified: true,
    uanVerified: true,
    commissionEligible: false,
    commissionPercentage: '0% (Fixed CTC Structure)',
    monthlyQuotaTarget: 'Not Applicable',
    commissionPayoutFrequency: 'Not Applicable',
    commissionCriteria:
      'This role operates on a 100% fixed compensation structure. Any discretionary annual performance bonus will be governed by ClickCamp Engineering & Product OKR review cycles.',
    stage: 'Login Credentials Generated',
    offerDeliveredAt: '2026-10-28',
    appointmentIssuedAt: '2026-11-02',
    syncedToWorkspace: true,
    lastSyncedAt: '2026-11-09 10:15 IST',
    credentials: {
      employeeId: 'CC-2026-0839',
      corporateEmail: 'devika.nair@clickcamp.site',
      temporaryPassword: 'Cc#Devi0839!9x',
      portalUrl: 'https://business.clickcamp.site/login',
      workspaceHandle: '@devika.nair',
      twoFactorSetupCode: 'CC2FA-0839-DEV9',
      accessGroups: ['ClickCamp Workspace', 'Zoho Webmail', 'ClickCamp GitHub Org', 'AWS Production IAM'],
      generatedAt: '2026-11-05',
    },
    signatoryName: 'Umama Sheikh',
    signatoryTitle: 'Head of People Operations & HR',
    specialClauses:
      'Includes Apple MacBook Pro M4 16-inch workstation provisioning and INR 25,000 home-office ergonomic setup grant.',
  },
];
