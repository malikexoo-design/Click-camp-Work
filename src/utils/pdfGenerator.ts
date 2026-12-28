import { jsPDF } from 'jspdf';
import { CandidateRecord } from '../types';
import { calculateCompensationBreakdown, generateCredentialsForCandidate } from '../data/initialCandidates';
import { BRAND_ASSETS, WORKSPACE_DOMAINS } from '../lib/hrOnboardingBridge';

function formatPdfCurrency(amount: number): string {
  return 'INR ' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount);
}

// Helper to load local image asset into Data URL for jsPDF embedding
const imageCache: Record<string, string> = {};

async function loadAssetDataUrl(src: string, format: 'JPEG' | 'PNG' = 'PNG'): Promise<string | null> {
  if (imageCache[src]) return imageCache[src];
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 400;
        canvas.height = img.naturalHeight || 200;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (format === 'JPEG') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL(format === 'JPEG' ? 'image/jpeg' : 'image/png', 0.95);
          imageCache[src] = dataUrl;
          resolve(dataUrl);
          return;
        }
      } catch {
        // Fallback if canvas taint occurs
      }
      resolve(null);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawClickCampHeader(
  doc: jsPDF,
  docTitle: string,
  refCode: string,
  dateStr: string
) {
  // Clean corporate header bar
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(0, 30, 210, 30);

  const logoData = await loadAssetDataUrl(BRAND_ASSETS.CLICKCAMP_LOGO, 'JPEG');
  if (logoData) {
    // Cropped or Aspect-Fit Logo Box
    doc.addImage(logoData, 'JPEG', 15, 4, 24, 22);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.text('Click.camp', 42, 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('ClickCamp Digital Technologies Pvt. Ltd.  |  clickcamp.site  |  business.clickcamp.site', 42, 19.5);
  } else {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Click.camp', 16, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('ClickCamp Digital Technologies Pvt. Ltd.  |  clickcamp.site', 16, 20);
  }

  // Right document metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(docTitle.toUpperCase(), 194, 13.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Ref: ${refCode}  |  Date: ${dateStr}`, 194, 19.5, { align: 'right' });
}

async function drawSignatureBlock(
  doc: jsPDF,
  y: number,
  signatoryName: string,
  signatoryTitle: string,
  candidateName: string,
  rightSubLabel: string
) {
  const sigData = await loadAssetDataUrl(BRAND_ASSETS.AUTHORIZED_SIGNATURE, 'PNG');
  if (sigData) {
    doc.addImage(sigData, 'PNG', 16, y - 2, 42, 16);
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(16, y + 15, 84, y + 15);
  doc.line(120, y + 15, 194, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(signatoryName, 16, y + 20);
  doc.text(candidateName, 120, y + 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(signatoryTitle, 16, y + 24.5);
  doc.text(rightSubLabel, 120, y + 24.5);
}

function drawClickCampFooter(doc: jsPDF, pageLabel: string) {
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(16, 280, 194, 280);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Verify authenticity at ${WORKSPACE_DOMAINS.VERIFY_PORTAL} • Workspace: ${WORKSPACE_DOMAINS.BUSINESS_PORTAL} • hr@clickcamp.site`,
    16,
    285.5
  );
  doc.text(pageLabel, 194, 285.5, { align: 'right' });
}

export async function downloadOfferLetterPdf(candidate: CandidateRecord) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const comp = calculateCompensationBreakdown(
    candidate.annualPackage,
    candidate.monthlyPfAmount,
    candidate.employerPfAmount,
    candidate.professionalTaxMonthly,
    candidate.includeGratuity
  );

  await drawClickCampHeader(doc, 'Offer of Employment', candidate.referenceCode, candidate.offerDeliveredAt);

  let y = 39;

  // Recipient Block
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`To: ${candidate.fullName}`, 16, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Email: ${candidate.personalEmail}   |   Phone: ${candidate.phone}   |   Location: ${candidate.workLocation}`, 16, y);
  y += 8;

  // Subject line
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(16, y - 5, 178, 8.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `SUBJECT: OFFER OF EMPLOYMENT — ${candidate.designation.toUpperCase()} (${candidate.department.toUpperCase()})`,
    20,
    y + 0.8
  );
  y += 10;

  // Intro paragraph
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(30, 41, 59);
  const introText = `Dear ${candidate.fullName.split(' ')[0]},\n\nCongratulations! Following our evaluation, ClickCamp Digital Technologies Pvt. Ltd. ("Click.camp") is pleased to offer you the position of ${candidate.designation} in our ${candidate.department} practice, reporting to ${candidate.reportingManager}. Your scheduled joining date is ${candidate.joiningDate}, and this offer remains valid for acceptance until ${candidate.offerValidUntil}.`;
  const splitIntro = doc.splitTextToSize(introText, 178);
  doc.text(splitIntro, 16, y);
  y += splitIntro.length * 4.3 + 4;

  // Section 1: Compensation & PF Schedule Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  doc.text('01. Compensation Package & Statutory Provident Fund (PF) Breakdown', 16, y);
  y += 3.5;

  const rows: [string, string, string][] = [
    ['Basic Salary (50% of CTC)', formatPdfCurrency(comp.basicMonthly), formatPdfCurrency(comp.basicAnnual)],
    ['House Rent Allowance (HRA)', formatPdfCurrency(comp.hraMonthly), formatPdfCurrency(comp.hraAnnual)],
    ['Special & Flexible Benefits Allowance', formatPdfCurrency(comp.specialAllowanceMonthly), formatPdfCurrency(comp.specialAllowanceAnnual)],
    [
      'Gross Fixed Compensation (A)',
      formatPdfCurrency(comp.monthlyGross),
      formatPdfCurrency(comp.annualCtc - comp.employerPfAnnual - comp.gratuityAnnual),
    ],
    ['Employer PF Contribution (Statutory Part of CTC)', formatPdfCurrency(comp.employerPfMonthly), formatPdfCurrency(comp.employerPfAnnual)],
  ];

  if (candidate.includeGratuity) {
    rows.push([
      'Statutory Gratuity Provision (4.81% of Basic)',
      formatPdfCurrency(comp.gratuityMonthly),
      formatPdfCurrency(comp.gratuityAnnual),
    ]);
  }

  rows.push(
    ['Total Fixed Annual Package (CTC)', formatPdfCurrency(Math.round(comp.annualCtc / 12)), formatPdfCurrency(comp.annualCtc)],
    ['Less: Employee PF Contribution (Monthly Deduction)', `- ${formatPdfCurrency(comp.employeePfMonthly)}`, `- ${formatPdfCurrency(comp.employeePfAnnual)}`],
    ['Less: Professional Tax Deduction', `- ${formatPdfCurrency(comp.professionalTaxMonthly)}`, `- ${formatPdfCurrency(comp.professionalTaxAnnual)}`],
    ['Estimated Net Take-Home Pay (Pre-Income Tax/TDS)', formatPdfCurrency(comp.netMonthlyTakeHome), formatPdfCurrency(comp.netAnnualTakeHome)]
  );

  doc.setFillColor(15, 23, 42);
  doc.rect(16, y, 178, 6.8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.3);
  doc.setTextColor(255, 255, 255);
  doc.text('Compensation Component', 20, y + 4.6);
  doc.text('Monthly (INR)', 140, y + 4.6, { align: 'right' });
  doc.text('Annualized (INR)', 190, y + 4.6, { align: 'right' });
  y += 6.8;

  rows.forEach((row) => {
    const isHighlight = row[0].startsWith('Total Fixed') || row[0].startsWith('Estimated Net');
    if (isHighlight) {
      doc.setFillColor(241, 245, 249);
      doc.rect(16, y, 178, 6.4, 'F');
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setFont('helvetica', 'normal');
    }
    doc.setDrawColor(226, 232, 240);
    doc.rect(16, y, 178, 6.4, 'S');

    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(row[0], 20, y + 4.4);
    doc.text(row[1], 140, y + 4.4, { align: 'right' });
    doc.text(row[2], 190, y + 4.4, { align: 'right' });
    y += 6.4;
  });

  y += 6;

  // Section 2: Commission Criteria
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  doc.text('02. Commission Criteria & Variable Performance Structure', 16, y);
  y += 3.5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const commSummary = `Eligibility: ${candidate.commissionEligible ? 'Eligible' : 'Fixed CTC Only'}   |   Slab: ${candidate.commissionPercentage}   |   Payout: ${candidate.commissionPayoutFrequency}\nQuota Benchmark: ${candidate.monthlyQuotaTarget}\n\nGoverning Terms: ${candidate.commissionCriteria}`;
  const splitComm = doc.splitTextToSize(commSummary, 170);
  const boxHeight = splitComm.length * 4.1 + 5.5;
  doc.rect(16, y, 178, boxHeight, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(30, 41, 59);
  doc.text(splitComm, 20, y + 4.8);
  y += boxHeight + 6;

  // Section 3: Key Employment Terms
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  doc.text('03. Probation, Notice Period & Special Provisions', 16, y);
  y += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(51, 65, 85);
  const termsText = `• Employment Category: ${candidate.employmentType}  |  Probationary Period: ${candidate.probationMonths} Months from joining.\n• Notice Period: ${candidate.noticePeriodDays} days written notice post-confirmation (15 days during probation).\n• Statutory KYC Status: PAN (${candidate.panVerified ? 'Verified' : 'Pending'}) • Aadhaar (${candidate.aadhaarVerified ? 'Verified' : 'Pending'}) • EPFO UAN (${candidate.uanVerified ? 'Verified' : 'Pending'}).\n• Additional Notes: ${candidate.specialClauses || 'Standard ClickCamp employee handbook policies apply.'}`;
  const splitTerms = doc.splitTextToSize(termsText, 178);
  doc.text(splitTerms, 16, y);
  y += splitTerms.length * 4.2 + 6;

  await drawSignatureBlock(
    doc,
    y,
    candidate.signatoryName,
    candidate.signatoryTitle,
    candidate.fullName,
    'Candidate Signature & Date of Acceptance'
  );

  drawClickCampFooter(doc, 'Offer Letter • Page 1 of 1');

  const safeName = candidate.fullName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`ClickCamp_Offer_Letter_${safeName}.pdf`);
}

export async function downloadAppointmentLetterPdf(candidate: CandidateRecord) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const comp = calculateCompensationBreakdown(
    candidate.annualPackage,
    candidate.monthlyPfAmount,
    candidate.employerPfAmount,
    candidate.professionalTaxMonthly,
    candidate.includeGratuity
  );
  const issueDate = candidate.appointmentIssuedAt || new Date().toISOString().split('T')[0];
  const apptRef = candidate.referenceCode.replace('OFF-', 'APT-');

  await drawClickCampHeader(doc, 'Letter of Appointment', apptRef, issueDate);

  let y = 39;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Employee Appointee: ${candidate.fullName}`, 16, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Designation: ${candidate.designation}   |   Department: ${candidate.department}   |   Effective Joining Date: ${candidate.joiningDate}`,
    16,
    y
  );
  y += 8;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(16, y - 4, 178, 8.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('FORMAL APPOINTMENT & TERMS OF EMPLOYMENT CONTRACT', 20, y + 1.5);
  y += 10;

  const articles = [
    {
      title: 'Article 1 — Appointment, Role & Reporting Line',
      body: `You are hereby appointed as ${candidate.designation} in the ${candidate.department} division at ClickCamp Digital Technologies Pvt. Ltd., effective ${candidate.joiningDate}. You will report directly to ${candidate.reportingManager} and operate out of ${candidate.workLocation}.`,
    },
    {
      title: 'Article 2 — Probationary Evaluation & Confirmation',
      body: `You will serve an initial probationary period of ${candidate.probationMonths} months from your date of joining. Upon satisfactory completion of performance milestones and cultural alignment, your appointment will be confirmed in writing.`,
    },
    {
      title: 'Article 3 — Annual Package (CTC) & Statutory Provident Fund (PF)',
      body: `Your Total Annual Cost to Company (CTC) is ${formatPdfCurrency(comp.annualCtc)} (${formatPdfCurrency(comp.monthlyGross)} Monthly Gross). In compliance with statutory PF regulations, ${formatPdfCurrency(comp.employeePfMonthly)}/month (${formatPdfCurrency(comp.employeePfAnnual)}/year) shall be deducted toward Employee Provident Fund, matched by an Employer PF contribution of ${formatPdfCurrency(comp.employerPfMonthly)}/month (${formatPdfCurrency(comp.employerPfAnnual)}/year). Your estimated monthly net take-home prior to income tax is ${formatPdfCurrency(comp.netMonthlyTakeHome)}.`,
    },
    {
      title: 'Article 4 — Commission Criteria & Variable Compensation',
      body: `${candidate.commissionEligible ? `You are enrolled in the ClickCamp Variable Commission Plan (${candidate.commissionPercentage}, disbursed ${candidate.commissionPayoutFrequency}) tied to ${candidate.monthlyQuotaTarget}.` : 'This position carries a 100% fixed compensation structure without sales commission.'} ${candidate.commissionCriteria}`,
    },
    {
      title: 'Article 5 — Confidentiality, IP Assignment & Data Protection',
      body: `All software code, campaign architectures, ad-account strategies, client lists, and proprietary frameworks developed during your tenure are the sole intellectual property of ClickCamp. You shall strictly uphold client data confidentiality under our ISO/SOC2 security policies.`,
    },
    {
      title: 'Article 6 — Notice Period & Separation Protocol',
      body: `Post-confirmation, either party may terminate this employment contract by serving ${candidate.noticePeriodDays} days written notice or salary in lieu thereof at ClickCamp's discretion. Complete handover of company hardware and credentials is mandatory prior to final settlement.`,
    },
  ];

  articles.forEach((art) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.1);
    doc.setTextColor(15, 23, 42);
    doc.text(art.title, 16, y);
    y += 4.3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(art.body, 178);
    doc.text(lines, 16, y);
    y += lines.length * 4.1 + 4;
  });

  // Declaration Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(16, y, 178, 14, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'DECLARATION BY APPOINTEE: I have read, understood, and unconditionally accept the terms and conditions stipulated in this Letter of Appointment, including the compensation structure, PF deductions, and commission criteria.',
    20,
    y + 5.2,
    { maxWidth: 170 }
  );
  y += 18;

  await drawSignatureBlock(
    doc,
    y,
    candidate.signatoryName,
    candidate.signatoryTitle,
    candidate.fullName,
    `Appointee Signature  |  Date: ${issueDate}`
  );

  drawClickCampFooter(doc, 'Appointment Letter • Page 1 of 1');

  const safeName = candidate.fullName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`ClickCamp_Appointment_Letter_${safeName}.pdf`);
}

