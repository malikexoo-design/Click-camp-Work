import React from 'react';
import { FileDown, Save, RotateCcw } from 'lucide-react';
import { CandidateRecord } from '../types';
import {
  COMMISSION_PRESETS,
  calculateCompensationBreakdown,
  formatINR,
} from '../data/initialCandidates';

interface CandidateFormPanelProps {
  draft: CandidateRecord;
  isNewCandidate: boolean;
  onChange: (updated: CandidateRecord) => void;
  onSaveCandidate: () => void;
  onDownloadOfferNow: () => void;
  onResetToNew: () => void;
}

export const CandidateFormPanel: React.FC<CandidateFormPanelProps> = ({
  draft,
  isNewCandidate,
  onChange,
  onSaveCandidate,
  onDownloadOfferNow,
  onResetToNew,
}) => {
  const comp = calculateCompensationBreakdown(
    draft.annualPackage,
    draft.monthlyPfAmount,
    draft.employerPfAmount,
    draft.professionalTaxMonthly,
    draft.includeGratuity
  );

  const handleField = <K extends keyof CandidateRecord>(key: K, value: CandidateRecord[K]) => {
    onChange({
      ...draft,
      [key]: value,
    });
  };

  const applyPfPreset = (monthlyPf: number) => {
    onChange({
      ...draft,
      monthlyPfAmount: monthlyPf,
      employerPfAmount: monthlyPf,
    });
  };

  const applyCommissionPreset = (presetIndex: number) => {
    const preset = COMMISSION_PRESETS[presetIndex];
    if (!preset) return;
    onChange({
      ...draft,
      commissionEligible: preset.commissionEligible,
      commissionPercentage: preset.commissionPercentage,
      monthlyQuotaTarget: preset.monthlyQuotaTarget,
      commissionPayoutFrequency: preset.commissionPayoutFrequency,
      commissionCriteria: preset.commissionCriteria,
    });
  };

  return (
    <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {isNewCandidate
              ? 'New Candidate Offer & Compensation Builder'
              : `Editing Record: ${draft.fullName}`}
          </h3>
          <p className="text-xs text-slate-500">
            Ref: <span className="font-mono tabular-nums">{draft.referenceCode}</span> · Stage:{' '}
            <span className="font-medium text-slate-700">{draft.stage}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onResetToNew}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Blank Candidate</span>
        </button>
      </div>

      <div className="p-5 space-y-6">
        {/* Section 01: Candidate Identity & Role */}
        <div className="space-y-3.5">
          <div className="text-xs font-semibold text-slate-900 pb-1.5 border-b border-slate-100">
            01. Candidate Profile & Role Assignment
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Candidate Full Name
              </label>
              <input
                type="text"
                value={draft.fullName}
                onChange={(e) => handleField('fullName', e.target.value)}
                placeholder="e.g. Rohan Kulkarni"
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Personal Email Address
              </label>
              <input
                type="email"
                value={draft.personalEmail}
                onChange={(e) => handleField('personalEmail', e.target.value)}
                placeholder="candidate@email.com"
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => handleField('phone', e.target.value)}
                placeholder="+91 98200 00000"
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role / Designation
              </label>
              <input
                type="text"
                value={draft.designation}
                onChange={(e) => handleField('designation', e.target.value)}
                placeholder="e.g. Senior Growth Strategist"
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Department / Practice
              </label>
              <select
                value={draft.department}
                onChange={(e) =>
                  handleField('department', e.target.value as CandidateRecord['department'])
                }
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              >
                <option value="Enterprise Sales">Enterprise Sales</option>
                <option value="Growth & Performance">Growth & Performance</option>
                <option value="Client Success">Client Success</option>
                <option value="Product Engineering">Product Engineering</option>
                <option value="Creative Strategy">Creative Strategy</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reporting Manager
              </label>
              <input
                type="text"
                value={draft.reportingManager}
                onChange={(e) => handleField('reportingManager', e.target.value)}
                placeholder="e.g. Adnan Malik (Founder & Managing Director)"
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Scheduled Joining Date
              </label>
              <input
                type="date"
                value={draft.joiningDate}
                onChange={(e) => handleField('joiningDate', e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Location & Mode
              </label>
              <input
                type="text"
                value={draft.workLocation}
                onChange={(e) => handleField('workLocation', e.target.value)}
                placeholder="Bengaluru HQ / Telangana Hybrid"
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Section 02: Package, PF & Gratuity Configuration */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-900">
              02. Annual Package (CTC) & Statutory PF / Gratuity
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500">Quick PF Slab:</span>
              <button
                type="button"
                onClick={() => applyPfPreset(1800)}
                className="px-2 py-0.5 text-[11px] font-mono tabular-nums text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
              >
                ₹1,800/mo
              </button>
              <button
                type="button"
                onClick={() => applyPfPreset(3600)}
                className="px-2 py-0.5 text-[11px] font-mono tabular-nums text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
              >
                ₹3,600/mo
              </button>
              <button
                type="button"
                onClick={() => applyPfPreset(Math.round((draft.annualPackage * 0.5 * 0.12) / 12))}
                className="px-2 py-0.5 text-[11px] font-mono tabular-nums text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
              >
                12% of Basic
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Annual CTC Package (INR)
              </label>
              <input
                type="number"
                step={25000}
                min={100000}
                value={draft.annualPackage}
                onChange={(e) => handleField('annualPackage', Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Employee PF (Monthly INR)
              </label>
              <input
                type="number"
                step={100}
                min={0}
                value={draft.monthlyPfAmount}
                onChange={(e) => handleField('monthlyPfAmount', Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Employer PF (Monthly INR)
              </label>
              <input
                type="number"
                step={100}
                min={0}
                value={draft.employerPfAmount}
                onChange={(e) => handleField('employerPfAmount', Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Gratuity & Statutory KYC Verification Checkboxes */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
              <input
                type="checkbox"
                checked={draft.includeGratuity}
                onChange={(e) => handleField('includeGratuity', e.target.checked)}
                className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span>Include Gratuity in CTC (4.81% of Basic)</span>
            </label>

            <div className="flex items-center gap-3 text-slate-600">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.panVerified}
                  onChange={(e) => handleField('panVerified', e.target.checked)}
                  className="rounded border-slate-300 text-slate-900"
                />
                <span>PAN Verified</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.aadhaarVerified}
                  onChange={(e) => handleField('aadhaarVerified', e.target.checked)}
                  className="rounded border-slate-300 text-slate-900"
                />
                <span>Aadhaar Verified</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.uanVerified}
                  onChange={(e) => handleField('uanVerified', e.target.checked)}
                  className="rounded border-slate-300 text-slate-900"
                />
                <span>EPFO UAN Verified</span>
              </label>
            </div>
          </div>

          {/* Live Computed Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
            <div>
              <div className="text-slate-500 text-[11px]">Monthly Gross</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {formatINR(comp.monthlyGross)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 text-[11px]">Total Annual PF (Both)</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {formatINR(comp.employeePfAnnual + comp.employerPfAnnual)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 text-[11px]">Monthly PF Deduction</div>
              <div className="font-mono tabular-nums font-semibold text-rose-700 mt-0.5">
                - {formatINR(comp.employeePfMonthly)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 text-[11px]">Net Monthly Take-Home</div>
              <div className="font-mono tabular-nums font-semibold text-emerald-800 mt-0.5">
                {formatINR(comp.netMonthlyTakeHome)}
              </div>
            </div>
          </div>
        </div>

        {/* Section 03: Commission Criteria */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-900">
              03. Commission Criteria & Variable Performance Terms
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {COMMISSION_PRESETS.map((preset, idx) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyCommissionPreset(idx)}
                  className="px-2 py-0.5 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {preset.label.split(' (')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Commission Rate / Slab
              </label>
              <input
                type="text"
                value={draft.commissionPercentage}
                onChange={(e) => handleField('commissionPercentage', e.target.value)}
                placeholder="e.g. 8% Base / 12% Accelerator"
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quota / ROAS Target Benchmark
              </label>
              <input
                type="text"
                value={draft.monthlyQuotaTarget}
                onChange={(e) => handleField('monthlyQuotaTarget', e.target.value)}
                placeholder="e.g. INR 12,00,000 Net New ARR"
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payout Cadence
              </label>
              <select
                value={draft.commissionPayoutFrequency}
                onChange={(e) =>
                  handleField(
                    'commissionPayoutFrequency',
                    e.target.value as CandidateRecord['commissionPayoutFrequency']
                  )
                }
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              >
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Milestone-Based">Milestone-Based</option>
                <option value="Not Applicable">Not Applicable</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Detailed Commission Criteria Clause (Printed on Offer & Appointment Letters)
            </label>
            <textarea
              rows={3}
              value={draft.commissionCriteria}
              onChange={(e) => handleField('commissionCriteria', e.target.value)}
              placeholder="Specify commission eligibility, realization threshold, accelerator tiers, and disbursement schedule..."
              className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 leading-relaxed"
            />
          </div>
        </div>

        {/* Section 04: Probation, Notice & Signatory */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Probation Period (Months)
            </label>
            <input
              type="number"
              min={0}
              max={12}
              value={draft.probationMonths}
              onChange={(e) => handleField('probationMonths', Number(e.target.value) || 0)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notice Period (Days)
            </label>
            <input
              type="number"
              min={15}
              max={120}
              step={15}
              value={draft.noticePeriodDays}
              onChange={(e) => handleField('noticePeriodDays', Number(e.target.value) || 30)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Authorized Signatory
            </label>
            <input
              type="text"
              value={draft.signatoryName}
              onChange={(e) => handleField('signatoryName', e.target.value)}
              className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        {/* Submit & Direct PDF Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onSaveCandidate}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {isNewCandidate
                ? 'Save Candidate & Log Offer Delivered'
                : 'Update Candidate & Compensation Record'}
            </span>
          </button>

          <button
            type="button"
            onClick={onDownloadOfferNow}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200/75 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Generate & Download Offer PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
