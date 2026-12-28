import { CandidateRecord, WorkspaceAuditLog } from '../types';
import { generateCredentialsForCandidate } from '../data/initialCandidates';

export const WORKSPACE_DOMAINS = {
  PUBLIC_SITE: 'https://clickcamp.site',
  VERIFY_PORTAL: 'https://clickcamp.site/verify',
  BUSINESS_PORTAL: 'https://business.clickcamp.site',
  SSO_LOGIN_URL: 'https://business.clickcamp.site/login',
  HR_SUBDOMAIN: 'https://hr.clickcamp.site',
  WEBMAIL_DOMAIN: 'clickcamp.site',
};

export const BRAND_ASSETS = {
  CLICKCAMP_LOGO: '/assets/aistudio/Screenshot_2026-10-24-00-57-32-302_com.whatsapp.w4b-edit_b2bfc3c1.jpg',
  AUTHORIZED_SIGNATURE: '/assets/aistudio/richard-branson-signature-signaturely_7158d732.png',
};

export interface SupabaseConnectionConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export function mapStageToNumber(stage: CandidateRecord['stage']): 1 | 2 | 3 {
  if (stage === 'Login Credentials Generated') return 3;
  if (stage === 'Appointment Letter Issued') return 2;
  return 1;
}

export function buildSupabaseCandidatePayload(candidate: CandidateRecord, indexOffset = 1) {
  const creds = candidate.credentials || generateCredentialsForCandidate(candidate, indexOffset);
  const stageNum = mapStageToNumber(candidate.stage);

  return {
    employee_id: creds.employeeId,
    reference_code: candidate.referenceCode,
    full_name: candidate.fullName,
    personal_email: candidate.personalEmail,
    corporate_email: creds.corporateEmail,
    phone: candidate.phone,
    designation: candidate.designation,
    department: candidate.department,
    reporting_manager: candidate.reportingManager,
    work_location: candidate.workLocation,
    employment_type: candidate.employmentType,
    joining_date: candidate.joiningDate,
    offer_valid_until: candidate.offerValidUntil,
    probation_months: candidate.probationMonths,
    notice_days: candidate.noticePeriodDays,
    annual_ctc: candidate.annualPackage,
    employee_pf_monthly: candidate.monthlyPfAmount,
    employer_pf_monthly: candidate.employerPfAmount,
    include_gratuity: candidate.includeGratuity,
    commission_slab: candidate.commissionPercentage,
    quota_target: candidate.monthlyQuotaTarget,
    payout_cadence: candidate.commissionPayoutFrequency,
    commission_clause: candidate.commissionCriteria,
    temp_password: creds.temporaryPassword,
    slack_handle: creds.workspaceHandle,
    two_factor_key: creds.twoFactorSetupCode,
    sso_portal_url: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
    access_groups: creds.accessGroups,
    pan_verified: candidate.panVerified,
    aadhaar_verified: candidate.aadhaarVerified,
    uan_verified: candidate.uanVerified,
    stage: stageNum,
    signatory_name: candidate.signatoryName,
    signatory_title: candidate.signatoryTitle,
    synced_to_workspace: stageNum === 3,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Syncs a single candidate or batch of candidates to Click-Camp-Business-main
 * via Supabase REST endpoint (if configured) and returns an audit log entry.
 */
export async function syncCandidateToBusinessWorkspace(
  candidate: CandidateRecord,
  actorName = 'Umama Sheikh (HR)',
  config?: SupabaseConnectionConfig
): Promise<{
  success: boolean;
  mode: 'supabase_live' | 'workspace_bridge';
  auditEntry: WorkspaceAuditLog;
  payload: ReturnType<typeof buildSupabaseCandidatePayload>;
}> {
  const payload = buildSupabaseCandidatePayload(candidate, 5);
  const nowIso = new Date().toISOString();

  const auditEntry: WorkspaceAuditLog = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor: actorName,
    action:
      payload.stage === 3
        ? 'PROVISIONED_STAGE_3_CREDENTIALS'
        : `SYNCED_STAGE_${payload.stage}_DOSSIER`,
    target: `${candidate.fullName} (${payload.employee_id})`,
    corporateEmail: payload.corporate_email,
    ssoPortal: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
    annualCtc: candidate.annualPackage,
    createdAt: nowIso,
  };

  if (config?.supabaseUrl && config?.supabaseAnonKey) {
    try {
      const cleanUrl = config.supabaseUrl.replace(/\/+$/, '');
      const headers = {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${config.supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      };

      await fetch(`${cleanUrl}/rest/v1/hr_onboarding_candidates?on_conflict=employee_id`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (payload.stage === 3) {
        await fetch(`${cleanUrl}/rest/v1/employees?on_conflict=employee_id`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            employee_id: payload.employee_id,
            name: payload.full_name,
            email: payload.corporate_email,
            personal_email: payload.personal_email,
            phone: payload.phone,
            role: payload.designation,
            department: payload.department,
            manager: payload.reporting_manager,
            joining_date: payload.joining_date,
            annual_ctc: payload.annual_ctc,
            temp_password: payload.temp_password,
            two_factor_key: payload.two_factor_key,
            status: 'Active',
          }),
        });

        await fetch(`${cleanUrl}/rest/v1/audit_logs`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            actor: auditEntry.actor,
            action: auditEntry.action,
            target: auditEntry.target,
            metadata: {
              corporateEmail: auditEntry.corporateEmail,
              ssoPortal: auditEntry.ssoPortal,
              annualCtc: auditEntry.annualCtc,
            },
            created_at: nowIso,
          }),
        });
      }

      return { success: true, mode: 'supabase_live', auditEntry, payload };
    } catch (err) {
      console.warn('Supabase live sync fallback to workspace bridge payload:', err);
    }
  }

  return { success: true, mode: 'workspace_bridge', auditEntry, payload };
}

export function exportWorkspaceSyncJson(candidates: CandidateRecord[]) {
  const payloads = candidates.map((c, idx) => buildSupabaseCandidatePayload(c, idx + 1));
  const stage3Employees = payloads
    .filter((p) => p.stage === 3)
    .map((p) => ({
      employee_id: p.employee_id,
      name: p.full_name,
      email: p.corporate_email,
      personal_email: p.personal_email,
      phone: p.phone,
      role: p.designation,
      department: p.department,
      manager: p.reporting_manager,
      joining_date: p.joining_date,
      annual_ctc: p.annual_ctc,
      temp_password: p.temp_password,
      two_factor_key: p.two_factor_key,
      sso_portal_url: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
      status: 'Active',
    }));

  const bundle = {
    schemaVersion: '2026.11-clickcamp-business',
    targetDomains: WORKSPACE_DOMAINS,
    exportedAt: new Date().toISOString(),
    hr_onboarding_candidates: payloads,
    employees_provisioned_for_login_portal: stage3Employees,
  };

  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ClickCamp_Business_Workspace_Sync.json';
  a.click();
  URL.revokeObjectURL(url);
}