export async function downloadCredentialsPdf(candidate: CandidateRecord) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const creds = candidate.credentials || generateCredentialsForCandidate(candidate, 9);

  await drawClickCampHeader(doc, 'Employee ID & IT Credentials', creds.employeeId, creds.generatedAt);

  let y = 40;

  // Security Notice Banner
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.rect(16, y - 5, 178, 12, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('CONFIDENTIAL ONBOARDING DOSSIER — BUSINESS.CLICKCAMP.SITE PROVISIONED', 20, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Sign in at ${WORKSPACE_DOMAINS.SSO_LOGIN_URL} and rotate your temporary password within 24 hours.`,
    20,
    y + 4.5
  );
  y += 15;

  // Section 1: Employee Identity Profile
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(15, 23, 42);
  doc.text('01. Verified ClickCamp Employee Identity', 16, y);
  y += 4;

  const identityRows: [string, string][] = [
    ['Assigned Employee ID', creds.employeeId],
    ['Full Legal Name', candidate.fullName],
    ['Designation & Role', candidate.designation],
    ['Department / Practice', candidate.department],
    ['Reporting Manager', candidate.reportingManager],
    ['Work Location', candidate.workLocation],
    ['Effective Joining Date', candidate.joiningDate],
    ['Workspace Sync Status', 'Synced to business.clickcamp.site (Stage 3 Active)'],
  ];

  identityRows.forEach((row, idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(16, y, 178, 7.2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(71, 85, 105);
    doc.text(row[0], 20, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(row[1], 88, y + 5);
    y += 7.2;
  });

  y += 9;

  // Section 2: Login Credentials & SSO Provisioning Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(15, 23, 42);
  doc.text('02. Single Sign-On (SSO) & Zoho Webmail Login Credentials', 16, y);
  y += 4;

  const credRows: [string, string][] = [
    ['ClickCamp Business SSO Portal URL', WORKSPACE_DOMAINS.SSO_LOGIN_URL],
    ['Official Corporate Email (Zoho Webmail)', creds.corporateEmail],
    ['Temporary First-Time Password', creds.temporaryPassword],
    ['Slack & Workspace Handle', creds.workspaceHandle],
    ['2FA Authenticator Enrollment Key', creds.twoFactorSetupCode],
    ['Provisioned Security & App Groups', creds.accessGroups.join('  •  ')],
  ];

  credRows.forEach((row) => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(16, y, 178, 8.2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(71, 85, 105);
    doc.text(row[0], 20, y + 5.6);

    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(row[1], 88, y + 5.6);
    y += 8.2;
  });

  y += 9;

  // Section 3: First-Day IT & HR Activation Protocol
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(15, 23, 42);
  doc.text('03. Mandatory First-Day Activation Steps', 16, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const checklist = [
    `1. Navigate to ${WORKSPACE_DOMAINS.SSO_LOGIN_URL} and sign in using ${creds.corporateEmail} and your Temporary Password.`,
    `2. Enroll your 2FA Authenticator Key (${creds.twoFactorSetupCode}) in Google Authenticator or 1Password.`,
    `3. Verify your Statutory PAN, Aadhaar, and EPFO UAN inside the ClickCamp Business Portal Dossier.`,
    `4. Access your @${WORKSPACE_DOMAINS.WEBMAIL_DOMAIN} inbox in Zoho Webmail and join #onboarding on ClickCamp Workspace.`,
  ];
  checklist.forEach((item) => {
    doc.text(item, 16, y);
    y += 5.4;
  });

  y += 6;
  await drawSignatureBlock(
    doc,
    y,
    candidate.signatoryName,
    candidate.signatoryTitle,
    candidate.fullName,
    'Employee Handover Acknowledgment'
  );

  drawClickCampFooter(doc, `Employee ID: ${creds.employeeId} • Page 1 of 1`);

  const safeName = candidate.fullName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`ClickCamp_Credentials_${creds.employeeId}_${safeName}.pdf`);
}
