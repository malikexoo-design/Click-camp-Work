export type OnboardingStage =
  | 'Offer Letter Delivered'
  | 'Appointment Letter Issued'
  | 'Login Credentials Generated';

export type DocumentType = 'offer' | 'appointment' | 'credentials';

export interface EmployeeCredentials {
  employeeId: string;
  corporateEmail: string;
  temporaryPassword: string;
  portalUrl: string;
  workspaceHandle: string;
  twoFactorSetupCode: string;
  accessGroups: string[];
  generatedAt: string;
}

export interface CandidateRecord {
  id: string;
  referenceCode: string;
  fullName: string;
  personalEmail: string;
  phone: string;
  designation: string;
  department: 'Growth & Performance' | 'Enterprise Sales' | 'Product Engineering' | 'Client Success' | 'Creative Strategy';
  reportingManager: string;
  workLocation: string;
  employmentType: 'Full-Time Permanent' | 'Full-Time Probationary' | 'Executive Contract';
  joiningDate: string;
  offerValidUntil: string;
  probationMonths: number;
  noticePeriodDays: number;

  // Compensation & Statutory PF / Gratuity
  annualPackage: number; // Annual CTC in INR
  monthlyPfAmount: number; // Employee PF monthly deduction
  employerPfAmount: number; // Employer PF monthly contribution
  professionalTaxMonthly: number;
  includeGratuity: boolean;

  // Statutory KYC Verification Flags (for Click-Camp-Business-main DocumentDossierModal.tsx)
  panVerified: boolean;
  aadhaarVerified: boolean;
  uanVerified: boolean;

  // Commission Criteria
  commissionEligible: boolean;
  commissionPercentage: string;
  monthlyQuotaTarget: string;
  commissionPayoutFrequency: 'Monthly' | 'Quarterly' | 'Milestone-Based' | 'Not Applicable';
  commissionCriteria: string; // Detailed clause printed on Offer & Appointment letters

  // Stage Tracking & Timestamps
  stage: OnboardingStage;
  offerDeliveredAt: string;
  appointmentIssuedAt?: string;
  credentials?: EmployeeCredentials;

  // Workspace Sync Metadata (business.clickcamp.site)
  syncedToWorkspace?: boolean;
  lastSyncedAt?: string;

  // Signatory & Notes
  signatoryName: string;
  signatoryTitle: string;
  specialClauses: string;
}

export interface WorkspaceAuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  corporateEmail: string;
  ssoPortal: string;
  annualCtc: number;
  createdAt: string;
}
