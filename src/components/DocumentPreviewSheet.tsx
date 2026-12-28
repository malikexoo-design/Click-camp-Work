import React from 'react';
import { Download, ArrowRight, KeyRound, ShieldCheck, RefreshCw } from 'lucide-react';
import { CandidateRecord, DocumentType } from '../types';
import {
  calculateCompensationBreakdown,
  formatINR,
  generateCredentialsForCandidate,
} from '../data/initialCandidates';
import {
  downloadOfferLetterPdf,
  downloadAppointmentLetterPdf,
  downloadCredentialsPdf,
} from '../utils/pdfGenerator';
import { BRAND_ASSETS, WORKSPACE_DOMAINS } from '../lib/hrOnboardingBridge';

interface DocumentPreviewSheetProps {
  candidate: CandidateRecord;
  activeDoc: DocumentType;
  onSelectDoc: (doc: DocumentType) => void;
  onAdvanceStage: (candidateId: string) => void;
  onSyncCandidate: (candidate: CandidateRecord) => void;
  onTriggerToast: (message: string) => void;
}

export const DocumentPreviewSheet: React.FC<DocumentPreviewSheetProps> = ({
  candidate,
  activeDoc,
  onSelectDoc,
  onAdvanceStage,
  onSyncCandidate,
  onTriggerToast,
}) => {
  const comp = calculateCompensationBreakdown(
    candidate.annualPackage,
    candidate.monthlyPfAmount,
    candidate.employerPfAmount,
    candidate.professionalTaxMonthly,
    candidate.includeGratuity
  );

  const previewCreds = candidate.credentials || generateCredentialsForCandidate(candidate, 9);

  const handleDownloadCurrent = async () => {
    if (activeDoc === 'offer') {
      await downloadOfferLetterPdf(candidate);
      onTriggerToast(`Downloaded Offer Letter PDF for ${candidate.fullName}`);
    } else if (activeDoc === 'appointment') {
      await downloadAppointmentLetterPdf(candidate);
      onTriggerToast(`Downloaded Appointment Letter PDF for ${candidate.fullName}`);
    } else {
      await downloadCredentialsPdf(candidate);
      onTriggerToast(`Downloaded Final Credentials PDF (${previewCreds.employeeId})`);
    }
  };

  return (
    <div className="flex flex-col border border-slate-200 bg-white rounded-xl overflow-hidden">
      {/* Document Studio Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        {/* Interactive Segmented Document Selector */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg">
          <button
            type="button"
            onClick={() => onSelectDoc('offer')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'offer'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            01. Offer Letter
          </button>
          <button
            type="button"
            onClick={() => onSelectDoc('appointment')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'appointment'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            02. Appointment Letter
          </button>
          <button
            type="button"
            onClick={() => onSelectDoc('credentials')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'credentials'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            03. Final ID & Credentials
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSyncCandidate(candidate)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync to business.clickcamp.site</span>
          </button>

          {candidate.stage !== 'Login Credentials Generated' && (
            <button
              type="button"
              onClick={() => onAdvanceStage(candidate.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {candidate.stage === 'Offer Letter Delivered'
                  ? 'Issue Appointment Letter'
                  : 'Generate Login Credentials'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadCurrent}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {activeDoc === 'offer'
                ? 'Download Offer PDF'
                : activeDoc === 'appointment'
                ? 'Download Appointment PDF'
                : 'Download Credentials PDF'}
            </span>
          </button>
        </div>
      </div>

      {/* Document Sheet Surface */}
      <div className="p-6 md:p-8 bg-white space-y-6">
        {/* Letterhead Block with Uploaded Click.camp Brand Asset */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3.5">
            <div className="w-24 h-12 rounded-lg overflow-hidden border border-slate-200 bg-[#F2F2F2] flex items-center justify-center shrink-0">
              <img
                src={BRAND_ASSETS.CLICKCAMP_LOGO}
                alt="Click.camp Official Brand Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-slate-900 font-display">
                Click.camp
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                ClickCamp Digital Technologies Pvt. Ltd. · clickcamp.site · business.clickcamp.site
              </p>
            </div>
          </div>
          <div className="sm:text-right text-xs text-slate-500 font-mono tabular-nums space-y-0.5">
            <div className="font-semibold text-slate-900">
              {activeDoc === 'offer'
                ? 'OFFICIAL OFFER OF EMPLOYMENT'
                : activeDoc === 'appointment'
                ? 'FORMAL LETTER OF APPOINTMENT'
                : 'EMPLOYEE ID & LOGIN DOSSIER'}
            </div>
            <div>
              Ref:{' '}
              {activeDoc === 'offer'
                ? candidate.referenceCode
                : activeDoc === 'appointment'
                ? candidate.referenceCode.replace('OFF-', 'APT-')
                : previewCreds.employeeId}
            </div>
            <div>
              Date:{' '}
              {activeDoc === 'offer'
                ? candidate.offerDeliveredAt
                : activeDoc === 'appointment'
                ? candidate.appointmentIssuedAt || candidate.offerDeliveredAt
                : previewCreds.generatedAt}
            </div>
          </div>
        </div>

        {/* OFFER LETTER VIEW */}
        {activeDoc === 'offer' && (
          <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 pb-3 border-b border-slate-100">
              <div>
                <span className="font-semibold text-slate-900">Candidate:</span> {candidate.fullName}
                <span className="mx-2 text-slate-300">·</span>
                <span>{candidate.personalEmail}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-mono tabular-nums">{candidate.phone}</span>
              </div>
              <div className="text-slate-500">
                Joining: <span className="font-mono tabular-nums text-slate-800">{candidate.joiningDate}</span>
              </div>
            </div>

            <div>
              <p className="font-semibold text-slate-900 mb-2">
                Subject: Offer of Employment for {candidate.designation} ({candidate.department})
              </p>
              <p className="text-slate-600 text-sm">
                Dear <span className="font-medium text-slate-900">{candidate.fullName.split(' ')[0]}</span>,
                ClickCamp Digital Technologies Pvt. Ltd. is pleased to extend this formal offer of employment for the position of{' '}
                <span className="font-medium text-slate-900">{candidate.designation}</span> reporting to{' '}
                <span className="font-medium text-slate-900">{candidate.reportingManager}</span> at{' '}
                <span>{candidate.workLocation}</span>. Your compensation package, statutory Provident Fund (PF) allocation, and commission structure are detailed below.
              </p>
            </div>

            {/* Annexure A: Compensation & PF Breakdown Table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-slate-900">
                  01. Compensation Package & Statutory Provident Fund (PF) Schedule
                </h4>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  Annual CTC: {formatINR(comp.annualCtc)}
                </span>
              </div>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="py-2.5 px-3.5 font-medium">Salary Head / Component</th>
                      <th className="py-2.5 px-3.5 font-medium text-right">Monthly (INR)</th>
                      <th className="py-2.5 px-3.5 font-medium text-right">Annualized (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-2 px-3.5 text-slate-700">Basic Salary (50% of CTC)</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.basicMonthly)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.basicAnnual)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 text-slate-700">House Rent Allowance (HRA)</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.hraMonthly)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.hraAnnual)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 text-slate-700">Special & Flexible Benefits Allowance</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.specialAllowanceMonthly)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.specialAllowanceAnnual)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/80 font-medium">
                      <td className="py-2 px-3.5 text-slate-900">Gross Fixed Compensation</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.monthlyGross)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.annualCtc - comp.employerPfAnnual - comp.gratuityAnnual)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 text-slate-700">
                        Employer PF Contribution (Statutory Part of CTC)
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.employerPfMonthly)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.employerPfAnnual)}
                      </td>
                    </tr>
                    {candidate.includeGratuity && (
                      <tr>
                        <td className="py-2 px-3.5 text-slate-700">
                          Statutory Gratuity Provision (4.81% of Basic)
                        </td>
                        <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                          {formatINR(comp.gratuityMonthly)}
                        </td>
                        <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                          {formatINR(comp.gratuityAnnual)}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-slate-100/90 font-semibold">
                      <td className="py-2.5 px-3.5 text-slate-900">Total Fixed Annual Package (CTC)</td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(Math.round(comp.annualCtc / 12))}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(comp.annualCtc)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 text-slate-600">
                        Less: Employee PF Deduction (Monthly Statutory PF)
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-rose-700">
                        - {formatINR(comp.employeePfMonthly)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-rose-700">
                        - {formatINR(comp.employeePfAnnual)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 text-slate-600">Less: Professional Tax (PT)</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-rose-700">
                        - {formatINR(comp.professionalTaxMonthly)}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-rose-700">
                        - {formatINR(comp.professionalTaxAnnual)}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/50 font-semibold">
                      <td className="py-2.5 px-3.5 text-slate-900">
                        Estimated Net Take-Home Pay (Pre-TDS)
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-emerald-800">
                        {formatINR(comp.netMonthlyTakeHome)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-emerald-800">
                        {formatINR(comp.netAnnualTakeHome)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Annexure B: Commission Criteria */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-slate-900">
                  02. Commission Criteria & Variable Incentive Structure
                </h4>
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  <span>{candidate.commissionPercentage}</span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span>Payout: {candidate.commissionPayoutFrequency}</span>
                </div>
              </div>
              <div className="text-xs text-slate-600">
                <span className="font-medium text-slate-800">Quota / Performance Benchmark:</span>{' '}
                <span className="font-mono tabular-nums">{candidate.monthlyQuotaTarget}</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-200/80">
                {candidate.commissionCriteria}
              </p>
            </div>

            {/* Terms & Signatories with Uploaded Ink Signature */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-xs text-slate-600 items-end">
              <div>
                <div className="h-14 mb-1 flex items-center">
                  <img
                    src={BRAND_ASSETS.AUTHORIZED_SIGNATURE}
                    alt="Authorized Signatory Signature"
                    referrerPolicy="no-referrer"
                    className="h-12 w-auto object-contain"
                  />
                </div>
                <div className="border-t border-slate-300 pt-1.5 w-56">
                  <div className="font-semibold text-slate-900">{candidate.signatoryName}</div>
                  <div>{candidate.signatoryTitle}</div>
                  <div className="text-slate-400 mt-0.5">
                    Probation: {candidate.probationMonths} Months · Notice: {candidate.noticePeriodDays} Days
                  </div>
                </div>
              </div>
              <div className="sm:text-right flex flex-col sm:items-end">
                <div className="h-14 mb-1 flex items-end text-[11px] text-slate-400 font-mono">
                  [Candidate Digital / Physical Signature]
                </div>
                <div className="border-t border-slate-300 pt-1.5 w-56">
                  <div className="font-semibold text-slate-900">{candidate.fullName}</div>
                  <div>Candidate Acceptance Signature</div>
                  <div className="text-slate-400 mt-0.5 font-mono tabular-nums">
                    Offer Valid Through: {candidate.offerValidUntil}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* APPOINTMENT LETTER VIEW */}
        {activeDoc === 'appointment' && (
          <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pb-3 border-b border-slate-100">
              <div>
                <span className="font-semibold text-slate-900">Appointee:</span> {candidate.fullName}
                <span className="mx-2 text-slate-300">·</span>
                <span>{candidate.designation}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span>{candidate.department}</span>
              </div>
              <div className="font-mono tabular-nums text-slate-700">
                Effective Date: {candidate.joiningDate}
              </div>
            </div>

            <div className="space-y-3.5 text-xs text-slate-700">
              <div className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/50">
                <div className="font-semibold text-slate-900 mb-1">
                  Article 1. Formal Appointment & Reporting Authority
                </div>
                <p>
                  You are formally appointed as <span className="font-medium text-slate-900">{candidate.designation}</span> in the{' '}
                  <span className="font-medium text-slate-900">{candidate.department}</span> division at Click.camp, effective{' '}
                  <span className="font-mono tabular-nums">{candidate.joiningDate}</span>. You will report to{' '}
                  <span className="font-medium text-slate-900">{candidate.reportingManager}</span> at{' '}
                  <span>{candidate.workLocation}</span>.
                </p>
              </div>

              <div className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/50">
                <div className="font-semibold text-slate-900 mb-1">
                  Article 2. Probationary Period & Notice Mandate
                </div>
                <p>
                  Your appointment is governed by an initial probationary period of{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-900">{candidate.probationMonths} months</span>. Post-confirmation, termination of employment by either party requires{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-900">{candidate.noticePeriodDays} days</span> written notice or salary in lieu thereof.
                </p>
              </div>

              <div className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/50">
                <div className="font-semibold text-slate-900 mb-1">
                  Article 3. Fixed Package (CTC), Statutory PF & KYC Compliance
                </div>
                <p>
                  Your fixed annual package is <span className="font-mono tabular-nums font-semibold text-slate-900">{formatINR(comp.annualCtc)}</span> per annum (<span className="font-mono tabular-nums">{formatINR(comp.monthlyGross)}</span> Monthly Gross). Statutory Employee PF contribution of{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-900">{formatINR(comp.employeePfMonthly)}/month</span> and Employer PF contribution of{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-900">{formatINR(comp.employerPfMonthly)}/month</span> shall be remitted to your Universal Account Number (UAN). Estimated net monthly take-home pay is{' '}
                  <span className="font-mono tabular-nums font-semibold text-emerald-800">{formatINR(comp.netMonthlyTakeHome)}</span>.
                </p>
              </div>

              <div className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/50">
                <div className="font-semibold text-slate-900 mb-1">
                  Article 4. Commission Criteria & Variable Governance
                </div>
                <p>
                  <span className="font-medium text-slate-900">{candidate.commissionPercentage}</span> ({candidate.commissionPayoutFrequency} payout cadence; Quota Benchmark: <span className="font-mono tabular-nums">{candidate.monthlyQuotaTarget}</span>). {candidate.commissionCriteria}
                </p>
              </div>

              <div className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/50">
                <div className="font-semibold text-slate-900 mb-1">
                  Article 5. Intellectual Property, Non-Solicitation & Special Clauses
                </div>
                <p>
                  All campaign data, client strategies, and proprietary software built during your employment remain the exclusive property of ClickCamp Digital Technologies Pvt. Ltd. {candidate.specialClauses}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-xs text-slate-600 items-end">
              <div>
                <div className="h-14 mb-1 flex items-center">
                  <img
                    src={BRAND_ASSETS.AUTHORIZED_SIGNATURE}
                    alt="Authorized Signatory Signature"
                    referrerPolicy="no-referrer"
                    className="h-12 w-auto object-contain"
                  />
                </div>
                <div className="border-t border-slate-300 pt-1.5 w-56">
                  <div className="font-semibold text-slate-900">{candidate.signatoryName}</div>
                  <div>{candidate.signatoryTitle}</div>
                </div>
              </div>
              <div className="sm:text-right flex flex-col sm:items-end">
                <div className="h-14 mb-1 flex items-end text-[11px] text-slate-400 font-mono">
                  [Appointee Signature & Date]
                </div>
                <div className="border-t border-slate-300 pt-1.5 w-56">
                  <div className="font-semibold text-slate-900">{candidate.fullName}</div>
                  <div>
                    Status:{' '}
                    {candidate.stage === 'Offer Letter Delivered'
                      ? 'Pending Issuance (Stage 1)'
                      : `Issued on ${candidate.appointmentIssuedAt || candidate.offerDeliveredAt}`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CREDENTIALS DOSSIER VIEW */}
        {activeDoc === 'credentials' && (
          <div className="space-y-5 text-sm text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-slate-900 text-white rounded-lg">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-slate-300 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">
                    Click.camp Employee Identity & SSO Provisioning Dossier
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Provisioned for {WORKSPACE_DOMAINS.SSO_LOGIN_URL} & Zoho Webmail (@{WORKSPACE_DOMAINS.WEBMAIL_DOMAIN})
                  </div>
                </div>
              </div>
              <div className="font-mono tabular-nums text-xs font-semibold bg-slate-800 px-3 py-1 rounded border border-slate-700">
                ID: {previewCreds.employeeId}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-lg p-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2">
                  01. Employee Directory Record
                </div>
                <div className="grid grid-cols-2 gap-y-2 text-xs">
                  <span className="text-slate-500">Employee ID</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 text-right">
                    {previewCreds.employeeId}
                  </span>
                  <span className="text-slate-500">Full Name</span>
                  <span className="font-medium text-slate-900 text-right">{candidate.fullName}</span>
                  <span className="text-slate-500">Designation</span>
                  <span className="text-slate-800 text-right">{candidate.designation}</span>
                  <span className="text-slate-500">Department</span>
                  <span className="text-slate-800 text-right">{candidate.department}</span>
                  <span className="text-slate-500">Joining Date</span>
                  <span className="font-mono tabular-nums text-slate-800 text-right">
                    {candidate.joiningDate}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-2.5 bg-slate-50/60">
                <div className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-2">
                  02. SSO & Zoho Webmail Login Details
                </div>
                <div className="grid grid-cols-2 gap-y-2 text-xs">
                  <span className="text-slate-500">Corporate Email</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 text-right break-all">
                    {previewCreds.corporateEmail}
                  </span>
                  <span className="text-slate-500">Temporary Password</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-800 text-right">
                    {previewCreds.temporaryPassword}
                  </span>
                  <span className="text-slate-500">Slack / Workspace</span>
                  <span className="font-mono tabular-nums text-slate-900 text-right">
                    {previewCreds.workspaceHandle}
                  </span>
                  <span className="text-slate-500">2FA Enrollment Token</span>
                  <span className="font-mono tabular-nums text-slate-900 text-right">
                    {previewCreds.twoFactorSetupCode}
                  </span>
                  <span className="text-slate-500">SSO Login Portal</span>
                  <span className="font-mono tabular-nums text-slate-800 text-right truncate">
                    business.clickcamp.site/login
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                03. Provisioned Role-Based Access Groups & Statutory KYC
              </div>
              <div className="text-xs text-slate-600">
                {previewCreds.accessGroups.map((group, idx) => (
                  <React.Fragment key={group}>
                    <span className="font-medium text-slate-800">{group}</span>
                    {idx < previewCreds.accessGroups.length - 1 && (
                      <span className="mx-2 text-slate-300">·</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <div className="text-xs text-slate-500 pt-1.5 border-t border-slate-100 font-mono tabular-nums">
                PAN: {candidate.panVerified ? 'Verified' : 'Pending'} · Aadhaar:{' '}
                {candidate.aadhaarVerified ? 'Verified' : 'Pending'} · EPFO UAN:{' '}
                {candidate.uanVerified ? 'Verified' : 'Pending'}
              </div>
            </div>

            {/* Authorized Signatory Block on Credentials Dossier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-slate-200 text-xs text-slate-600 items-end">
              <div>
                <div className="h-12 mb-1 flex items-center">
                  <img
                    src={BRAND_ASSETS.AUTHORIZED_SIGNATURE}
                    alt="Authorized Signatory Signature"
                    referrerPolicy="no-referrer"
                    className="h-11 w-auto object-contain"
                  />
                </div>
                <div className="border-t border-slate-300 pt-1 w-56">
                  <div className="font-semibold text-slate-900">{candidate.signatoryName}</div>
                  <div>{candidate.signatoryTitle}</div>
                </div>
              </div>
              <div className="sm:text-right text-xs text-slate-500 space-y-1">
                <div className="flex sm:justify-end items-center gap-1.5 text-emerald-700 font-medium">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {candidate.stage === 'Login Credentials Generated'
                      ? `Synced with business.clickcamp.site (${previewCreds.generatedAt})`
                      : 'Advance to Stage 3 to sync credentials to business.clickcamp.site'}
                  </span>
                </div>
                <div className="font-mono tabular-nums text-[11px] text-slate-400">
                  Verify dossier at {WORKSPACE_DOMAINS.VERIFY_PORTAL}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
