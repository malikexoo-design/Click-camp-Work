import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  ArrowRight,
  KeyRound,
  Check,
  Copy,
  RefreshCw,
  X,
  Database,
  Globe,
  ShieldCheck,
  FileJson,
} from 'lucide-react';
import {
  CandidateRecord,
  DocumentType,
  OnboardingStage,
  EmployeeCredentials,
  WorkspaceAuditLog,
} from './types';
import {
  INITIAL_CANDIDATES,
  calculateCompensationBreakdown,
  formatINR,
  generateCredentialsForCandidate,
  COMMISSION_PRESETS,
} from './data/initialCandidates';
import {
  downloadOfferLetterPdf,
  downloadAppointmentLetterPdf,
  downloadCredentialsPdf,
} from './utils/pdfGenerator';
import {
  WORKSPACE_DOMAINS,
  BRAND_ASSETS,
  SupabaseConnectionConfig,
  syncCandidateToBusinessWorkspace,
  exportWorkspaceSyncJson,
} from './lib/hrOnboardingBridge';
import { CandidateFormPanel } from './components/CandidateFormPanel';
import { DocumentPreviewSheet } from './components/DocumentPreviewSheet';

function createBlankCandidate(nextNumber: number): CandidateRecord {
  const today = new Date().toISOString().split('T')[0];
  return {
    id: `cand-${Date.now()}`,
    referenceCode: `CC/HR/2026/OFF-${840 + nextNumber}`,
    fullName: 'Rohan Kulkarni',
    personalEmail: 'rohan.kulkarni@gmail.com',
    phone: '+91 98201 64500',
    designation: 'Senior Growth & Performance Strategist',
    department: 'Growth & Performance',
    reportingManager: 'Adnan Malik (Founder & Managing Director)',
    workLocation: 'Bengaluru HQ / Telangana Hybrid',
    employmentType: 'Full-Time Permanent',
    joiningDate: '2026-11-25',
    offerValidUntil: '2026-11-18',
    probationMonths: 3,
    noticePeriodDays: 60,
    annualPackage: 1450000,
    monthlyPfAmount: 3600,
    employerPfAmount: 3600,
    professionalTaxMonthly: 200,
    includeGratuity: false,
    panVerified: true,
    aadhaarVerified: true,
    uanVerified: false,
    commissionEligible: true,
    commissionPercentage: COMMISSION_PRESETS[1].commissionPercentage,
    monthlyQuotaTarget: COMMISSION_PRESETS[1].monthlyQuotaTarget,
    commissionPayoutFrequency: COMMISSION_PRESETS[1].commissionPayoutFrequency,
    commissionCriteria: COMMISSION_PRESETS[1].commissionCriteria,
    stage: 'Offer Letter Delivered',
    offerDeliveredAt: today,
    syncedToWorkspace: false,
    signatoryName: 'Umama Sheikh',
    signatoryTitle: 'Head of People Operations & HR',
    specialClauses:
      'Includes performance ad-account certification sponsorship and standard ClickCamp hybrid work allowance.',
  };
}

const INITIAL_AUDIT_LOGS: WorkspaceAuditLog[] = [
  {
    id: 'audit-1',
    actor: 'Umama Sheikh (HR)',
    action: 'PROVISIONED_STAGE_3_CREDENTIALS',
    target: 'Aarav Singhania (CC-2026-0841)',
    corporateEmail: 'aarav.singhania@clickcamp.site',
    ssoPortal: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
    annualCtc: 1850000,
    createdAt: '2026-11-09T06:10:00Z',
  },
  {
    id: 'audit-2',
    actor: 'Adnan Malik (MD)',
    action: 'PROVISIONED_STAGE_3_CREDENTIALS',
    target: 'Devika Nair (CC-2026-0839)',
    corporateEmail: 'devika.nair@clickcamp.site',
    ssoPortal: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
    annualCtc: 2200000,
    createdAt: '2026-11-09T04:45:00Z',
  },
];

export default function App() {
  const [activeHrModule, setActiveHrModule] = useState<
    'offer_studio' | 'directory' | 'bridge_setup'
  >('offer_studio');
  const [candidates, setCandidates] = useState<CandidateRecord[]>(INITIAL_CANDIDATES);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(INITIAL_CANDIDATES[0].id);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [newDraft, setNewDraft] = useState<CandidateRecord>(() =>
    createBlankCandidate(INITIAL_CANDIDATES.length + 1)
  );
  const [activeDocTab, setActiveDocTab] = useState<DocumentType>('offer');
  const [stageFilter, setStageFilter] = useState<'ALL' | OnboardingStage>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [credentialModalCandidateId, setCredentialModalCandidateId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<WorkspaceAuditLog[]>(INITIAL_AUDIT_LOGS);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState<boolean>(false);
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConnectionConfig>({
    supabaseUrl: '',
    supabaseAnonKey: '',
  });

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  // Active candidate being edited or previewed in the Studio
  const activeStudioCandidate = useMemo(() => {
    if (isCreatingNew) return newDraft;
    return candidates.find((c) => c.id === selectedCandidateId) || candidates[0];
  }, [isCreatingNew, newDraft, candidates, selectedCandidateId]);

  const handleStudioChange = (updated: CandidateRecord) => {
    if (isCreatingNew) {
      setNewDraft(updated);
    } else {
      setCandidates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    }
  };

  const handleSaveStudioCandidate = () => {
    if (!activeStudioCandidate.fullName.trim()) {
      triggerToast('Please enter the candidate full name before saving.');
      return;
    }
    if (isCreatingNew) {
      setCandidates((prev) => [newDraft, ...prev]);
      setSelectedCandidateId(newDraft.id);
      setIsCreatingNew(false);
      setActiveDocTab('offer');
      triggerToast(
        `Offer Letter created & logged for ${newDraft.fullName} (Stage 1: Offer Letter Delivered)`
      );
    } else {
      triggerToast(`Updated compensation & documentation profile for ${activeStudioCandidate.fullName}`);
    }
  };

  const handleStartNewCandidate = () => {
    const fresh = createBlankCandidate(candidates.length + 1);
    setNewDraft(fresh);
    setIsCreatingNew(true);
    setActiveHrModule('offer_studio');
    setActiveDocTab('offer');
    const studioEl = document.getElementById('document-studio');
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCandidateForStudio = (candidate: CandidateRecord, docType?: DocumentType) => {
    setIsCreatingNew(false);
    setSelectedCandidateId(candidate.id);
    if (docType) {
      setActiveDocTab(docType);
    } else if (candidate.stage === 'Login Credentials Generated') {
      setActiveDocTab('credentials');
    } else if (candidate.stage === 'Appointment Letter Issued') {
      setActiveDocTab('appointment');
    } else {
      setActiveDocTab('offer');
    }
  };

  // Sync a single candidate to business.clickcamp.site
  const handleSyncSingleCandidate = async (candidate: CandidateRecord) => {
    const creds =
      candidate.credentials || generateCredentialsForCandidate(candidate, candidates.length + 2);
    const enrichedCandidate: CandidateRecord = {
      ...candidate,
      credentials: creds,
      syncedToWorkspace: true,
      lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
    };

    const result = await syncCandidateToBusinessWorkspace(
      enrichedCandidate,
      `${candidate.signatoryName} (HR)`,
      supabaseConfig.supabaseUrl ? supabaseConfig : undefined
    );

    setCandidates((prev) =>
      prev.map((c) => (c.id === candidate.id ? enrichedCandidate : c))
    );
    setAuditLogs((prev) => [result.auditEntry, ...prev]);
    triggerToast(
      `Synced ${candidate.fullName} (${creds.corporateEmail}) to business.clickcamp.site`
    );
  };

  // Sync all candidates and export ClickCamp_Business_Workspace_Sync.json
  const handleSyncAllToWorkspace = async () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';
    const updatedList = candidates.map((c, idx) => ({
      ...c,
      credentials: c.credentials || generateCredentialsForCandidate(c, idx + 1),
      syncedToWorkspace: true,
      lastSyncedAt: nowTime,
    }));
    setCandidates(updatedList);
    exportWorkspaceSyncJson(updatedList);
    triggerToast(
      `Synced ${updatedList.length} candidates to business.clickcamp.site & downloaded Workspace Sync JSON`
    );
  };

  // Advance candidate through the 3 onboarding stages
  const handleAdvanceStage = (candidateId: string) => {
    const today = new Date().toISOString().split('T')[0];
    setCandidates((prev) =>
      prev.map((cand, idx) => {
        if (cand.id !== candidateId) return cand;

        if (cand.stage === 'Offer Letter Delivered') {
          const updated: CandidateRecord = {
            ...cand,
            stage: 'Appointment Letter Issued',
            appointmentIssuedAt: today,
          };
          setSelectedCandidateId(cand.id);
          setIsCreatingNew(false);
          setActiveDocTab('appointment');
          triggerToast(
            `${cand.fullName} advanced to Stage 2: Appointment Letter Issued (${cand.referenceCode.replace('OFF-', 'APT-')})`
          );
          return updated;
        }

        if (cand.stage === 'Appointment Letter Issued') {
          const generatedCreds =
            cand.credentials || generateCredentialsForCandidate(cand, idx + 5);
          const updated: CandidateRecord = {
            ...cand,
            stage: 'Login Credentials Generated',
            appointmentIssuedAt: cand.appointmentIssuedAt || today,
            credentials: generatedCreds,
            syncedToWorkspace: true,
            lastSyncedAt: 'Just now',
          };
          setSelectedCandidateId(cand.id);
          setIsCreatingNew(false);
          setActiveDocTab('credentials');

          // Log audit event
          const newLog: WorkspaceAuditLog = {
            id: `audit-${Date.now()}`,
            actor: `${cand.signatoryName} (HR)`,
            action: 'PROVISIONED_STAGE_3_CREDENTIALS',
            target: `${cand.fullName} (${generatedCreds.employeeId})`,
            corporateEmail: generatedCreds.corporateEmail,
            ssoPortal: WORKSPACE_DOMAINS.SSO_LOGIN_URL,
            annualCtc: cand.annualPackage,
            createdAt: new Date().toISOString(),
          };
          setAuditLogs((logs) => [newLog, ...logs]);

          triggerToast(
            `Employee ID ${generatedCreds.employeeId} (${generatedCreds.corporateEmail}) provisioned & synced to business.clickcamp.site`
          );
          return updated;
        }

        return cand;
      })
    );
  };

  // Directly set a candidate to any specific stage
  const handleSetDirectStage = (candidateId: string, targetStage: OnboardingStage) => {
    const today = new Date().toISOString().split('T')[0];
    setCandidates((prev) =>
      prev.map((cand, idx) => {
        if (cand.id !== candidateId) return cand;
        const creds =
          targetStage === 'Login Credentials Generated'
            ? cand.credentials || generateCredentialsForCandidate(cand, idx + 5)
            : cand.credentials;
        const apptDate =
          targetStage !== 'Offer Letter Delivered'
            ? cand.appointmentIssuedAt || today
            : cand.appointmentIssuedAt;

        return {
          ...cand,
          stage: targetStage,
          appointmentIssuedAt: apptDate,
          credentials: creds,
          syncedToWorkspace: targetStage === 'Login Credentials Generated' ? true : cand.syncedToWorkspace,
        };
      })
    );
    triggerToast(`Updated onboarding stage to "${targetStage}"`);
  };

  // Update credentials inside the Credential Vault Modal
  const handleUpdateCredentials = (candidateId: string, updatedCreds: EmployeeCredentials) => {
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === candidateId
          ? {
              ...c,
              stage: 'Login Credentials Generated',
              appointmentIssuedAt: c.appointmentIssuedAt || new Date().toISOString().split('T')[0],
              credentials: updatedCreds,
              syncedToWorkspace: true,
            }
          : c
      )
    );
  };

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchesStage = stageFilter === 'ALL' || c.stage === stageFilter;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesStage;
      const matchText =
        c.fullName.toLowerCase().includes(q) ||
        c.designation.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.referenceCode.toLowerCase().includes(q) ||
        (c.credentials?.employeeId.toLowerCase().includes(q) ?? false) ||
        (c.credentials?.corporateEmail.toLowerCase().includes(q) ?? false);
      return matchesStage && matchText;
    });
  }, [candidates, stageFilter, searchQuery]);

  // Metrics
  const stats = useMemo(() => {
    const offerCount = candidates.filter((c) => c.stage === 'Offer Letter Delivered').length;
    const appointmentCount = candidates.filter(
      (c) => c.stage === 'Appointment Letter Issued'
    ).length;
    const credentialsCount = candidates.filter(
      (c) => c.stage === 'Login Credentials Generated'
    ).length;
    const syncedCount = candidates.filter((c) => c.syncedToWorkspace).length;
    const totalAnnualPayroll = candidates.reduce((acc, c) => acc + c.annualPackage, 0);
    const totalMonthlyPf = candidates.reduce(
      (acc, c) => acc + c.monthlyPfAmount + c.employerPfAmount,
      0
    );
    return {
      total: candidates.length,
      offerCount,
      appointmentCount,
      credentialsCount,
      syncedCount,
      totalAnnualPayroll,
      totalMonthlyPf,
    };
  }, [candidates]);

  const modalCandidate = useMemo(
    () => candidates.find((c) => c.id === credentialModalCandidateId) || null,
    [candidates, credentialModalCandidateId]
  );

  const handleCopyText = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(label);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-4 bg-white border-b border-slate-200">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={() => setActiveHrModule('offer_studio')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
        >
          Click.camp
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#pipeline-tracker"
            onClick={() => setActiveHrModule('offer_studio')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Pipeline Tracker
          </a>
          <a
            href="#document-studio"
            onClick={() => setActiveHrModule('offer_studio')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Document Studio
          </a>
          <a
            href="#credential-vault"
            onClick={() => setActiveHrModule('offer_studio')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Credential Vault
          </a>
          <button
            type="button"
            onClick={() => setActiveHrModule('bridge_setup')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Workspace Bridge
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleStartNewCandidate}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Candidate Offer
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 text-xs font-medium text-white bg-slate-900 rounded-lg shadow-lg border border-slate-700">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Content Container */}
      <main id="top" className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-7 space-y-8">
        {/* HRWorkspace Sub-Navigation & Live Domain Sync Toolbar */}
        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveHrModule('offer_studio')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeHrModule === 'offer_studio'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Offer, CTC & Credential Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveHrModule('directory')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeHrModule === 'directory'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              HR Employee Directory & Dossiers ({stats.credentialsCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveHrModule('bridge_setup')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeHrModule === 'bridge_setup'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Supabase & Domain Routing (clickcamp.site)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs font-mono tabular-nums text-slate-600">
              Connected: <span className="font-semibold text-slate-900">business.clickcamp.site</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span>clickcamp.site</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="text-emerald-700 font-medium">Supabase Realtime Ready</span>
            </div>

            <button
              type="button"
              onClick={() => setSupabaseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Supabase Config</span>
            </button>

            <button
              type="button"
              onClick={handleSyncAllToWorkspace}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync to business.clickcamp.site</span>
            </button>
          </div>
        </div>

        {/* Page Header & 4-Column Onboarding Stage KPI Strip */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex items-center gap-4 max-w-2xl">
              <div className="w-16 h-12 rounded-lg overflow-hidden border border-slate-200 bg-[#F2F2F2] flex items-center justify-center shrink-0">
                <img
                  src={BRAND_ASSETS.CLICKCAMP_LOGO}
                  alt="Click.camp Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-medium text-slate-500">
                  ClickCamp People Operations · Zoho Webmail (@clickcamp.site) & SSO Provisioning
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display text-balance">
                  Candidate Offer, Appointment & Credential Automation Portal
                </h1>
              </div>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Committed CTC: <span className="font-semibold text-slate-900">{formatINR(stats.totalAnnualPayroll)}</span>
              <span className="mx-2 text-slate-300">·</span>
              Monthly EPFO PF: <span className="font-semibold text-slate-900">{formatINR(stats.totalMonthlyPf)}/mo</span>
              <span className="mx-2 text-slate-300">·</span>
              Synced: <span className="font-semibold text-emerald-700">{stats.syncedCount}/{stats.total}</span>
            </div>
          </div>

          {/* 4-Column Stage Progression KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-5 space-y-1">
              <div className="text-xs text-slate-500">Total Onboarding Pipeline</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {stats.total} Candidates
              </div>
              <div className="text-xs text-slate-500 pt-1">
                Active across Click.camp practices
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs text-slate-500">Stage 01 · Offer Letter Delivered</div>
              <div className="text-2xl font-bold text-amber-700 font-mono tabular-nums">
                {stats.offerCount} Pending Acceptance
              </div>
              <div className="text-xs text-slate-500 pt-1">
                CTC, PF & commission terms dispatched
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs text-slate-500">Stage 02 · Appointment Letter Issued</div>
              <div className="text-2xl font-bold text-sky-800 font-mono tabular-nums">
                {stats.appointmentCount} Contracted
              </div>
              <div className="text-xs text-slate-500 pt-1">
                Formal employment articles executed
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs text-slate-500">Stage 03 · Login Credentials Generated</div>
              <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                {stats.credentialsCount} Provisioned
              </div>
              <div className="text-xs text-slate-500 pt-1">
                Synced to business.clickcamp.site/login
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 1: OFFER, CTC & CREDENTIAL STUDIO */}
        {activeHrModule === 'offer_studio' && (
          <>
            {/* SECTION 1: EMPLOYEE ONBOARDING TRACKING DASHBOARD */}
            <section id="pipeline-tracker" className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 font-display">
                    01. Employee Onboarding Stage Tracking Dashboard
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Track candidates from Offer Letter Delivered to Appointment Letter Issued and generate `@clickcamp.site` Login Credentials PDFs.
                  </p>
                </div>

                {/* Interactive Filter Bar & Search */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setStageFilter('ALL')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stageFilter === 'ALL'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All ({candidates.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageFilter('Offer Letter Delivered')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stageFilter === 'Offer Letter Delivered'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Offer Delivered ({stats.offerCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageFilter('Appointment Letter Issued')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stageFilter === 'Appointment Letter Issued'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Appointment Issued ({stats.appointmentCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageFilter('Login Credentials Generated')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stageFilter === 'Login Credentials Generated'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Credentials Generated ({stats.credentialsCount})
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search candidate, ID, @clickcamp.site..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 w-60"
                    />
                  </div>
                </div>
              </div>

              {/* High-Density Tracking Table */}
              <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                        <th className="py-3 px-4">Candidate & Role</th>
                        <th className="py-3 px-4 text-right">Package & PF</th>
                        <th className="py-3 px-4">Commission Criteria</th>
                        <th className="py-3 px-4">Onboarding Stage Progression</th>
                        <th className="py-3 px-4">Employee ID & @clickcamp.site</th>
                        <th className="py-3 px-4 text-right">PDF Deliverables & Sync</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {filteredCandidates.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-500">
                            <div className="space-y-2">
                              <p>No candidate records match the current stage filter or search query.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setStageFilter('ALL');
                                  setSearchQuery('');
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                              >
                                Reset Filters
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredCandidates.map((cand) => {
                          const isSelected = !isCreatingNew && cand.id === selectedCandidateId;
                          const stepIndex =
                            cand.stage === 'Offer Letter Delivered'
                              ? 1
                              : cand.stage === 'Appointment Letter Issued'
                              ? 2
                              : 3;

                          return (
                            <tr
                              key={cand.id}
                              onClick={() => handleSelectCandidateForStudio(cand)}
                              className={`transition-colors cursor-pointer ${
                                isSelected ? 'bg-slate-100/70' : 'hover:bg-slate-50/80'
                              }`}
                            >
                              {/* Candidate & Role */}
                              <td className="py-3.5 px-4 align-top">
                                <div className="font-semibold text-slate-900">{cand.fullName}</div>
                                <div className="text-slate-600 mt-0.5">
                                  {cand.designation} · {cand.department}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                                  {cand.referenceCode} · Joins {cand.joiningDate}
                                </div>
                              </td>

                              {/* Package & PF */}
                              <td className="py-3.5 px-4 text-right align-top font-mono tabular-nums">
                                <div className="font-semibold text-slate-900">
                                  {formatINR(cand.annualPackage)}/yr
                                </div>
                                <div className="text-slate-600 text-[11px] mt-0.5">
                                  Emp PF: {formatINR(cand.monthlyPfAmount)}/mo
                                </div>
                                <div className="text-slate-400 text-[11px]">
                                  Empr PF: {formatINR(cand.employerPfAmount)}/mo
                                </div>
                              </td>

                              {/* Commission Criteria */}
                              <td className="py-3.5 px-4 align-top max-w-xs">
                                <div className="font-medium text-slate-900">
                                  {cand.commissionPercentage}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                                  {cand.monthlyQuotaTarget} · {cand.commissionPayoutFrequency}
                                </div>
                              </td>

                              {/* Onboarding Stage Progression */}
                              <td
                                className="py-3.5 px-4 align-top"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className={`font-semibold ${
                                        stepIndex === 3
                                          ? 'text-emerald-700'
                                          : stepIndex === 2
                                          ? 'text-sky-800'
                                          : 'text-amber-700'
                                      }`}
                                    >
                                      0{stepIndex}. {cand.stage}
                                    </span>
                                  </div>

                                  {/* 3-Step Interactive Progress Switcher */}
                                  <div className="grid grid-cols-3 gap-1 w-56">
                                    <button
                                      type="button"
                                      title="Set Stage 1: Offer Letter Delivered"
                                      onClick={() =>
                                        handleSetDirectStage(cand.id, 'Offer Letter Delivered')
                                      }
                                      className={`h-1.5 rounded-sm transition-colors cursor-pointer ${
                                        stepIndex >= 1 ? 'bg-slate-900' : 'bg-slate-200'
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      title="Set Stage 2: Appointment Letter Issued"
                                      onClick={() =>
                                        handleSetDirectStage(cand.id, 'Appointment Letter Issued')
                                      }
                                      className={`h-1.5 rounded-sm transition-colors cursor-pointer ${
                                        stepIndex >= 2 ? 'bg-slate-900' : 'bg-slate-200'
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      title="Set Stage 3: Login Credentials Generated"
                                      onClick={() =>
                                        handleSetDirectStage(
                                          cand.id,
                                          'Login Credentials Generated'
                                        )
                                      }
                                      className={`h-1.5 rounded-sm transition-colors cursor-pointer ${
                                        stepIndex >= 3 ? 'bg-emerald-600' : 'bg-slate-200'
                                      }`}
                                    />
                                  </div>

                                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                    Offer: {cand.offerDeliveredAt}
                                    {cand.appointmentIssuedAt &&
                                      ` · Appt: ${cand.appointmentIssuedAt}`}
                                  </div>
                                </div>
                              </td>

                              {/* Employee ID & Login */}
                              <td
                                className="py-3.5 px-4 align-top"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {cand.credentials ? (
                                  <div className="space-y-0.5 font-mono tabular-nums">
                                    <div className="font-semibold text-slate-900">
                                      {cand.credentials.employeeId}
                                    </div>
                                    <div className="text-[11px] text-slate-600">
                                      {cand.credentials.corporateEmail}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setCredentialModalCandidateId(cand.id)}
                                      className="text-[11px] font-sans font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900 cursor-pointer"
                                    >
                                      View / Edit Login Details
                                    </button>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <div className="text-slate-400 text-[11px]">
                                      Pending Stage 3 Provisioning
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleSetDirectStage(
                                          cand.id,
                                          'Login Credentials Generated'
                                        );
                                      }}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-800 hover:text-slate-950 underline underline-offset-2 cursor-pointer"
                                    >
                                      <KeyRound className="w-3 h-3" />
                                      <span>Generate Employee ID Now</span>
                                    </button>
                                  </div>
                                )}
                              </td>

                              {/* PDF Deliverables & Stage Action Buttons */}
                              <td
                                className="py-3.5 px-4 text-right align-top"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await downloadOfferLetterPdf(cand);
                                      triggerToast(
                                        `Downloaded Offer Letter PDF for ${cand.fullName}`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Offer PDF</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await downloadAppointmentLetterPdf(cand);
                                      triggerToast(
                                        `Downloaded Appointment Letter PDF for ${cand.fullName}`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Appointment PDF</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!cand.credentials) {
                                        handleSetDirectStage(
                                          cand.id,
                                          'Login Credentials Generated'
                                        );
                                      }
                                      await downloadCredentialsPdf(cand);
                                      triggerToast(
                                        `Downloaded Final Employee ID & Credentials PDF for ${cand.fullName}`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <KeyRound className="w-3 h-3" />
                                    <span>Credentials PDF</span>
                                  </button>

                                  {cand.stage !== 'Login Credentials Generated' && (
                                    <button
                                      type="button"
                                      onClick={() => handleAdvanceStage(cand.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <span>
                                        {cand.stage === 'Offer Letter Delivered'
                                          ? 'Issue Appointment'
                                          : 'Generate Login ID'}
                                      </span>
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* SECTION 2: DOCUMENT STUDIO (CANDIDATE FORM + LIVE PDF PREVIEW) */}
            <section id="document-studio" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 font-display">
                    02. Candidate Documentation Studio & Live PDF Generator
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure candidate name, annual package, statutory PF amount, and commission criteria on the left; preview and download official signed Click.camp PDFs on the right.
                  </p>
                </div>

                {/* Candidate Selector Dropdown for Quick Switching */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Active Candidate:
                  </span>
                  <select
                    value={isCreatingNew ? '__NEW__' : selectedCandidateId}
                    onChange={(e) => {
                      if (e.target.value === '__NEW__') {
                        handleStartNewCandidate();
                      } else {
                        const found = candidates.find((c) => c.id === e.target.value);
                        if (found) handleSelectCandidateForStudio(found);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  >
                    {isCreatingNew && (
                      <option value="__NEW__">
                        + New Candidate Draft ({newDraft.fullName || 'Untitled'})
                      </option>
                    )}
                    {candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} — {c.designation} ({c.stage})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 5 Columns: Candidate Input & Compensation Studio */}
                <div className="lg:col-span-5">
                  <CandidateFormPanel
                    draft={activeStudioCandidate}
                    isNewCandidate={isCreatingNew}
                    onChange={handleStudioChange}
                    onSaveCandidate={handleSaveStudioCandidate}
                    onDownloadOfferNow={async () => {
                      await downloadOfferLetterPdf(activeStudioCandidate);
                      triggerToast(
                        `Generated & downloaded Offer Letter PDF for ${activeStudioCandidate.fullName}`
                      );
                    }}
                    onResetToNew={handleStartNewCandidate}
                  />
                </div>

                {/* Right 7 Columns: Live Document Preview & Multi-Doc PDF Exporter */}
                <div className="lg:col-span-7">
                  <DocumentPreviewSheet
                    candidate={activeStudioCandidate}
                    activeDoc={activeDocTab}
                    onSelectDoc={setActiveDocTab}
                    onAdvanceStage={(id) => {
                      if (isCreatingNew) {
                        handleSaveStudioCandidate();
                      } else {
                        handleAdvanceStage(id);
                      }
                    }}
                    onSyncCandidate={handleSyncSingleCandidate}
                    onTriggerToast={triggerToast}
                  />
                </div>
              </div>
            </section>

            {/* SECTION 3: CREDENTIAL VAULT & COMPENSATION LEDGER */}
            <section
              id="credential-vault"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2"
            >
              {/* Left 7 Columns: Provisioned Employee ID & Login Credentials Directory */}
              <div className="lg:col-span-7 border border-slate-200 bg-white rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      03. Employee ID & @clickcamp.site Credentials Delivery Vault
                    </h3>
                    <p className="text-xs text-slate-500">
                      Provisioned for Zoho Webmail & `https://business.clickcamp.site/login`
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {stats.credentialsCount} of {stats.total} Provisioned
                  </span>
                </div>

                <div className="divide-y divide-slate-200">
                  {candidates.map((cand, idx) => {
                    const creds =
                      cand.credentials || generateCredentialsForCandidate(cand, idx + 5);
                    const isProvisioned = cand.stage === 'Login Credentials Generated';

                    return (
                      <div
                        key={cand.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono tabular-nums font-bold text-slate-900">
                              {creds.employeeId}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-slate-900">{cand.fullName}</span>
                            <span className="text-slate-300">·</span>
                            <span
                              className={`text-[11px] font-medium ${
                                isProvisioned ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {isProvisioned ? 'Provisioned (Stage 3)' : cand.stage}
                            </span>
                            {cand.syncedToWorkspace && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                                  Synced ({cand.lastSyncedAt || 'Ready'})
                                </span>
                              </>
                            )}
                          </div>

                          <div className="text-xs text-slate-600 font-mono tabular-nums">
                            Login: <span className="text-slate-900">{creds.corporateEmail}</span>
                            <span className="mx-2 text-slate-300">·</span>
                            Temp Pass:{' '}
                            <span className="text-emerald-800">{creds.temporaryPassword}</span>
                            <span className="mx-2 text-slate-300">·</span>
                            2FA: <span>{creds.twoFactorSetupCode}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSyncSingleCandidate(cand)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            title="Sync candidate credentials to business.clickcamp.site"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Sync to business.clickcamp.site</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCredentialModalCandidateId(cand.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Configure ID
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!cand.credentials) {
                                handleSetDirectStage(cand.id, 'Login Credentials Generated');
                              }
                              await downloadCredentialsPdf(cand);
                              triggerToast(
                                `Downloaded Employee ID & Login Credentials PDF for ${cand.fullName}`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Final Login PDF</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 Columns: Statutory PF & Commission Audit Summary */}
              <div
                id="compensation-schedule"
                className="lg:col-span-5 border border-slate-200 bg-white rounded-xl overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="text-sm font-semibold text-slate-900">
                    04. Statutory PF & Commission Compliance Ledger
                  </h3>
                  <p className="text-xs text-slate-500">
                    Monthly Provident Fund (PF) deduction & net take-home verification across candidates
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-600">
                        <th className="py-2.5 px-4">Candidate</th>
                        <th className="py-2.5 px-4 text-right">Annual CTC</th>
                        <th className="py-2.5 px-4 text-right">PF (Emp+Empr)</th>
                        <th className="py-2.5 px-4 text-right">Net Monthly</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {candidates.map((c) => {
                        const comp = calculateCompensationBreakdown(
                          c.annualPackage,
                          c.monthlyPfAmount,
                          c.employerPfAmount,
                          c.professionalTaxMonthly,
                          c.includeGratuity
                        );
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4 font-sans">
                              <div className="font-medium text-slate-900">{c.fullName}</div>
                              <div className="text-[11px] text-slate-500">
                                {c.commissionEligible ? c.commissionPercentage : 'Fixed CTC Only'}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-900">
                              {formatINR(comp.annualCtc)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-700">
                              {formatINR(comp.employeePfMonthly + comp.employerPfMonthly)}/mo
                            </td>
                            <td className="py-2.5 px-4 text-right font-semibold text-emerald-800">
                              {formatINR(comp.netMonthlyTakeHome)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        )}

        {/* MODULE 2: HR EMPLOYEE DIRECTORY & DOSSIERS (business.clickcamp.site synced view) */}
        {activeHrModule === 'directory' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-slate-200 bg-white p-5 rounded-xl">
              <div>
                <h2 className="text-base font-semibold text-slate-900 font-display">
                  HRWorkspace.tsx — Active Provisioned Employees & KYC Dossiers
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live view of candidates synced to the `employees` & `hr_onboarding_candidates` tables on `business.clickcamp.site`
                </p>
              </div>
              <button
                type="button"
                onClick={() => exportWorkspaceSyncJson(candidates)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Download ClickCamp_Business_Workspace_Sync.json</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {candidates.map((cand, idx) => {
                const creds =
                  cand.credentials || generateCredentialsForCandidate(cand, idx + 5);
                return (
                  <div
                    key={cand.id}
                    className="border border-slate-200 bg-white rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{cand.fullName}</div>
                        <div className="text-xs text-slate-600">
                          {cand.designation} · {cand.department}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                          ID: {creds.employeeId} · Manager: {cand.reportingManager}
                        </div>
                      </div>
                      <div className="text-right text-xs font-mono tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {formatINR(cand.annualPackage)}/yr
                        </div>
                        <div className="text-[11px] text-emerald-700">
                          {cand.stage === 'Login Credentials Generated'
                            ? 'Active in LoginPortal.tsx'
                            : cand.stage}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                      <span className="text-slate-500 font-sans">Zoho Webmail:</span>
                      <span className="text-right text-slate-900 font-medium truncate">
                        {creds.corporateEmail}
                      </span>
                      <span className="text-slate-500 font-sans">SSO Portal:</span>
                      <span className="text-right text-slate-700 truncate">
                        business.clickcamp.site/login
                      </span>
                      <span className="text-slate-500 font-sans">Statutory KYC:</span>
                      <span className="text-right text-slate-800">
                        PAN: {cand.panVerified ? 'Yes' : 'No'} · Aadhaar:{' '}
                        {cand.aadhaarVerified ? 'Yes' : 'No'} · UAN:{' '}
                        {cand.uanVerified ? 'Yes' : 'No'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectCandidateForStudio(cand);
                          setActiveHrModule('offer_studio');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        Open in Studio
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSyncSingleCandidate(cand)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                        >
                          Sync Record
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadCredentialsPdf(cand)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Dossier PDF</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* AuditLogWorkspace.tsx Feed */}
            <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    AuditLogWorkspace.tsx — Provisioning & Sync Event Stream
                  </h3>
                  <p className="text-xs text-slate-500">
                    Records every Stage 03 credential generation and Supabase sync action
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {auditLogs.length} Events Logged
                </span>
              </div>
              <div className="divide-y divide-slate-200 text-xs">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {log.action}
                      </span>
                      <span className="mx-2 text-slate-300">·</span>
                      <span className="font-medium text-slate-800">{log.target}</span>
                      <span className="mx-2 text-slate-300">·</span>
                      <span className="text-slate-500">by {log.actor}</span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-500">
                      {log.corporateEmail} · {formatINR(log.annualCtc)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* MODULE 3: SUPABASE BRIDGE, SQL SCHEMA & DNS ROUTING */}
        {activeHrModule === 'bridge_setup' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border border-slate-200 bg-white rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      01. Domain & Subdomain Routing (Click-Camp-Business-main)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Multi-domain configuration for clickcamp.site and business.clickcamp.site
                    </p>
                  </div>
                  <Globe className="w-4 h-4 text-slate-500" />
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <div className="font-mono font-semibold text-slate-900">
                        https://clickcamp.site/verify
                      </div>
                      <div className="text-slate-500">
                        Public Candidate Offer & Certificate Verification Portal
                      </div>
                    </div>
                    <span className="font-mono text-emerald-700 font-medium">A Record: 76.76.21.21</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <div className="font-mono font-semibold text-slate-900">
                        https://business.clickcamp.site/login
                      </div>
                      <div className="text-slate-500">
                        Enterprise Admin, HRWorkspace.tsx & Employee SSO Login Portal
                      </div>
                    </div>
                    <span className="font-mono text-emerald-700 font-medium">
                      CNAME: cname.vercel-dns.com
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <div className="font-mono font-semibold text-slate-900">
                        https://hr.clickcamp.site
                      </div>
                      <div className="text-slate-500">
                        Direct Subdomain Route for CandidateOfferPortal.tsx
                      </div>
                    </div>
                    <span className="font-mono text-emerald-700 font-medium">
                      CNAME: cname.vercel-dns.com
                    </span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 bg-white rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      02. Export Sync Bundle for Click-Camp-Business-main
                    </h3>
                    <p className="text-xs text-slate-500">
                      Download the complete JSON sync payload or configure live Supabase REST credentials
                    </p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  All candidates created in this portal use <span className="font-mono font-semibold">@clickcamp.site</span> for Zoho Webmail compatibility and provision Stage 03 credentials directly for <span className="font-mono font-semibold">https://business.clickcamp.site/login</span>.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => exportWorkspaceSyncJson(candidates)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Download ClickCamp_Business_Workspace_Sync.json</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSupabaseModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>Configure Supabase URL & Key</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* SUPABASE CONNECTION MODAL */}
      {supabaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  business.clickcamp.site — Supabase Realtime Bridge
                </h3>
                <p className="text-xs text-slate-500">
                  Connect directly to your Click-Camp-Business-main Supabase project
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSupabaseModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Supabase Project URL (`VITE_SUPABASE_URL`)
                </label>
                <input
                  type="text"
                  value={supabaseConfig.supabaseUrl}
                  onChange={(e) =>
                    setSupabaseConfig((prev) => ({ ...prev, supabaseUrl: e.target.value }))
                  }
                  placeholder="https://your-project-ref.supabase.co"
                  className="w-full px-3 py-2 font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Supabase Public Anon Key (`VITE_SUPABASE_ANON_KEY`)
                </label>
                <input
                  type="password"
                  value={supabaseConfig.supabaseAnonKey}
                  onChange={(e) =>
                    setSupabaseConfig((prev) => ({ ...prev, supabaseAnonKey: e.target.value }))
                  }
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full px-3 py-2 font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 space-y-1">
                <div className="font-semibold text-slate-900">Target Tables Synced:</div>
                <div className="font-mono text-[11px]">
                  1. public.hr_onboarding_candidates (All Stages 1, 2, 3)
                </div>
                <div className="font-mono text-[11px]">
                  2. public.employees (Stage 3 LoginPortal.tsx active accounts)
                </div>
                <div className="font-mono text-[11px]">
                  3. public.audit_logs (AuditLogWorkspace.tsx compliance trail)
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => {
                  exportWorkspaceSyncJson(candidates);
                  triggerToast('Downloaded ClickCamp_Business_Workspace_Sync.json');
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Export Sync JSON
              </button>

              <button
                type="button"
                onClick={() => {
                  setSupabaseModalOpen(false);
                  triggerToast(
                    supabaseConfig.supabaseUrl
                      ? 'Supabase Realtime Bridge active for business.clickcamp.site'
                      : 'Workspace Bridge saved in local sync mode'
                  );
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Save Connection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREDENTIAL CONFIGURATION & HANDOVER MODAL */}
      {modalCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            {(() => {
              const currentCreds =
                modalCandidate.credentials ||
                generateCredentialsForCandidate(modalCandidate, 8);

              const updateCredField = (
                field: keyof EmployeeCredentials,
                value: string | string[]
              ) => {
                handleUpdateCredentials(modalCandidate.id, {
                  ...currentCreds,
                  [field]: value,
                });
              };

              return (
                <>
                  <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Employee ID & @clickcamp.site Login Provisioning
                      </h3>
                      <p className="text-xs text-slate-500">
                        {modalCandidate.fullName} · {modalCandidate.designation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCredentialModalCandidateId(null)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Assigned ClickCamp Employee ID
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={currentCreds.employeeId}
                            onChange={(e) => updateCredField('employeeId', e.target.value)}
                            className="w-full px-3 py-2 font-mono tabular-nums font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopyText('empId', currentCreds.employeeId)}
                            className="p-2 text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                            title="Copy Employee ID"
                          >
                            {copiedField === 'empId' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Corporate Email (Zoho Webmail)
                        </label>
                        <input
                          type="email"
                          value={currentCreds.corporateEmail}
                          onChange={(e) => updateCredField('corporateEmail', e.target.value)}
                          className="w-full px-3 py-2 font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Temporary First-Login Password
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={currentCreds.temporaryPassword}
                            onChange={(e) => updateCredField('temporaryPassword', e.target.value)}
                            className="w-full px-3 py-2 font-mono tabular-nums text-emerald-800 font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const rand = Math.floor(1000 + Math.random() * 9000);
                              updateCredField('temporaryPassword', `Cc#Pass${rand}!9x`);
                            }}
                            className="p-2 text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                            title="Regenerate Password"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          2FA Authenticator Enrollment Key
                        </label>
                        <input
                          type="text"
                          value={currentCreds.twoFactorSetupCode}
                          onChange={(e) => updateCredField('twoFactorSetupCode', e.target.value)}
                          className="w-full px-3 py-2 font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Slack / Workspace Handle
                        </label>
                        <input
                          type="text"
                          value={currentCreds.workspaceHandle}
                          onChange={(e) => updateCredField('workspaceHandle', e.target.value)}
                          className="w-full px-3 py-2 font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          SSO Login Portal URL
                        </label>
                        <input
                          type="text"
                          value={currentCreds.portalUrl}
                          onChange={(e) => updateCredField('portalUrl', e.target.value)}
                          className="w-full px-3 py-2 font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setCredentialModalCandidateId(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Close
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        handleUpdateCredentials(modalCandidate.id, currentCreds);
                        await downloadCredentialsPdf({
                          ...modalCandidate,
                          stage: 'Login Credentials Generated',
                          credentials: currentCreds,
                        });
                        triggerToast(
                          `Provisioned & downloaded Final Credentials PDF (${currentCreds.employeeId})`
                        );
                        setCredentialModalCandidateId(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save & Download Final Credentials PDF</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-4 mt-12">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            ClickCamp Digital Technologies Pvt. Ltd. · Verify at{' '}
            <span className="font-mono text-slate-700">https://clickcamp.site/verify</span>
          </span>
          <span className="font-mono tabular-nums">
            SSO Workspace: https://business.clickcamp.site/login
          </span>
        </div>
      </footer>
    </div>
  );
}
