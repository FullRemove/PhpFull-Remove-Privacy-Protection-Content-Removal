import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCaseTransition,
  buildCaseActivityLogEntries,
  buildCaseChronologicalLog,
  buildCaseEvidencePrintReport,
  buildCaseHistoryCsv,
  buildCaseReportDocument,
  buildCsv,
  buildPlatformAnalyticsCsv,
  buildReportExportFilename,
  buildSingleCaseCertificateData,
  buildStaffQueueCsv,
  buildWorkspaceCaseActivityLog,
  buildThirtyDayAuditSeries,
  canCustomerRequestRecheck,
  CASE_SCENARIO_TEMPLATES,
  checkStaffProcessingPaymentGate,
  classifyAuditCategory,
  classifyCaseTransitionAlert,
  classifyHttpCheckResult,
  classifyPreviewFileKind,
  computeAuditChartNiceMax,
  computeCasePendingPriority,
  computeCaseJourneyTimeline,
  computeCaseProgression,
  computeCaseSla,
  computeCaseStats,
  computeMirrorSummary,
  computePlatformAnalyticsBreakdown,
  computePlatformOverview,
  computeVerificationSealCode,
  computeWorkspaceAlertSummary,
  computeWorkspaceSummaryMetrics,
  decodeBase64ToUtf8Preview,
  DEFAULT_PENDING_THRESHOLDS,
  deriveDefaultEvidenceTitle,
  evaluateCaseReadiness,
  evaluateCaseWorkflowPipeline,
  filterActivityEvents,
  filterAndSortCases,
  filterAndSortInvoices,
  filterCaseActivityLogEntries,
  filterStaffAuditEntriesByActorOrAction,
  filterStaffCasesQueue,
  filterWorkspaceCases,
  formatCurrencyUsd,
  formatFileSizeLabel,
  formatTimelineTimestampUtc,
  formatTurnaroundDuration,
  generateTakedownNoticePacket,
  getInquiryTrackingCode,
  getNextCaseActions,
  getServiceByCode,
  hasPlatformPermission,
  isCaseActiveStatus,
  isCaseRemovedTransition,
  isPublicHttpUrlSafe,
  isReappearedSweepFinding,
  resolveServicePackageForCase,
  resolveClientPortalStage,
  normalizeGuidedPaymentMethod,
  MAX_EVIDENCE_FILE_BYTES,
  MAX_KYC_FILE_BYTES,
  mergeActivityEventsIdempotent,
  mergeWorkspaceToastAlerts,
  normalizeKycStatus,
  pickDefaultActiveCaseForUpload,
  resolveAuditEventCategoryKey,
  resolveAuditEventSeverity,
  resolveCaseActivityVisualStatus,
  sanitizeAuditEntryForStaff,
  sanitizeUploadFilename,
  SERVICE_PACKAGES,
  summarizeAuditDailySeries,
  summarizeCaseActivityLog,
  summarizeWatchlistSweep,
  validateCaseInput,
  validateCaseAuthorizationInput,
  validateEvidenceUploadFile,
  validateGuidedReceiptFile,
  computeGuidedPaymentAllocation,
  MAX_RECEIPT_FILE_BYTES,
  validateInquiryInput,
  validateKycUploadFile,
  validateRecheckRequestInput,
  CORE_ADMIN_EMAILS,
  evaluateOtpStartDelivery,
  isCoreAdminEmail,
  isPlaceholderConfigValue,
  parseApiJsonResponse,
  resolveDefaultAccountRoleForEmail,
  resolvePostLoginRoute,
  resolveSmtpPassCandidates,
  resolveSmtpTransportPlan,
  sanitizeConfigValue,
  ADMIN_OPERATIONAL_ALERT_EMAILS,
  normalizePublicAppBaseUrl,
  resolveCoreAdminAlertRecipients,
  buildAdminNewCaseAlertEmail,
  buildAdminPendingPaymentAlertEmail,
  buildClientPaymentDecisionEmail,
  buildClientStaffReplyEmail,
  buildClientCaseResolutionOrCertificateEmail,
  type AuditEventRecord,
  type InvoiceRecord,
  type PaymentSubmission,
  type ProtectionCase,
} from './caseLogic';

const sampleCases: ProtectionCase[] = [
  {
    id: 'case-1',
    case_number: 'FR-2026-1041',
    customer_email: 'sara@example.com',
    customer_name: 'Sara Kareem',
    title: 'Impersonator Instagram profile using studio photos',
    platform: 'Instagram',
    source_url: 'https://instagram.com/fake_studio_account',
    complaint_type: 'impersonation',
    description: 'Account copies full portfolio and messages clients.',
    status: 'reviewing',
    service_code: 'impostor_account',
    submitted_at: '2026-11-10T10:00:00.000Z',
    updated_at: '2026-11-11T12:00:00.000Z',
    evidence: [],
    activity: [],
    messages: [],
    submissions: [],
    verifications: [],
  },
  {
    id: 'case-2',
    case_number: 'FR-2026-1038',
    customer_email: 'sara@example.com',
    customer_name: 'Sara Kareem',
    title: 'Cloned e-commerce storefront domain',
    platform: 'Website',
    source_url: 'https://fake-brand-shop.example',
    complaint_type: 'impersonation',
    description: 'Fraudulent checkout page imitating our brand.',
    status: 'needs_information',
    service_code: 'fake_website',
    submitted_at: '2026-11-08T09:00:00.000Z',
    updated_at: '2026-11-09T09:00:00.000Z',
    evidence: [],
    activity: [],
    messages: [],
    submissions: [],
    verifications: [],
  },
  {
    id: 'case-3',
    case_number: 'FR-2026-1022',
    customer_email: 'sara@example.com',
    customer_name: 'Sara Kareem',
    title: 'Unauthorized product photography on listing',
    platform: 'Facebook',
    source_url: 'https://facebook.com/example-post',
    complaint_type: 'copyright',
    description: 'Commercial product shots reused without permission.',
    status: 'resolved',
    service_code: 'image_removal',
    submitted_at: '2026-11-01T14:00:00.000Z',
    updated_at: '2026-11-05T16:00:00.000Z',
    evidence: [],
    activity: [],
    messages: [],
    submissions: [],
    verifications: [],
  },
];

test('computeCaseStats accurately tallies total, inProgress, resolved, and needsAttention', () => {
  const stats = computeCaseStats(sampleCases);
  assert.deepEqual(stats, {
    total: 3,
    inProgress: 2,
    resolved: 1,
    needsAttention: 1,
  });
});

test('applyCaseTransition enforces valid state machine transitions', () => {
  assert.equal(applyCaseTransition('submitted', 'start_review'), 'reviewing');
  assert.equal(applyCaseTransition('reviewing', 'approve'), 'approved');
  assert.equal(applyCaseTransition('approved', 'mark_submitted'), 'submitted_to_platform');
  assert.equal(applyCaseTransition('submitted', 'resolve'), null);
  assert.equal(getNextCaseActions('closed').length, 0);
});

test('computeCaseSla flags overdue, due_soon, on_track, and completed states accurately', () => {
  const baseMs = new Date('2026-11-10T10:00:00.000Z').getTime();
  const onTrack = computeCaseSla(sampleCases[0], baseMs + 10 * 3600000);
  assert.equal(onTrack.health, 'on_track');

  const dueSoon = computeCaseSla(sampleCases[0], baseMs + 44 * 3600000);
  assert.equal(dueSoon.health, 'due_soon');

  const overdue = computeCaseSla(sampleCases[0], baseMs + 70 * 3600000);
  assert.equal(overdue.health, 'overdue');

  const resolved = computeCaseSla(sampleCases[2], baseMs + 200 * 3600000);
  assert.equal(resolved.health, 'completed');

  const withPlatform = computeCaseSla(
    { ...sampleCases[0], status: 'submitted_to_platform' },
    baseMs + 200 * 3600000
  );
  assert.equal(withPlatform.health, 'on_track');
  assert.equal(withPlatform.label, 'With platform queue');
});

test('evaluateCaseReadiness computes readiness score, escalation channel, and priority SLA', () => {
  const full = evaluateCaseReadiness({
    issueCategory: 'video_extortion',
    platform: 'TikTok',
    hasDirectUrl: true,
    hasOwnershipOrId: true,
    activeExtortionThreat: true,
  });
  assert.equal(full.readinessScore, 100);
  assert.equal(full.recommendedPackage.code, 'video_extortion');
  assert.equal(full.turnaroundLabel, '12h initial triage SLA');
  assert.match(full.escalationChannel, /TikTok/i);

  const partial = evaluateCaseReadiness({
    issueCategory: 'fake_website',
    platform: 'Website / Domain',
    hasDirectUrl: false,
    hasOwnershipOrId: false,
    activeExtortionThreat: false,
  });
  assert.equal(partial.readinessScore, 45);
  assert.equal(partial.recommendedPackage.priceUsd, 1500);
});

test('filterAndSortCases filters across title, platform, status, and case number', () => {
  const byPlatform = filterAndSortCases(sampleCases, 'instagram', 'newest');
  assert.equal(byPlatform.length, 1);
  assert.equal(byPlatform[0].id, 'case-1');

  const sortedAz = filterAndSortCases(sampleCases, '', 'case_az');
  assert.deepEqual(
    sortedAz.map((c) => c.case_number),
    ['FR-2026-1022', 'FR-2026-1038', 'FR-2026-1041']
  );
});

test('filterAndSortInvoices sorts by amount and filters by service name', () => {
  const invoices: InvoiceRecord[] = [
    {
      id: 'inv-1',
      invoice_number: 'INV-1001',
      case_id: 'case-1',
      case_number: 'FR-2026-1041',
      customer_email: 'sara@example.com',
      service_code: 'impostor_account',
      service_name: 'Impostor Account Removal',
      amount_usd: 150,
      status: 'unpaid',
      created_at: '2026-11-10T10:00:00.000Z',
    },
    {
      id: 'inv-2',
      invoice_number: 'INV-1002',
      case_id: 'case-2',
      case_number: 'FR-2026-1038',
      customer_email: 'sara@example.com',
      service_code: 'fake_website',
      service_name: 'Fake Website & Brand Impersonation Removal',
      amount_usd: 1500,
      status: 'paid',
      created_at: '2026-11-11T10:00:00.000Z',
    },
  ];
  const highToLow = filterAndSortInvoices(invoices, '', 'amount_high');
  assert.equal(highToLow[0].amount_usd, 1500);
  const searched = filterAndSortInvoices(invoices, 'impostor', 'newest');
  assert.equal(searched.length, 1);
});

test('validateInquiryInput & validateCaseInput reject invalid inputs and accept valid ones', () => {
  assert.equal(
    validateInquiryInput({
      name: 'A',
      email: 'bad-email',
      interest: 'Image Removal',
      message: 'Help me',
    }).ok,
    false
  );
  assert.equal(
    validateInquiryInput({
      name: 'Layla Hassan',
      email: 'layla@example.com',
      interest: 'Image Removal',
      message: 'Unauthorized photo posted on social media.',
    }).ok,
    true
  );
  assert.equal(
    validateCaseInput({
      title: 'Unauthorized video',
      platform: 'TikTok',
      source_url: 'not-a-url',
    }).ok,
    false
  );
  assert.equal(
    validateCaseInput({
      title: 'Unauthorized video',
      platform: 'TikTok',
      source_url: 'https://www.tiktok.com/@user/video/123',
    }).ok,
    true
  );
});

test('SERVICE_PACKAGES catalog contains all 8 Full Remove services and formats USD cleanly', () => {
  assert.equal(SERVICE_PACKAGES.length, 8);
  const deepfake = getServiceByCode('deepfake_video');
  assert.ok(deepfake);
  assert.equal(formatCurrencyUsd(deepfake.priceUsd), '$1,000');
});

test('buildCsv escapes quotes and prevents spreadsheet formula injection', () => {
  const csv = buildCsv(
    ['name', 'note'],
    [
      { name: '=CMD()', note: 'Normal "quoted" text' },
      { name: 'Sara', note: '+1-234' },
    ]
  );
  assert.match(csv, /"'=CMD\(\)"/);
  assert.match(csv, /"Normal ""quoted"" text"/);
  assert.match(csv, /"'\+1-234"/);
});

test('computePlatformOverview tallies open workloads and pending payments accurately', () => {
  const overview = computePlatformOverview({
    customerEmails: ['sara@example.com', 'sara@example.com', 'noor@example.com'],
    cases: sampleCases,
    tickets: [{ status: 'open' }, { status: 'resolved' }],
    requests: [{ status: 'received' }, { status: 'completed' }],
    payments: [{ status: 'pending_review' }, { status: 'approved' }],
  });
  assert.deepEqual(overview, {
    organizations: 2,
    casesTotal: 3,
    casesOpen: 2,
    supportTotal: 2,
    supportOpen: 1,
    requestsTotal: 2,
    requestsOpen: 1,
    pendingPayments: 1,
  });
});

test('classifyAuditCategory routes administrative and system events into semantic buckets', () => {
  assert.equal(classifyAuditCategory('platform_role_granted', 'platform_role'), 'security_role');
  assert.equal(classifyAuditCategory('payment_review_approved', 'payment'), 'payment_billing');
  assert.equal(classifyAuditCategory('case_status_updated', 'case'), 'case_workflow');
  assert.equal(classifyAuditCategory('privacy_request_reviewed', 'data_request'), 'support_privacy');
  assert.equal(classifyAuditCategory('customer_notice_broadcast', 'notification'), 'system_modification');
});

test('mergeActivityEventsIdempotent deduplicates repeated event IDs and keeps newest-first ordering', () => {
  const initial: AuditEventRecord[] = [
    {
      id: 'aud-1',
      actor: 'ops@fremove.com',
      action: 'case_status_updated',
      entity_type: 'case',
      entity_id: 'FR-2026-1041',
      organization_name: 'Sara Kareem',
      details: { status: 'reviewing' },
      created_at: '2026-11-18T10:00:00.000Z',
    },
  ];

  const dupAndNew: AuditEventRecord[] = [
    {
      ...initial[0],
    },
    {
      id: 'aud-2',
      actor: 'sara@example.com',
      action: 'payment_submitted',
      entity_type: 'payment',
      entity_id: 'pay-99',
      organization_name: 'Sara Kareem',
      details: { amount_usd: 150 },
      created_at: '2026-11-18T10:05:00.000Z',
    },
  ];

  const merged = mergeActivityEventsIdempotent(initial, dupAndNew, 50);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'aud-2');
  assert.equal(merged[1].id, 'aud-1');
});

test('filterActivityEvents filters by category and substring across actor, action, and details', () => {
  const items: AuditEventRecord[] = [
    {
      id: 'aud-10',
      actor: 'ops@fremove.com',
      action: 'payment_review_approved',
      entity_type: 'payment',
      entity_id: 'pay-1',
      organization_name: 'Studio North',
      details: { invoice_number: 'INV-2026-1001' },
      created_at: '2026-11-18T10:00:00.000Z',
    },
    {
      id: 'aud-11',
      actor: 'ops@fremove.com',
      action: 'platform_role_granted',
      entity_type: 'platform_role',
      entity_id: 'analyst@fremove.com',
      organization_name: 'Platform-wide',
      details: { role: 'case_manager' },
      created_at: '2026-11-18T10:01:00.000Z',
    },
  ];

  assert.equal(filterActivityEvents(items, { query: '', category: 'payment_billing' }).length, 1);
  assert.equal(filterActivityEvents(items, { query: 'inv-2026-1001', category: 'all' }).length, 1);
  assert.equal(filterActivityEvents(items, { query: 'case_manager', category: 'security_role' }).length, 1);
  assert.equal(filterActivityEvents(items, { query: 'case_manager', category: 'payment_billing' }).length, 0);
});

test('hasPlatformPermission enforces RBAC read/write boundaries per role', () => {
  assert.equal(hasPlatformPermission('operations_admin', 'write_roles'), true);
  assert.equal(hasPlatformPermission('operations_admin', 'write_payments'), true);
  assert.equal(hasPlatformPermission('auditor', 'audit'), true);
  assert.equal(hasPlatformPermission('auditor', 'write_cases'), false);
  assert.equal(hasPlatformPermission('auditor', 'write_payments'), false);
  assert.equal(hasPlatformPermission('support_agent', 'write_support'), true);
  assert.equal(hasPlatformPermission('support_agent', 'write_payments'), false);
  assert.equal(hasPlatformPermission('privacy_officer', 'write_requests'), true);
  assert.equal(hasPlatformPermission('privacy_officer', 'write_roles'), false);
});

test('generateTakedownNoticePacket creates DMCA and impersonation notices with evidence SHA-256 inventory', () => {
  const c: ProtectionCase = {
    ...sampleCases[2],
    evidence: [
      {
        id: 'ev-1',
        title: 'Original RAW File Certificate',
        category: 'ownership_proof',
        sha256_preview: '9f8e7d6c5b4a3210',
        uploaded_by_role: 'customer',
        uploaded_by_email: 'sara@example.com',
        created_at: '2026-11-10T10:00:00.000Z',
      },
    ],
  };

  const dmca = generateTakedownNoticePacket({
    caseItem: c,
    customerName: 'Sara Kareem',
    customerEmail: 'sara@example.com',
    targetChannel: 'platform_rights',
  });
  assert.match(dmca.subject, /DMCA Copyright Infringement/i);
  assert.match(dmca.body, /17 U\.S\.C\. § 512\(c\)/);
  assert.match(dmca.body, /9f8e7d6c5b4a3210/);
  assert.match(dmca.body, /https:\/\/facebook\.com\/example-post/);
});

test('getInquiryTrackingCode formats consistent tracking code', () => {
  assert.equal(getInquiryTrackingCode('inq-ab12cd34'), 'INQ-AB12CD34');
});

test('isPublicHttpUrlSafe blocks loopback/RFC1918 addresses and classifyHttpCheckResult maps HTTP codes', () => {
  assert.equal(isPublicHttpUrlSafe('http://127.0.0.1:3000/api').ok, false);
  assert.equal(isPublicHttpUrlSafe('http://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(isPublicHttpUrlSafe('http://192.168.1.10').ok, false);
  assert.equal(isPublicHttpUrlSafe('http://localhost:8080').ok, false);
  assert.equal(isPublicHttpUrlSafe('file:///etc/passwd').ok, false);
  assert.equal(isPublicHttpUrlSafe('https://instagram.com/fake_profile').ok, true);

  assert.equal(classifyHttpCheckResult(404), 'confirmed_removed');
  assert.equal(classifyHttpCheckResult(410), 'confirmed_removed');
  assert.equal(classifyHttpCheckResult(403), 'login_required');
  assert.equal(classifyHttpCheckResult(302), 'redirected');
  assert.equal(classifyHttpCheckResult(200), 'still_accessible');
});

test('computeCaseProgression maps case statuses accurately across 4 operational phases', () => {
  const inv = computeCaseProgression({ status: 'reviewing', submissions: [], verifications: [] });
  assert.equal(inv.currentPhaseId, 'investigation');
  assert.equal(inv.currentPhaseLabel, 'Investigation');
  assert.equal(inv.phases[0].state, 'current');
  assert.equal(inv.phases[1].state, 'upcoming');

  const sub = computeCaseProgression({
    status: 'submitted_to_platform',
    submissions: [],
    verifications: [],
  });
  assert.equal(sub.currentPhaseId, 'submission');
  assert.equal(sub.progressPercent, 50);
  assert.equal(sub.phases[0].state, 'completed');
  assert.equal(sub.phases[1].state, 'current');

  const pendingVer = computeCaseProgression({
    status: 'action_taken',
    submissions: [],
    verifications: [],
  });
  assert.equal(pendingVer.currentPhaseId, 'pending_verification');
  assert.equal(pendingVer.currentPhaseLabel, 'Pending Verification');
  assert.equal(pendingVer.progressPercent, 75);
  assert.equal(pendingVer.phases[0].state, 'completed');
  assert.equal(pendingVer.phases[1].state, 'completed');
  assert.equal(pendingVer.phases[2].state, 'current');

  const resolved = computeCaseProgression({ status: 'resolved', submissions: [], verifications: [] });
  assert.equal(resolved.currentPhaseId, 'resolved');
  assert.equal(resolved.progressPercent, 100);
  assert.ok(resolved.phases.every((p) => p.state === 'completed'));

  const needsInfo = computeCaseProgression({
    status: 'needs_information',
    submissions: [],
    verifications: [],
  });
  assert.equal(needsInfo.exceptionFlag, 'needs_information');
  assert.equal(needsInfo.phases[0].state, 'attention');
});

test('buildCaseChronologicalLog orders timestamped events chronologically, emits Evidence uploaded & Platform responded, deduplicates uploads, and strips staff-only notes', () => {
  const richCase: ProtectionCase = {
    ...sampleCases[0],
    evidence: [
      {
        id: 'ev-100',
        title: 'Impersonation screenshot',
        category: 'screenshot',
        file_name: 'ig-fake.png',
        sha256_preview: 'a94e8f219c4d10b7',
        has_encrypted_file: true,
        uploaded_by_role: 'customer',
        uploaded_by_email: 'sara@example.com',
        created_at: '2026-11-10T11:00:00.000Z',
      },
    ],
    activity: [
      {
        id: 'act-1',
        activity_type: 'submitted',
        message: 'Case received for triage.',
        visibility: 'customer',
        created_at: '2026-11-10T10:00:00.000Z',
      },
      {
        id: 'act-internal',
        activity_type: 'internal_note',
        message: 'INTERNAL STAFF ONLY DO NOT LEAK',
        visibility: 'staff',
        created_at: '2026-11-10T10:30:00.000Z',
      },
      {
        id: 'act-dup-ev',
        activity_type: 'evidence_added',
        message: 'Evidence archived (AES-256-GCM encrypted): "Impersonation screenshot" (a94e8f219c4d10b7).',
        visibility: 'customer',
        created_at: '2026-11-10T11:00:00.000Z',
      },
      {
        id: 'act-2',
        activity_type: 'submitted_to_platform',
        message: 'Filed formal impersonation packet.',
        visibility: 'customer',
        created_at: '2026-11-11T09:00:00.000Z',
      },
    ],
    submissions: [
      {
        id: 'sub-1',
        platform: 'Instagram',
        submission_channel: 'platform_portal',
        status: 'under_review',
        external_reference: 'IG-88412',
        response_summary: 'Acknowledged by Meta Rights & Impersonation queue.',
        submitted_at: '2026-11-11T09:00:00.000Z',
      },
    ],
    messages: [
      {
        id: 'msg-1',
        sender_role: 'staff',
        sender_email: 'ops@fremove.com',
        message: 'Instagram queue confirmed receipt.',
        created_at: '2026-11-11T12:00:00.000Z',
      },
    ],
    verifications: [
      {
        id: 'ver-1',
        result: 'confirmed_removed',
        checked_url: 'https://instagram.com/fake_studio_account',
        notes: 'HTTP 404 Not Found',
        checked_at: '2026-11-12T15:30:00.000Z',
      },
    ],
  };

  const asc = buildCaseChronologicalLog(richCase, 'asc');
  assert.equal(asc.length, 6);
  assert.equal(
    asc.some((e) => e.detail.includes('INTERNAL STAFF ONLY DO NOT LEAK')),
    false
  );
  assert.deepEqual(
    asc.map((e) => e.label),
    [
      'Case submitted',
      'Evidence uploaded',
      'Submitted to platform',
      'Platform responded',
      'Specialist message',
      'Verification check',
    ]
  );
  assert.match(asc[1].meta || '', /SHA256:a94e8f219c4d10b7/);
  assert.match(asc[1].meta || '', /AES-256-GCM/);
  assert.match(asc[3].detail, /Meta Rights & Impersonation queue/);
  assert.equal(formatTimelineTimestampUtc(asc[5].timestamp), '2026-11-12 15:30 UTC');

  const desc = buildCaseChronologicalLog(richCase, 'desc');
  assert.equal(desc[0].label, 'Verification check');
  assert.equal(desc[desc.length - 1].label, 'Case submitted');
});

test('formatTurnaroundDuration and computeWorkspaceSummaryMetrics calculate active cases and average turnaround across submissions', () => {
  assert.equal(formatTurnaroundDuration(null), '—');
  assert.equal(formatTurnaroundDuration(0.4), '< 1h');
  assert.equal(formatTurnaroundDuration(18.5), '18.5h');
  assert.equal(formatTurnaroundDuration(48), '2d');
  assert.equal(formatTurnaroundDuration(60), '2d 12h');

  const nowMs = new Date('2026-11-12T10:00:00.000Z').getTime();
  // sampleCases:
  // case-1 (reviewing): submitted 2026-11-10T10:00Z -> 48h active
  // case-2 (needs_information): submitted 2026-11-08T09:00Z -> 97h active
  // case-3 (resolved): submitted 2026-11-01T14:00Z, updated 2026-11-05T16:00Z -> 98h completed
  // avg across all 3 submissions = (48 + 97 + 98) / 3 = 81h = 3d 9h
  const metrics = computeWorkspaceSummaryMetrics(sampleCases, nowMs);
  assert.equal(metrics.totalCases, 3);
  assert.equal(metrics.activeCases, 2);
  assert.equal(metrics.resolvedCases, 1);
  assert.equal(metrics.needsAttentionCases, 1);
  assert.equal(metrics.completionRatePercent, 33);
  assert.equal(metrics.averageTurnaroundHours, 81);
  assert.equal(metrics.averageTurnaroundLabel, '3d 9h');
  assert.equal(metrics.resolvedAverageHours, 98);
  assert.equal(metrics.resolvedAverageLabel, '4d 2h');

  const emptyMetrics = computeWorkspaceSummaryMetrics([], nowMs);
  assert.equal(emptyMetrics.activeCases, 0);
  assert.equal(emptyMetrics.averageTurnaroundHours, null);
  assert.equal(emptyMetrics.averageTurnaroundLabel, '—');
});

test('classifyPreviewFileKind, formatFileSizeLabel, and decodeBase64ToUtf8Preview support images, PDFs, and UTF-8 documents safely', () => {
  assert.equal(classifyPreviewFileKind('image/png', 'capture.png'), 'image');
  assert.equal(classifyPreviewFileKind('', 'evidence.WEBP'), 'image');
  assert.equal(classifyPreviewFileKind('application/pdf', 'notice.pdf'), 'pdf');
  assert.equal(classifyPreviewFileKind('text/plain', 'whois.txt'), 'text');
  assert.equal(classifyPreviewFileKind('application/json', 'headers.json'), 'text');
  assert.equal(classifyPreviewFileKind('application/zip', 'archive.zip'), 'unsupported');

  assert.equal(formatFileSizeLabel(512), '512 B');
  assert.equal(formatFileSizeLabel(15360), '15 KB');
  assert.equal(formatFileSizeLabel(1.5 * 1024 * 1024), '1.50 MB');

  const sampleB64 = Buffer.from('WHOIS domain proof: fremove-demo.example', 'utf8').toString('base64');
  const decoded = decodeBase64ToUtf8Preview(sampleB64, 20);
  assert.equal(decoded.text, 'WHOIS domain proof: ');
  assert.equal(decoded.truncated, true);

  const full = decodeBase64ToUtf8Preview(`data:text/plain;base64,${sampleB64}`);
  assert.equal(full.text, 'WHOIS domain proof: fremove-demo.example');
  assert.equal(full.truncated, false);
});

test('computeCasePendingPriority classifies High Priority and Urgent cases beyond configurable thresholds while ignoring terminal cases', () => {
  const case1StartMs = new Date(sampleCases[0].submitted_at).getTime();

  // Within <= 48h -> normal (no escalation badge)
  const atBoundary = computeCasePendingPriority(
    sampleCases[0],
    DEFAULT_PENDING_THRESHOLDS,
    case1StartMs + 48 * 3600000
  );
  assert.equal(atBoundary.tier, 'normal');
  assert.equal(atBoundary.badgeLabel, null);
  assert.equal(atBoundary.thresholdExceededHours, null);

  // Strictly > 48h and <= 120h -> High Priority
  const highPriority = computeCasePendingPriority(
    sampleCases[0],
    DEFAULT_PENDING_THRESHOLDS,
    case1StartMs + 72 * 3600000
  );
  assert.equal(highPriority.tier, 'high_priority');
  assert.equal(highPriority.badgeLabel, 'High Priority');
  assert.equal(highPriority.thresholdExceededHours, 48);
  assert.equal(highPriority.pendingDurationLabel, '3d');

  // Strictly > 120h -> Urgent
  const urgent = computeCasePendingPriority(
    sampleCases[0],
    DEFAULT_PENDING_THRESHOLDS,
    case1StartMs + 144 * 3600000
  );
  assert.equal(urgent.tier, 'urgent');
  assert.equal(urgent.badgeLabel, 'Urgent');
  assert.equal(urgent.thresholdExceededHours, 120);
  assert.equal(urgent.pendingDurationLabel, '6d');

  // Custom stricter threshold (24h / 72h) elevates a 72.5h pending case to Urgent
  const stricter = computeCasePendingPriority(
    sampleCases[0],
    { highPriorityHours: 24, urgentHours: 72 },
    case1StartMs + 72.5 * 3600000
  );
  assert.equal(stricter.tier, 'urgent');
  assert.equal(stricter.badgeLabel, 'Urgent');

  // Terminal cases ('resolved', 'closed', 'rejected') never show pending escalation badges regardless of age
  const agedNowMs = case1StartMs + 500 * 3600000;
  for (const terminalStatus of ['resolved', 'closed', 'rejected'] as const) {
    const terminalResult = computeCasePendingPriority(
      { ...sampleCases[2], status: terminalStatus },
      { highPriorityHours: 1, urgentHours: 2 },
      agedNowMs
    );
    assert.equal(terminalResult.tier, 'normal');
    assert.equal(terminalResult.badgeLabel, null);
  }
});

test('buildCaseReportDocument, buildCaseHistoryCsv, and buildReportExportFilename compile complete case histories and status reports safely', () => {
  const nowMs = new Date('2026-11-14T10:00:00.000Z').getTime();
  const casesWithHistory: ProtectionCase[] = [
    {
      ...sampleCases[0],
      evidence: [
        {
          id: 'ev-export-1',
          title: 'Account impersonation capture',
          category: 'screenshot',
          file_name: 'ig-capture.png',
          sha256_preview: '1234abcd5678ef90',
          uploaded_by_role: 'customer',
          uploaded_by_email: 'sara@example.com',
          created_at: '2026-11-10T12:00:00.000Z',
        },
      ],
      activity: [
        {
          id: 'act-exp-1',
          activity_type: 'submitted',
          message: 'Initial case filed.',
          visibility: 'customer',
          created_at: '2026-11-10T10:00:00.000Z',
        },
      ],
      submissions: [
        {
          id: 'sub-exp-1',
          platform: 'Instagram',
          submission_channel: 'platform_portal',
          status: 'acknowledged',
          external_reference: 'IG-9921',
          response_summary: 'Escalated to Rights Desk.',
          submitted_at: '2026-11-11T09:00:00.000Z',
        },
      ],
    },
    sampleCases[2],
  ];

  const report = buildCaseReportDocument({
    cases: casesWithHistory,
    user: { name: 'Sara Kareem', email: 'sara@example.com' },
    thresholds: { highPriorityHours: 48, urgentHours: 120 },
    nowMs,
  });

  assert.equal(report.accountName, 'Sara Kareem');
  assert.equal(report.summary.totalCases, 2);
  assert.equal(report.summary.activeCases, 1);
  assert.equal(report.rows.length, 2);
  assert.equal(report.rows[0].priorityLabel, 'High Priority'); // 96h pending > 48h
  assert.equal(report.rows[0].evidenceCount, 1);
  assert.equal(report.rows[0].timeline.length, 3); // submitted + evidence + platform responded
  assert.equal(report.rows[1].priorityLabel, 'Normal'); // resolved case

  const csv = buildCaseHistoryCsv({
    cases: [
      {
        ...casesWithHistory[0],
        title: '=FORMULA_RISK("test")',
      },
      casesWithHistory[1],
    ],
    user: { name: 'Sara Kareem', email: 'sara@example.com' },
    thresholds: { highPriorityHours: 48, urgentHours: 120 },
    nowMs,
  });

  assert.match(csv, /"Case Number","Title","Platform"/);
  assert.match(csv, /"'=FORMULA_RISK\(""test""\)"/);
  assert.match(csv, /"High Priority"/);
  assert.match(csv, /Evidence uploaded: Account impersonation capture/);
  assert.match(csv, /Platform responded: Instagram: Escalated to Rights Desk/);

  assert.equal(
    buildReportExportFilename('csv', 'all', nowMs),
    'full-remove-case-report-2026-11-14.csv'
  );
  assert.equal(
    buildReportExportFilename('pdf', 'FR-2026-1041', nowMs),
    'full-remove-case-report-fr-2026-1041-2026-11-14.pdf'
  );
});

test('classifyCaseTransitionAlert, computeWorkspaceAlertSummary, and mergeWorkspaceToastAlerts detect Resolved & urgent input transitions idempotently', () => {
  const nowMs = new Date('2026-11-11T10:00:00.000Z').getTime();

  // Initial load without prevCase returns null (handled by persistent badge summary instead of toast spam)
  assert.equal(classifyCaseTransitionAlert(undefined, sampleCases[2], undefined, nowMs), null);

  // Transition to 'resolved' triggers resolved alert
  const resolvedAlert = classifyCaseTransitionAlert(
    sampleCases[0],
    { ...sampleCases[0], status: 'resolved', updated_at: '2026-11-11T10:00:00.000Z' },
    undefined,
    nowMs
  );
  assert.ok(resolvedAlert);
  assert.equal(resolvedAlert.kind, 'resolved');
  assert.match(resolvedAlert.headline, /FR-2026-1041 marked Resolved/);

  // Transition to 'needs_information' triggers urgent_input alert
  const needsInfoAlert = classifyCaseTransitionAlert(
    sampleCases[0],
    { ...sampleCases[0], status: 'needs_information', updated_at: '2026-11-11T10:05:00.000Z' },
    undefined,
    nowMs
  );
  assert.ok(needsInfoAlert);
  assert.equal(needsInfoAlert.kind, 'urgent_input');
  assert.match(needsInfoAlert.headline, /requires urgent input/);

  // Non-changing refresh returns null
  assert.equal(
    classifyCaseTransitionAlert(sampleCases[2], sampleCases[2], undefined, nowMs),
    null
  );

  // Deduplicated toast queue
  const queue1 = mergeWorkspaceToastAlerts([], resolvedAlert);
  const queue2 = mergeWorkspaceToastAlerts(queue1, resolvedAlert);
  const queue3 = mergeWorkspaceToastAlerts(queue2, needsInfoAlert);
  assert.equal(queue2.length, 1);
  assert.equal(queue3.length, 2);
  assert.equal(queue3[0].kind, 'urgent_input');

  // Persistent badge summary tracks both urgent input and resolved cases
  const badgeSummary = computeWorkspaceAlertSummary(
    sampleCases,
    { highPriorityHours: 48, urgentHours: 120 },
    new Date('2026-11-12T10:00:00.000Z').getTime()
  );
  assert.equal(badgeSummary.urgentCount, 1); // case-2 needs_information
  assert.equal(badgeSummary.resolvedCount, 1); // case-3 resolved
  assert.equal(badgeSummary.urgentInputCases[0].caseItem.case_number, 'FR-2026-1038');
});

test('filterWorkspaceCases filters active cases by case ID, case number, and platform, and computeCaseJourneyTimeline tracks Submission to Verification', () => {
  assert.equal(isCaseActiveStatus('reviewing'), true);
  assert.equal(isCaseActiveStatus('needs_information'), true);
  assert.equal(isCaseActiveStatus('resolved'), false);
  assert.equal(isCaseActiveStatus('closed'), false);
  assert.equal(isCaseActiveStatus('rejected'), false);

  const activeOnly = filterWorkspaceCases(sampleCases, { query: '', activeOnly: true });
  assert.deepEqual(
    activeOnly.map((c) => c.case_number),
    ['FR-2026-1041', 'FR-2026-1038']
  );

  // Filter by internal case ID
  const byId = filterWorkspaceCases(sampleCases, { query: 'case-2', activeOnly: true });
  assert.equal(byId.length, 1);
  assert.equal(byId[0].case_number, 'FR-2026-1038');

  // Filter active cases by platform name
  const byPlatform = filterWorkspaceCases(sampleCases, { query: 'Instagram', activeOnly: true });
  assert.equal(byPlatform.length, 1);
  assert.equal(byPlatform[0].case_number, 'FR-2026-1041');

  // Resolved platform filtered out when activeOnly=true
  assert.equal(
    filterWorkspaceCases(sampleCases, { query: 'Facebook', activeOnly: true }).length,
    0
  );

  // Journey timeline mapping from Submission -> Verification
  const reviewingJourney = computeCaseJourneyTimeline(sampleCases[0]);
  assert.equal(reviewingJourney.progressPercent, 38);
  assert.equal(reviewingJourney.milestones[0].state, 'completed'); // Submission
  assert.equal(reviewingJourney.milestones[1].state, 'current'); // Investigation
  assert.equal(reviewingJourney.milestones[3].state, 'upcoming'); // Verification

  const actionTakenJourney = computeCaseJourneyTimeline({
    ...sampleCases[0],
    status: 'action_taken',
  });
  assert.equal(actionTakenJourney.progressPercent, 85);
  assert.equal(actionTakenJourney.milestones[2].state, 'completed');
  assert.equal(actionTakenJourney.milestones[3].state, 'current');

  const resolvedJourney = computeCaseJourneyTimeline(sampleCases[2]);
  assert.equal(resolvedJourney.progressPercent, 100);
  assert.equal(resolvedJourney.tone, 'emerald');
  assert.ok(resolvedJourney.milestones.every((m) => m.state === 'completed'));
});

test('filterStaffCasesQueue, buildStaffQueueCsv, CASE_SCENARIO_TEMPLATES, and buildSingleCaseCertificateData work accurately', () => {
  const openQueue = filterStaffCasesQueue(sampleCases, { statusFilter: 'open' });
  assert.deepEqual(
    openQueue.map((c) => c.case_number),
    ['FR-2026-1041', 'FR-2026-1038']
  );

  const resolvedQueue = filterStaffCasesQueue(sampleCases, { statusFilter: 'resolved' });
  assert.deepEqual(
    resolvedQueue.map((c) => c.case_number),
    ['FR-2026-1022']
  );

  const byAssignee = filterStaffCasesQueue(
    [{ ...sampleCases[0], assigned_to: 'amina@fremove.com' }, sampleCases[1]],
    {
      statusFilter: 'all',
      assigneeEmail: 'amina@fremove.com',
    }
  );
  assert.equal(byAssignee.length, 1);
  assert.equal(byAssignee[0].case_number, 'FR-2026-1041');

  const csv = buildStaffQueueCsv(sampleCases);
  assert.match(csv, /"Case Number","Customer","Customer Email"/);
  assert.match(csv, /"FR-2026-1041","Sara Kareem"/);
  assert.match(csv, /"FR-2026-1022"/);

  assert.equal(CASE_SCENARIO_TEMPLATES.length, 5);
  assert.ok(CASE_SCENARIO_TEMPLATES.some((tpl) => tpl.id === 'deepfake' && tpl.complaintType === 'deepfake'));

  const cert = buildSingleCaseCertificateData({
    ...sampleCases[2],
    monitoring_enabled: true,
    evidence: [
      {
        id: 'ev-cert-1',
        title: 'Screenshot proof',
        category: 'screenshot',
        sha256_preview: 'abcd1234ef567890',
        uploaded_by_role: 'customer',
        uploaded_by_email: 'sara@example.com',
        created_at: '2026-11-01T15:00:00.000Z',
      },
    ],
    verifications: [
      {
        id: 'ver-cert-1',
        result: 'confirmed_removed',
        checked_url: 'https://facebook.com/example-resolved',
        notes: 'HTTP 404 verified',
        checked_at: '2026-11-05T16:00:00.000Z',
      },
    ],
  });
  assert.equal(cert.caseNumber, 'FR-2026-1022');
  assert.equal(cert.verificationSealCode, 'FR-SEAL-1022A4');
  assert.equal(computeVerificationSealCode('FR-2026-1022'), 'FR-SEAL-1022A4');
  assert.equal(cert.mirrorSummary.total, 1);
  assert.equal(cert.mirrorSummary.removed, 1);
  const customMirrorSummary = computeMirrorSummary({
    ...sampleCases[0],
    mirrors: [
      { id: 'm1', url: 'https://x.com/1', status: 'removed' },
      { id: 'm2', url: 'https://x.com/2', status: 'active' },
      { id: 'm3', url: 'https://x.com/3', status: 'pending' },
    ],
  });
  assert.deepEqual(customMirrorSummary, { total: 3, removed: 1, active: 1, pending: 1 });
  assert.equal(cert.monitoringEnabled, true);
  assert.equal(cert.latestVerification?.result, 'confirmed_removed');
  assert.equal(cert.evidenceHashes[0].sha256, 'abcd1234ef567890');
});

test('canCustomerRequestRecheck, validateRecheckRequestInput, watched filter, sla_urgent sort, summarizeWatchlistSweep, and computePlatformAnalyticsBreakdown', () => {
  // Eligibility checks
  assert.equal(canCustomerRequestRecheck('resolved'), true);
  assert.equal(canCustomerRequestRecheck('closed'), true);
  assert.equal(canCustomerRequestRecheck('rejected'), true);
  assert.equal(canCustomerRequestRecheck('action_taken'), true);
  assert.equal(canCustomerRequestRecheck('reviewing'), false);
  assert.equal(canCustomerRequestRecheck('disputed'), false);

  // Validation checks (min reason + optional SSRF-safe public URL)
  assert.equal(validateRecheckRequestInput({ reason: 'short' }).ok, false);
  assert.equal(
    validateRecheckRequestInput({
      reason: 'The fake profile reappeared online yesterday.',
      url: 'http://127.0.0.1/internal',
    }).ok,
    false
  );
  const validRecheck = validateRecheckRequestInput({
    reason: 'The removed post was re-uploaded under a mirror link.',
    url: 'https://instagram.com/reupload-link',
  });
  assert.equal(validRecheck.ok, true);
  assert.equal(validRecheck.reappearedUrl, 'https://instagram.com/reupload-link');

  // Watched queue filter & Urgent SLA sort
  const mixedCases: ProtectionCase[] = [
    { ...sampleCases[2], monitoring_enabled: true }, // resolved, watched
    { ...sampleCases[0], monitoring_enabled: false }, // reviewing
    { ...sampleCases[1], status: 'disputed', monitoring_enabled: true }, // disputed, watched
  ];
  const watched = filterStaffCasesQueue(mixedCases, { statusFilter: 'watched' });
  assert.equal(watched.length, 2);

  const urgentSorted = filterStaffCasesQueue(mixedCases, {
    sort: 'sla_urgent',
    nowMs: new Date('2026-11-15T10:00:00.000Z').getTime(),
  });
  assert.equal(urgentSorted[0].status, 'disputed');
  assert.equal(urgentSorted[urgentSorted.length - 1].status, 'resolved');

  // Watchlist sweep summary
  assert.equal(isReappearedSweepFinding('resolved', 'still_accessible'), true);
  assert.equal(isReappearedSweepFinding('reviewing', 'still_accessible'), false);
  const sweep = summarizeWatchlistSweep([
    {
      caseId: 'c1',
      caseNumber: 'FR-1',
      previousStatus: 'resolved',
      checkedUrl: 'https://example.com/1',
      result: 'still_accessible',
      httpStatus: 200,
      diagnosticNote: 'HTTP 200',
      reappearedAlert: true,
    },
    {
      caseId: 'c2',
      caseNumber: 'FR-2',
      previousStatus: 'reviewing',
      checkedUrl: 'https://example.com/2',
      result: 'confirmed_removed',
      httpStatus: 404,
      diagnosticNote: 'HTTP 404',
      reappearedAlert: false,
    },
    {
      caseId: 'c3',
      caseNumber: 'FR-3',
      previousStatus: 'reviewing',
      checkedUrl: 'https://example.com/3',
      result: 'redirected',
      httpStatus: 302,
      diagnosticNote: 'HTTP 302',
      reappearedAlert: false,
    },
  ]);
  assert.equal(sweep.checkedCount, 3);
  assert.equal(sweep.removedCount, 1);
  assert.equal(sweep.stillOnlineCount, 1);
  assert.equal(sweep.flaggedReappearedCount, 1);
  assert.equal(sweep.otherCount, 1);

  // Platform & category analytics breakdown + empty edge case
  const emptyBreakdown = computePlatformAnalyticsBreakdown([]);
  assert.equal(emptyBreakdown.totalCases, 0);
  assert.equal(emptyBreakdown.byPlatform.length, 0);

  const nowMs = new Date('2026-11-12T10:00:00.000Z').getTime();
  const breakdown = computePlatformAnalyticsBreakdown(mixedCases, nowMs);
  assert.equal(breakdown.totalCases, 3);
  assert.equal(breakdown.watchedCount, 2);
  assert.equal(breakdown.overallResolutionRatePercent, 33);
  assert.equal(breakdown.byPlatform.length, 3);
  assert.ok(breakdown.byCategory.some((row) => row.complaintType === 'copyright' && row.resolved === 1));

  const platformCsv = buildPlatformAnalyticsCsv(breakdown);
  assert.match(platformCsv, /"Platform","Total Cases","Active Cases","Resolved Cases"/);
  assert.match(platformCsv, /"Instagram"/);
});

test('isCaseRemovedTransition and classifyCaseTransitionAlert detect Removed transitions accurately', () => {
  const nowMs = new Date('2026-11-27T08:00:00.000Z').getTime();

  // Initial hydration (undefined prevCase) must not fire celebration
  assert.equal(isCaseRemovedTransition(undefined, sampleCases[2]), false);

  // Already resolved case staying resolved must not re-fire celebration
  assert.equal(isCaseRemovedTransition(sampleCases[2], sampleCases[2]), false);

  // Transition from reviewing -> resolved fires celebration
  const resolvedNext: ProtectionCase = {
    ...sampleCases[0],
    status: 'resolved',
    updated_at: '2026-11-27T08:00:00.000Z',
  };
  assert.equal(isCaseRemovedTransition(sampleCases[0], resolvedNext), true);

  // Verification appended at end with confirmed_removed (even before status changes) fires celebration & alert
  const verifiedRemovedNext: ProtectionCase = {
    ...sampleCases[0],
    status: 'action_taken',
    updated_at: '2026-11-27T08:05:00.000Z',
    verifications: [
      {
        id: 'ver-old',
        result: 'still_accessible',
        checked_url: sampleCases[0].source_url,
        checked_at: '2026-11-26T10:00:00.000Z',
      },
      {
        id: 'ver-new',
        result: 'confirmed_removed',
        checked_url: sampleCases[0].source_url,
        checked_at: '2026-11-27T08:05:00.000Z',
      },
    ],
  };
  assert.equal(isCaseRemovedTransition(sampleCases[0], verifiedRemovedNext), true);
  assert.equal(isCaseRemovedTransition(verifiedRemovedNext, verifiedRemovedNext), false);

  const alert = classifyCaseTransitionAlert(sampleCases[0], verifiedRemovedNext, undefined, nowMs);
  assert.ok(alert);
  assert.equal(alert.kind, 'resolved');
});

test('buildCaseEvidencePrintReport compiles single-case and workspace forensic evidence reports', () => {
  const nowMs = new Date('2026-11-27T08:30:00.000Z').getTime();
  const caseWithEvidence: ProtectionCase = {
    ...sampleCases[0],
    evidence: [
      {
        id: 'ev-rep-1',
        title: 'Profile screenshot capture',
        category: 'screenshot',
        file_name: 'ig-impostor.png',
        reference_url: 'https://instagram.com/fake_studio_account',
        sha256_preview: '9f8e7d6c5b4a3210',
        has_encrypted_file: true,
        uploaded_by_role: 'customer',
        uploaded_by_email: 'sara@example.com',
        notes: 'Captured prior to takedown filing.',
        created_at: '2026-11-10T11:30:00.000Z',
      },
      {
        id: 'ev-rep-2',
        title: 'Copyright registration reference',
        category: 'ownership_proof',
        sha256_preview: '11223344aabbccdd',
        has_encrypted_file: false,
        uploaded_by_role: 'staff',
        uploaded_by_email: 'ops@fremove.com',
        created_at: '2026-11-10T12:00:00.000Z',
      },
    ],
  };

  const singleReport = buildCaseEvidencePrintReport(
    [caseWithEvidence],
    { name: 'Sara Kareem', email: 'sara@example.com' },
    nowMs
  );
  assert.equal(singleReport.isMultiCase, false);
  assert.equal(singleReport.totalCases, 1);
  assert.equal(singleReport.totalEvidenceItems, 2);
  assert.equal(singleReport.encryptedEvidenceCount, 1);
  assert.equal(singleReport.generatedAt, '2026-11-27T08:30:00.000Z');
  assert.equal(singleReport.sections[0].evidenceItems[0].fileName, 'ig-impostor.png');
  assert.equal(singleReport.sections[0].evidenceItems[0].encryptedVault, true);
  assert.equal(singleReport.sections[0].evidenceItems[1].encryptedVault, false);

  const dossier = buildCaseEvidencePrintReport(
    [caseWithEvidence, sampleCases[2]],
    { name: 'Sara Kareem', email: 'sara@example.com' },
    nowMs
  );
  assert.equal(dossier.isMultiCase, true);
  assert.equal(dossier.totalCases, 2);
  assert.equal(dossier.totalEvidenceItems, 2);
});

test('buildCaseActivityLogEntries & buildWorkspaceCaseActivityLog track status updates and admin actions cleanly', () => {
  const richCase: ProtectionCase = {
    ...sampleCases[0],
    evidence: [
      {
        id: 'ev-staff-1',
        title: 'Trademark registration verification',
        category: 'ownership_proof',
        file_name: 'trademark-cert.pdf',
        sha256_preview: 'aa11bb22cc33dd44',
        uploaded_by_role: 'staff',
        uploaded_by_email: 'ops@fremove.com',
        notes: 'Confirmed matching registrant.',
        created_at: '2026-11-10T11:00:00.000Z',
      },
      {
        id: 'ev-client-1',
        title: 'Client screenshot',
        category: 'screenshot',
        uploaded_by_role: 'customer',
        uploaded_by_email: 'sara@example.com',
        created_at: '2026-11-10T10:05:00.000Z',
      },
    ],
    activity: [
      {
        id: 'act-1',
        activity_type: 'submitted',
        message: 'Case opened by client.',
        visibility: 'customer',
        created_at: '2026-11-10T10:00:00.000Z',
      },
      {
        id: 'act-staff-only',
        activity_type: 'internal_note',
        message: 'Confidential analyst triage memo.',
        visibility: 'staff',
        created_at: '2026-11-10T10:30:00.000Z',
      },
      {
        id: 'act-2',
        activity_type: 'reviewing',
        message: 'Investigation started by specialist team.',
        visibility: 'customer',
        created_at: '2026-11-10T12:00:00.000Z',
      },
      {
        id: 'act-3',
        activity_type: 'watchlist_monitor',
        message: 'Automated URL watchlist monitoring enabled.',
        visibility: 'customer',
        created_at: '2026-11-10T13:00:00.000Z',
      },
    ],
    submissions: [
      {
        id: 'sub-1',
        platform: 'Instagram',
        submission_channel: 'platform_portal',
        status: 'under_review',
        external_reference: 'IG-99201',
        response_summary: 'Acknowledged by Meta Rights queue.',
        submitted_at: '2026-11-10T14:00:00.000Z',
      },
    ],
    verifications: [
      {
        id: 'ver-1',
        result: 'confirmed_removed',
        checked_url: 'https://instagram.com/fake_studio_account',
        notes: '[Watchlist sweep] HTTP 404 Not Found',
        checked_at: '2026-11-10T15:00:00.000Z',
      },
    ],
    messages: [
      {
        id: 'msg-staff-1',
        sender_role: 'staff',
        sender_email: 'ops@fremove.com',
        message: 'Filing submitted; tracking removal.',
        created_at: '2026-11-10T14:15:00.000Z',
      },
      {
        id: 'msg-client-1',
        sender_role: 'customer',
        sender_email: 'sara@example.com',
        message: 'Thank you!',
        created_at: '2026-11-10T14:30:00.000Z',
      },
    ],
  };

  const entries = buildCaseActivityLogEntries(richCase);
  assert.equal(entries.some((e) => e.description.includes('Confidential analyst triage memo')), false);
  assert.equal(entries.some((e) => e.description === 'Thank you!'), false);

  const summary = summarizeCaseActivityLog(entries);
  assert.equal(summary.statusUpdates, 2); // submitted, reviewing
  assert.equal(summary.adminActions, 5); // staff_evidence, watchlist_monitor, platform_response, staff_message, watchlist_sweep
  assert.equal(summary.total, 7);

  // Default newest-first ordering puts watchlist_sweep (15:00) first
  assert.equal(entries[0].eventType, 'watchlist_sweep');
  assert.equal(entries[0].actorRole, 'system');

  // Ascending order puts submitted (10:00) first
  const ascEntries = filterCaseActivityLogEntries(entries, { order: 'asc' });
  assert.equal(ascEntries[0].eventType, 'submitted');
  assert.equal(ascEntries[0].kind, 'status_update');

  // Filter by kind and query across workspace
  const workspaceLog = buildWorkspaceCaseActivityLog([richCase, sampleCases[1]], {
    kind: 'admin_action',
    query: 'IG-99201',
  });
  assert.equal(workspaceLog.length, 1);
  assert.equal(workspaceLog[0].eventType, 'platform_response');
  assert.equal(workspaceLog[0].caseNumber, richCase.case_number);

  const statusOnly = buildWorkspaceCaseActivityLog([richCase, sampleCases[1]], {
    caseId: richCase.id,
    kind: 'status_update',
  });
  assert.equal(statusOnly.length, 2);

  // Visual status chip classification checks
  assert.equal(resolveCaseActivityVisualStatus(ascEntries[0]), 'pending'); // submitted
  assert.equal(
    resolveCaseActivityVisualStatus(entries.find((e) => e.eventType === 'reviewing')!),
    'in_progress'
  );
  assert.equal(
    resolveCaseActivityVisualStatus(entries.find((e) => e.eventType === 'platform_response')!),
    'in_progress'
  );
  assert.equal(
    resolveCaseActivityVisualStatus(entries.find((e) => e.eventType === 'watchlist_sweep')!),
    'resolved'
  );
  assert.equal(
    resolveCaseActivityVisualStatus({
      eventType: 'rejected',
      statusTag: 'rejected',
      description: 'Case closed without approval.',
    }),
    'attention'
  );
});

test('validateEvidenceUploadFile, deriveDefaultEvidenceTitle, and pickDefaultActiveCaseForUpload validate PDFs/JPEGs/PNGs and select active cases', () => {
  const pdfOk = validateEvidenceUploadFile({
    name: 'ownership-cert.PDF',
    type: 'application/pdf',
    size: 256_000,
  });
  assert.deepEqual(pdfOk, {
    ok: true,
    kind: 'pdf',
    normalizedMime: 'application/pdf',
    extension: 'pdf',
  });

  const jpegOk = validateEvidenceUploadFile({
    name: 'capture.jpeg',
    type: '',
    size: 120_000,
  });
  assert.deepEqual(jpegOk, {
    ok: true,
    kind: 'image',
    normalizedMime: 'image/jpeg',
    extension: 'jpeg',
  });

  const pngOk = validateEvidenceUploadFile({
    name: 'proof.png',
    type: 'image/png',
    size: 512_000,
  });
  assert.deepEqual(pngOk, {
    ok: true,
    kind: 'image',
    normalizedMime: 'image/png',
    extension: 'png',
  });

  const mp4Ok = validateEvidenceUploadFile({
    name: 'deepfake-clip.mp4',
    type: 'video/mp4',
    size: 18 * 1024 * 1024,
  });
  assert.deepEqual(mp4Ok, {
    ok: true,
    kind: 'video',
    normalizedMime: 'video/mp4',
    extension: 'mp4',
  });

  const webmOk = validateEvidenceUploadFile({
    name: 'extortion-chat.webm',
    type: '',
    size: 4 * 1024 * 1024,
  });
  assert.deepEqual(webmOk, {
    ok: true,
    kind: 'video',
    normalizedMime: 'video/webm',
    extension: 'webm',
  });

  assert.deepEqual(
    validateEvidenceUploadFile({ name: 'script.exe', type: 'application/x-msdownload', size: 1000 }),
    { ok: false, reason: 'unsupported_type' }
  );

  assert.deepEqual(
    validateEvidenceUploadFile({ name: 'huge.mp4', type: 'video/mp4', size: MAX_EVIDENCE_FILE_BYTES + 1 }),
    { ok: false, reason: 'file_too_large' }
  );

  assert.equal(deriveDefaultEvidenceTitle('trademark_proof.pdf'), 'trademark_proof');
  assert.equal(deriveDefaultEvidenceTitle(''), 'Supporting evidence');

  const picked = pickDefaultActiveCaseForUpload(sampleCases);
  assert.ok(picked);
  assert.equal(picked.id, sampleCases[0].id);

  assert.equal(pickDefaultActiveCaseForUpload([sampleCases[2]]), null);
});

test('filterWorkspaceCases searches by case ID, title, raw status, and resolved status label', () => {
  const resolver = (status: string) =>
    ({
      reviewing: 'In review',
      needs_information: 'Needs your reply',
      resolved: 'Done',
    })[status] || status;

  assert.deepEqual(
    filterWorkspaceCases(sampleCases, {
      query: 'FR-2026-1038',
      statusLabelResolver: resolver,
    }).map((c) => c.id),
    ['case-2']
  );

  assert.deepEqual(
    filterWorkspaceCases(sampleCases, {
      query: 'Cloned e-commerce',
      statusLabelResolver: resolver,
    }).map((c) => c.id),
    ['case-2']
  );

  assert.deepEqual(
    filterWorkspaceCases(sampleCases, {
      query: 'Needs your reply',
      statusLabelResolver: resolver,
    }).map((c) => c.id),
    ['case-2']
  );

  assert.deepEqual(
    filterWorkspaceCases(sampleCases, {
      query: 'needs information',
      statusLabelResolver: resolver,
    }).map((c) => c.id),
    ['case-2']
  );

  assert.deepEqual(
    filterWorkspaceCases(sampleCases, {
      query: 'In review',
      statusLabelResolver: resolver,
    }).map((c) => c.id),
    ['case-1']
  );

  assert.deepEqual(
    filterWorkspaceCases(sampleCases, {
      query: 'Done',
      statusLabelResolver: resolver,
    }).map((c) => c.id),
    ['case-3']
  );
});

test('classifyAuditCategory and filterActivityEvents handle auth, RBAC denial, and administrative deletion audit_logs records', () => {
  assert.equal(classifyAuditCategory('user_authenticated', 'auth'), 'security_role');
  assert.equal(classifyAuditCategory('user_login_failed', 'auth'), 'security_role');
  assert.equal(classifyAuditCategory('user_signed_out', 'auth'), 'security_role');
  assert.equal(classifyAuditCategory('platform_permission_denied', 'platform_view'), 'security_role');
  assert.equal(classifyAuditCategory('case_deleted', 'case'), 'security_role');
  assert.equal(classifyAuditCategory('evidence_deleted', 'evidence'), 'security_role');
  assert.equal(classifyAuditCategory('staff_invitation_revoked', 'staff_invitation'), 'security_role');
  assert.equal(classifyAuditCategory('user_sessions_revoked', 'user'), 'security_role');

  const logs: AuditEventRecord[] = [
    {
      id: 'aud-101',
      actor: 'ops@fremove.com',
      actor_role: 'operations_admin',
      action: 'case_deleted',
      severity: 'critical',
      outcome: 'success',
      entity_type: 'case',
      entity_id: 'FR-2026-1099',
      organization_name: 'Client Workspace',
      ip_address: '198.51.100.42',
      details: { deleted_evidence_count: 2 },
      created_at: '2026-11-27T12:00:00.000Z',
    },
    {
      id: 'aud-102',
      actor: 'sara@example.com',
      actor_role: 'customer',
      action: 'user_login_failed',
      severity: 'warning',
      outcome: 'failure',
      entity_type: 'auth',
      entity_id: 'sara@example.com',
      organization_name: 'Sara Kareem',
      ip_address: '203.0.113.9',
      details: { reason: 'invalid_code' },
      created_at: '2026-11-27T12:01:00.000Z',
    },
  ];

  assert.equal(filterActivityEvents(logs, { query: '198.51.100.42', category: 'security_role' }).length, 1);
  assert.equal(filterActivityEvents(logs, { query: 'critical', category: 'all' })[0].id, 'aud-101');
  assert.equal(filterActivityEvents(logs, { query: 'failure', category: 'security_role' })[0].id, 'aud-102');
});

test('buildThirtyDayAuditSeries zero-fills 30 UTC days, buckets severities, excludes out-of-window events, and filters by category', () => {
  const nowMs = new Date('2026-11-27T18:00:00.000Z').getTime();
  const sampleAuditEvents: AuditEventRecord[] = [
    // Today (2026-11-27): 2 info + 1 warning (failed auth)
    {
      id: 'a-1',
      actor: 'ops@fremove.com',
      action: 'user_authenticated',
      entity_type: 'auth',
      entity_id: 'owner',
      organization_name: 'Full Remove Operations',
      details: {},
      created_at: '2026-11-27T09:15:00.000Z',
    },
    {
      id: 'a-2',
      actor: 'amina@fremove.com',
      action: 'case_status_updated',
      entity_type: 'case',
      entity_id: 'FR-2026-1041',
      organization_name: 'Sara Studio Protection',
      details: {},
      created_at: '2026-11-27T11:30:00.000Z',
    },
    {
      id: 'a-3',
      actor: 'unknown@example.com',
      action: 'user_login_failed',
      outcome: 'failure',
      entity_type: 'auth',
      entity_id: 'unknown@example.com',
      organization_name: 'Unknown',
      details: {},
      created_at: '2026-11-27T12:00:00.000Z',
    },
    // Peak day (2026-11-20): 3 events + 1 critical (case_deleted)
    {
      id: 'a-4',
      actor: 'ops@fremove.com',
      action: 'case_deleted',
      entity_type: 'case',
      entity_id: 'FR-2026-1009',
      organization_name: 'Demo Client',
      details: {},
      created_at: '2026-11-20T14:00:00.000Z',
    },
    {
      id: 'a-5',
      actor: 'ops@fremove.com',
      action: 'payment_review_approved',
      entity_type: 'payment',
      entity_id: 'pay-9',
      organization_name: 'Demo Client',
      details: {},
      created_at: '2026-11-20T15:00:00.000Z',
    },
    {
      id: 'a-6',
      actor: 'amina@fremove.com',
      action: 'case_submitted_to_platform',
      entity_type: 'case',
      entity_id: 'FR-2026-1041',
      organization_name: 'Sara Studio Protection',
      details: {},
      created_at: '2026-11-20T16:00:00.000Z',
    },
    {
      id: 'a-7',
      actor: 'amina@fremove.com',
      action: 'case_verification_added',
      entity_type: 'case',
      entity_id: 'FR-2026-1041',
      organization_name: 'Sara Studio Protection',
      details: {},
      created_at: '2026-11-20T17:00:00.000Z',
    },
    // Boundary earliest day inside 30-day window (2026-10-29)
    {
      id: 'a-8',
      actor: 'ops@fremove.com',
      action: 'platform_role_granted',
      entity_type: 'platform_role',
      entity_id: 'auditor@fremove.com',
      organization_name: 'Full Remove Operations',
      details: {},
      created_at: '2026-10-29T00:05:00.000Z',
    },
    // Out-of-window (31 days ago: 2026-10-28) -> must be excluded
    {
      id: 'a-old',
      actor: 'ops@fremove.com',
      action: 'user_authenticated',
      entity_type: 'auth',
      entity_id: 'owner',
      organization_name: 'Full Remove Operations',
      details: {},
      created_at: '2026-10-28T23:59:00.000Z',
    },
  ];

  const series = buildThirtyDayAuditSeries(sampleAuditEvents, { nowMs });
  assert.equal(series.days.length, 30);
  assert.equal(series.days[0].date, '2026-10-29');
  assert.equal(series.days[29].date, '2026-11-27');

  assert.equal(series.summary.totalEvents, 8);
  assert.equal(series.summary.activeDays, 3);
  assert.equal(series.summary.peakDay, '2026-11-20');
  assert.equal(series.summary.peakCount, 4);
  assert.equal(series.summary.infoCount, 5);
  assert.equal(series.summary.warningCount, 1);
  assert.equal(series.summary.criticalCount, 2); // case_deleted + platform_role_granted
  assert.equal(series.summary.deniedOrFailedCount, 1);
  assert.equal(series.summary.dailyAverage, 0.3);

  const peakBucket = series.days.find((d) => d.date === '2026-11-20')!;
  assert.deepEqual(peakBucket, {
    date: '2026-11-20',
    total: 4,
    info: 3,
    warning: 0,
    critical: 1,
    deniedOrFailed: 0,
  });

  // Zero-filled empty day check
  const emptyDay = series.days.find((d) => d.date === '2026-11-15')!;
  assert.equal(emptyDay.total, 0);

  // Category filter
  const authOnly = buildThirtyDayAuditSeries(sampleAuditEvents, { nowMs, category: 'auth' });
  assert.equal(authOnly.summary.totalEvents, 2);
  assert.equal(authOnly.summary.warningCount, 1);

  assert.equal(resolveAuditEventCategoryKey(sampleAuditEvents[7]), 'security_role');
  assert.equal(resolveAuditEventSeverity(sampleAuditEvents[3]), 'critical');
  assert.equal(computeAuditChartNiceMax(0), 4);
  assert.equal(computeAuditChartNiceMax(7), 8);
  assert.equal(computeAuditChartNiceMax(23), 25);

  const summaryCheck = summarizeAuditDailySeries(series.days, 30);
  assert.equal(summaryCheck.startDate, '2026-10-29');
  assert.equal(summaryCheck.endDate, '2026-11-27');
});

test('sanitizeAuditEntryForStaff and filterStaffAuditEntriesByActorOrAction filter real-time by username, display name, or action type', () => {
  const fullRecords: AuditEventRecord[] = [
    {
      id: 'aud-f1',
      actor: 'ops@fremove.com',
      actor_role: 'operations_admin',
      action: 'platform_role_granted',
      category: 'security_role',
      severity: 'critical',
      outcome: 'success',
      entity_type: 'platform_role',
      entity_id: 'tariq@fremove.com',
      organization_name: 'Full Remove Operations',
      ip_address: '198.51.100.12',
      user_agent: 'Mozilla/5.0',
      details: { secret_token: 'redacted' },
      created_at: '2026-11-26T10:00:00.000Z',
    },
    {
      id: 'aud-f2',
      actor: 'amina@fremove.com',
      actor_role: 'case_manager',
      action: 'case_submitted_to_platform',
      category: 'case_workflow',
      severity: 'info',
      outcome: 'success',
      entity_type: 'case',
      entity_id: 'FR-2026-1041',
      organization_name: 'Sara Studio Protection',
      details: {},
      created_at: '2026-11-26T12:00:00.000Z',
    },
    {
      id: 'aud-f3',
      actor: 'unknown@example.com',
      actor_role: 'anonymous',
      action: 'user_login_failed',
      category: 'auth',
      severity: 'warning',
      outcome: 'failure',
      entity_type: 'auth',
      entity_id: 'unknown@example.com',
      organization_name: 'External',
      details: {},
      created_at: '2026-11-25T08:00:00.000Z',
    },
  ];

  const sanitized = fullRecords.map((r) => sanitizeAuditEntryForStaff(r));
  assert.equal('ip_address' in sanitized[0], false);
  assert.equal('user_agent' in sanitized[0], false);
  assert.equal('details' in sanitized[0], false);

  const actorDisplayNames = {
    'ops@fremove.com': 'Dara Barzani',
    'amina@fremove.com': 'Amina Rashid',
  };

  // Empty query returns all
  assert.equal(
    filterStaffAuditEntriesByActorOrAction(sanitized, { query: '', actorDisplayNames }).length,
    3
  );

  // Filter by email local username
  const byLocalUser = filterStaffAuditEntriesByActorOrAction(sanitized, {
    query: 'amina',
    actorDisplayNames,
  });
  assert.deepEqual(
    byLocalUser.map((e) => e.id),
    ['aud-f2']
  );

  // Filter by staff display name
  const byDisplayName = filterStaffAuditEntriesByActorOrAction(sanitized, {
    query: 'Barzani',
    actorDisplayNames,
  });
  assert.deepEqual(
    byDisplayName.map((e) => e.id),
    ['aud-f1']
  );

  // Filter by raw snake_case action
  const byRawAction = filterStaffAuditEntriesByActorOrAction(sanitized, {
    query: 'user_login_failed',
    actorDisplayNames,
  });
  assert.deepEqual(
    byRawAction.map((e) => e.id),
    ['aud-f3']
  );

  // Filter by spaced/human-readable action phrase
  const bySpacedAction = filterStaffAuditEntriesByActorOrAction(sanitized, {
    query: 'submitted to platform',
    actorDisplayNames,
  });
  assert.deepEqual(
    bySpacedAction.map((e) => e.id),
    ['aud-f2']
  );

  // Combined category + username filter
  assert.equal(
    filterStaffAuditEntriesByActorOrAction(sanitized, {
      query: 'amina',
      category: 'auth',
      actorDisplayNames,
    }).length,
    0
  );
});

test('buildReappearanceAlertEmail escapes HTML payloads and strips header control characters', async () => {
  const { buildReappearanceAlertEmail } = await import('./caseLogic.ts');
  const payload = buildReappearanceAlertEmail({
    caseNumber: 'FR-2026-9999\r\nBcc: evil@attacker.com',
    title: 'Fake Account <script>alert(1)</script>',
    platform: 'Instagram',
    sourceUrl: 'https://instagram.com/fake-user?x=<img onerror=alert(1)>',
    previousStatus: 'resolved',
    diagnosticNote: 'HTTP 200 OK',
    checkedAt: '2026-11-28T12:00:00.000Z',
  });

  assert.equal(/[\r\n]/.test(payload.subject), false, 'subject must not contain CR/LF');
  assert.equal(payload.subject.includes('FR-2026-9999'), true);
  assert.equal(payload.html.includes('<script>'), false, 'HTML must escape script tags');
  assert.equal(payload.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  assert.equal(payload.text.includes('https://instagram.com/fake-user'), true);
});

test('resolveWatchlistAlertRecipients deduplicates and validates customer, assignee, and staff alert emails', async () => {
  const { resolveWatchlistAlertRecipients } = await import('./caseLogic.ts');

  const withConfigured = resolveWatchlistAlertRecipients({
    customerEmail: 'Sara@Client.com ',
    assignedTo: 'amina@fremove.com',
    configuredAlertEmails: 'sara@client.com, alerts@fremove.com, not-an-email, ops@fremove.com',
    fallbackStaffEmails: ['fallback@fremove.com'],
  });
  assert.deepEqual(withConfigured, [
    'sara@client.com',
    'amina@fremove.com',
    'alerts@fremove.com',
    'ops@fremove.com',
  ]);

  const withFallback = resolveWatchlistAlertRecipients({
    customerEmail: 'sara@client.com',
    assignedTo: '',
    configuredAlertEmails: '',
    fallbackStaffEmails: ['owner@fremove.com', 'sara@client.com', 'bad-email'],
  });
  assert.deepEqual(withFallback, ['sara@client.com', 'owner@fremove.com']);
});

test('extractLookupHostname normalizes public domains, handles ccSLDs, and blocks private/internal targets', async () => {
  const { extractLookupHostname } = await import('./caseLogic.ts');

  const std = extractLookupHostname('https://Shop.Fake-Brand.COM:8443/checkout?x=1');
  assert.equal(std.ok, true);
  assert.equal(std.hostname, 'shop.fake-brand.com');
  assert.equal(std.registrableDomain, 'fake-brand.com');

  const uk = extractLookupHostname('portal.impersonator.co.uk');
  assert.equal(uk.ok, true);
  assert.equal(uk.hostname, 'portal.impersonator.co.uk');
  assert.equal(uk.registrableDomain, 'impersonator.co.uk');

  for (const blocked of [
    'localhost',
    'http://127.0.0.1/admin',
    'http://169.254.169.254/latest/meta-data',
    'https://192.168.1.10',
    'service.internal',
    'printer.local',
    '1.1.1.1',
    '',
  ]) {
    assert.equal(extractLookupHostname(blocked).ok, false, `Expected ${blocked} to be rejected`);
  }
});

test('parseRdapDomainResponse and parseRdapIpResponse extract registrar, IANA ID, nameservers, ASN, and abuse contacts', async () => {
  const { parseRdapDomainResponse, parseRdapIpResponse } = await import('./caseLogic.ts');

  const domainParsed = parseRdapDomainResponse({
    status: ['clientTransferProhibited'],
    nameservers: [{ ldhName: 'NS1.CLOUDFLARE.COM.' }, { ldhName: 'ns2.cloudflare.com' }],
    links: [
      {
        rel: 'related',
        type: 'application/rdap+json',
        href: 'https://rdap.example-registrar.com/domain/fake-brand.com',
      },
    ],
    entities: [
      {
        roles: ['registrar'],
        publicIds: [{ type: 'IANA Registrar ID', identifier: '146' }],
        vcardArray: ['vcard', [['fn', {}, 'text', 'Example Registrar LLC']]],
        entities: [
          {
            roles: ['abuse'],
            vcardArray: [
              'vcard',
              [
                ['email', {}, 'text', 'ABUSE@Example-Registrar.com'],
                ['tel', {}, 'uri', 'tel:+1.4805058877'],
              ],
            ],
          },
        ],
      },
    ],
  });

  assert.equal(domainParsed.registrarName, 'Example Registrar LLC');
  assert.equal(domainParsed.registrarIanaId, '146');
  assert.equal(domainParsed.registrarAbuseEmail, 'abuse@example-registrar.com');
  assert.equal(domainParsed.registrarAbusePhone, '+1.4805058877');
  assert.deepEqual(domainParsed.nameservers, ['ns1.cloudflare.com', 'ns2.cloudflare.com']);
  assert.equal(domainParsed.relatedRdapUrl, 'https://rdap.example-registrar.com/domain/fake-brand.com');

  const ipParsed = parseRdapIpResponse({
    name: 'CLOUDFLARENET',
    country: 'us',
    arin_originas0_originautnums: [13335],
    entities: [
      {
        roles: ['abuse'],
        vcardArray: [
          'vcard',
          [
            ['fn', {}, 'text', 'Abuse'],
            ['org', {}, 'text', 'Cloudflare, Inc.'],
            ['email', {}, 'text', 'abuse@cloudflare.com'],
          ],
        ],
      },
    ],
  });

  assert.equal(ipParsed.ipAsn, 'AS13335');
  assert.equal(ipParsed.ipCountry, 'US');
  assert.equal(ipParsed.hostingAbuseEmail, 'abuse@cloudflare.com');
  assert.equal(ipParsed.ipOrg, 'Cloudflare, Inc. (CLOUDFLARENET)');
});

test('findRdapBaseUrlFromDnsBootstrap and findRdapBaseUrlFromIpBootstrap resolve authoritative IANA RDAP endpoints', async () => {
  const { findRdapBaseUrlFromDnsBootstrap, findRdapBaseUrlFromIpBootstrap } = await import('./caseLogic.ts');

  const dnsBootstrap = {
    services: [
      [['kg'], ['http://rdap.cctld.kg/']],
      [['com', 'net'], ['https://rdap.verisign.com/com/v1']],
      [['org'], ['https://rdap.publicinterestregistry.org/rdap/']],
    ],
  };

  assert.equal(
    findRdapBaseUrlFromDnsBootstrap('.COM', dnsBootstrap),
    'https://rdap.verisign.com/com/v1/'
  );
  assert.equal(
    findRdapBaseUrlFromDnsBootstrap('org', dnsBootstrap),
    'https://rdap.publicinterestregistry.org/rdap/'
  );
  assert.equal(findRdapBaseUrlFromDnsBootstrap('kg', dnsBootstrap), null);
  assert.equal(findRdapBaseUrlFromDnsBootstrap('invalidtld', dnsBootstrap), null);

  const ipBootstrap = {
    services: [
      [['104.0.0.0/8', '8.0.0.0/8'], ['https://rdap.arin.net/registry']],
      [['104.16.0.0/12'], ['https://rdap.custom-rir.example/rdap/']],
      [['185.0.0.0/8'], ['https://rdap.db.ripe.net/']],
    ],
  };

  assert.equal(
    findRdapBaseUrlFromIpBootstrap('104.16.133.229', ipBootstrap),
    'https://rdap.custom-rir.example/rdap/'
  );
  assert.equal(
    findRdapBaseUrlFromIpBootstrap('185.94.210.14', ipBootstrap),
    'https://rdap.db.ripe.net/'
  );
  assert.equal(findRdapBaseUrlFromIpBootstrap('999.1.1.1', ipBootstrap), null);
  assert.equal(findRdapBaseUrlFromIpBootstrap('2001:db8::1', ipBootstrap), null);
});

test('generateTakedownNoticePacket injects RDAP/DNS registrar, ASN, nameservers, and abuse contacts into notice', async () => {
  const sampleCase = {
    id: 'case-web-1',
    case_number: 'FR-2026-2001',
    customer_email: 'brand@example.com',
    customer_name: 'Brand Co',
    title: 'Fake brand storefront',
    platform: 'Website / Domain',
    source_url: 'https://fake-brand-login.com',
    complaint_type: 'impersonation' as const,
    description: 'Cloned site collecting customer credentials.',
    status: 'reviewing' as const,
    submitted_at: '2026-11-28T00:00:00.000Z',
    updated_at: '2026-11-28T00:00:00.000Z',
    evidence: [],
    activity: [],
    messages: [],
    submissions: [],
    verifications: [],
  };

  const packet = generateTakedownNoticePacket({
    caseItem: sampleCase,
    customerName: 'Brand Co',
    customerEmail: 'brand@example.com',
    targetChannel: 'registrar_whois',
    domainIntel: {
      ok: true,
      domain: 'fake-brand-login.com',
      registrableDomain: 'fake-brand-login.com',
      registrarName: 'Example Registrar LLC',
      registrarIanaId: '146',
      registrarAbuseEmail: 'abuse@example-registrar.com',
      registrarAbusePhone: '+1.4805058877',
      nameservers: ['ns1.cloudflare.com', 'ns2.cloudflare.com'],
      resolvedIps: ['104.21.10.2'],
      ipAsn: 'AS13335',
      ipOrg: 'Cloudflare, Inc.',
      ipCountry: 'US',
      hostingAbuseEmail: 'abuse@cloudflare.com',
      allAbuseEmails: ['abuse@example-registrar.com', 'abuse@cloudflare.com'],
      rdapSourceUrl: 'https://rdap.org/domain/fake-brand-login.com',
      ipRdapSourceUrl: 'https://rdap.org/ip/104.21.10.2',
      statusFlags: ['clientTransferProhibited'],
      checkedAt: '2026-11-28T12:00:00.000Z',
    },
  });

  assert.equal(packet.channelHint.includes('Example Registrar LLC'), true);
  assert.equal(packet.channelHint.includes('abuse@example-registrar.com'), true);
  assert.equal(packet.body.includes('1B. NETWORK & REGISTRAR INTELLIGENCE (RDAP / DNS)'), true);
  assert.equal(packet.body.includes('IANA #146'), true);
  assert.equal(packet.body.includes('AS13335'), true);
  assert.equal(packet.body.includes('abuse@cloudflare.com'), true);
  assert.equal(packet.body.includes('ns1.cloudflare.com, ns2.cloudflare.com'), true);
});

test('classifyPreviewFileKind supports video clips and validateKycUploadFile / normalizeKycStatus / sanitizeUploadFilename enforce KYC security rules', () => {
  assert.equal(classifyPreviewFileKind('video/mp4', 'deepfake.mp4'), 'video');
  assert.equal(classifyPreviewFileKind('', 'screenrec.MOV'), 'video');
  assert.equal(classifyPreviewFileKind('video/webm', 'clip.webm'), 'video');

  assert.deepEqual(
    validateKycUploadFile({ name: 'passport.pdf', type: 'application/pdf', size: 2_000_000 }, 'id_document'),
    {
      ok: true,
      kind: 'pdf',
      normalizedMime: 'application/pdf',
      extension: 'pdf',
    }
  );
  assert.deepEqual(
    validateKycUploadFile({ name: 'selfie.webp', type: 'image/webp', size: 500_000 }, 'face_photo'),
    {
      ok: true,
      kind: 'image',
      normalizedMime: 'image/webp',
      extension: 'webp',
    }
  );
  assert.deepEqual(
    validateKycUploadFile({ name: 'selfie.pdf', type: 'application/pdf', size: 500_000 }, 'face_photo'),
    { ok: false, reason: 'unsupported_type' }
  );
  assert.deepEqual(
    validateKycUploadFile({ name: 'too-big-id.jpg', type: 'image/jpeg', size: MAX_KYC_FILE_BYTES + 1 }, 'id_document'),
    { ok: false, reason: 'file_too_large' }
  );

  assert.equal(normalizeKycStatus('verified'), 'verified');
  assert.equal(normalizeKycStatus('REJECTED'), 'rejected');
  assert.equal(normalizeKycStatus('anything_else'), 'pending');

  assert.equal(sanitizeUploadFilename('../../evil/passport (scan).pdf'), 'passport__scan_.pdf');
  assert.equal(sanitizeUploadFilename('..', 'fallback.bin'), 'fallback.bin');
});

import {
  evaluateOtpVerificationAttempt,
  evaluateSecurityPosture,
  MAX_OTP_VERIFY_ATTEMPTS,
} from './caseLogic';

test('evaluateOtpVerificationAttempt tracks failed attempts and invalidates OTP on max threshold', () => {
  const now = 1_700_000_000_000;
  assert.deepEqual(
    evaluateOtpVerificationAttempt({ record: null, submittedCode: '123456', nowMs: now }),
    { outcome: 'missing_or_expired', shouldDeleteRecord: false }
  );

  assert.deepEqual(
    evaluateOtpVerificationAttempt({
      record: { code: '123456', expires_at: now - 1, failed_attempts: 0 },
      submittedCode: '123456',
      nowMs: now,
    }),
    { outcome: 'missing_or_expired', shouldDeleteRecord: true }
  );

  let failedCount = 0;
  for (let i = 1; i < MAX_OTP_VERIFY_ATTEMPTS; i += 1) {
    const step = evaluateOtpVerificationAttempt({
      record: { code: '123456', expires_at: now + 60_000, failed_attempts: failedCount },
      submittedCode: '000000',
      nowMs: now,
    });
    assert.equal(step.outcome, 'invalid_incremented');
    if (step.outcome === 'invalid_incremented') {
      assert.equal(step.failedAttempts, i);
      assert.equal(step.remainingAttempts, MAX_OTP_VERIFY_ATTEMPTS - i);
      failedCount = step.failedAttempts;
    }
  }

  const finalStep = evaluateOtpVerificationAttempt({
    record: { code: '123456', expires_at: now + 60_000, failed_attempts: failedCount },
    submittedCode: '000000',
    nowMs: now,
  });
  assert.deepEqual(finalStep, {
    outcome: 'locked_invalidated',
    failedAttempts: MAX_OTP_VERIFY_ATTEMPTS,
    shouldDeleteRecord: true,
  });

  assert.deepEqual(
    evaluateOtpVerificationAttempt({
      record: { code: '123456', expires_at: now + 60_000, failed_attempts: 2 },
      submittedCode: '123456',
      nowMs: now,
    }),
    { outcome: 'valid' }
  );
});

test('evaluateSecurityPosture flags dev code preview in production and clears when hardened', () => {
  const unhardenedProd = evaluateSecurityPosture({
    runtime: 'php-mysql',
    isProductionEnv: true,
    devLoginCodeEnabled: true,
    smtpConfigured: false,
    cronSecretConfigured: false,
    configLocalPresent: false,
  });
  assert.equal(unhardenedProd.needs_attention, true);
  assert.equal(unhardenedProd.critical_production_warning, true);
  assert.deepEqual(unhardenedProd.alerts, [
    'dev_login_code_active',
    'smtp_unconfigured',
    'cron_secret_missing',
  ]);

  const hardenedProd = evaluateSecurityPosture({
    runtime: 'php-mysql',
    isProductionEnv: true,
    devLoginCodeEnabled: false,
    smtpConfigured: true,
    cronSecretConfigured: true,
    configLocalPresent: true,
  });
  assert.equal(hardenedProd.needs_attention, false);
  assert.equal(hardenedProd.critical_production_warning, false);
  assert.deepEqual(hardenedProd.alerts, []);

  const authFailedPosture = evaluateSecurityPosture({
    runtime: 'node',
    isProductionEnv: false,
    devLoginCodeEnabled: true,
    smtpConfigured: true,
    smtpAuthFailed: true,
    cronSecretConfigured: true,
  });
  assert.equal(authFailedPosture.smtp_auth_failed, true);
  assert.deepEqual(authFailedPosture.alerts, ['dev_login_code_active', 'smtp_auth_failed']);
});

import {
  evaluateHealthPollResult,
  isProtectedPortalPath,
} from './caseLogic';

test('isProtectedPortalPath and evaluateHealthPollResult accurately detect connection & session loss', () => {
  assert.equal(isProtectedPortalPath('/workspace'), true);
  assert.equal(isProtectedPortalPath('/staff'), true);
  assert.equal(isProtectedPortalPath('/platform-ops'), true);
  assert.equal(isProtectedPortalPath('/'), false);
  assert.equal(isProtectedPortalPath('/login'), false);
  assert.equal(isProtectedPortalPath('/verify'), false);

  // 1. Public unauthenticated landing page -> no session loss warning
  assert.deepEqual(
    evaluateHealthPollResult({
      fetchSucceeded: true,
      httpStatus: 200,
      payload: { ok: true, status: 'healthy', server_time: '2026-11-30T19:00:00Z', session_valid: false, session_status: 'none' },
      navigatorOnline: true,
      hasLocalToken: false,
      hadActiveSession: false,
      isProtectedRoute: false,
    }),
    {
      networkState: 'online',
      sessionState: 'none',
      serverTime: '2026-11-30T19:00:00Z',
      nextHadActiveSession: false,
      sessionLost: false,
      shouldClearToken: false,
    }
  );

  // 2. Network disconnect while navigator.onLine is true -> server_unreachable, does not wipe session
  assert.deepEqual(
    evaluateHealthPollResult({
      fetchSucceeded: false,
      navigatorOnline: true,
      hasLocalToken: true,
      hadActiveSession: true,
      isProtectedRoute: true,
    }),
    {
      networkState: 'server_unreachable',
      sessionState: 'unknown',
      serverTime: null,
      nextHadActiveSession: true,
      sessionLost: false,
      shouldClearToken: false,
    }
  );

  // 3. Browser offline -> offline
  assert.equal(
    evaluateHealthPollResult({
      fetchSucceeded: false,
      navigatorOnline: false,
      hasLocalToken: true,
      hadActiveSession: true,
      isProtectedRoute: true,
    }).networkState,
    'offline'
  );

  // 4. Protected route with expired/invalid session -> clears token & flags sessionLost
  assert.deepEqual(
    evaluateHealthPollResult({
      fetchSucceeded: true,
      httpStatus: 200,
      payload: { ok: true, status: 'healthy', server_time: '2026-11-30T19:05:00Z', session_valid: false, session_status: 'expired' },
      navigatorOnline: true,
      hasLocalToken: true,
      hadActiveSession: true,
      isProtectedRoute: true,
    }),
    {
      networkState: 'online',
      sessionState: 'expired',
      serverTime: '2026-11-30T19:05:00Z',
      nextHadActiveSession: true,
      sessionLost: true,
      shouldClearToken: true,
    }
  );

  // 5. Public landing page with leftover expired token from past visit -> silently clears token without nagging
  assert.deepEqual(
    evaluateHealthPollResult({
      fetchSucceeded: true,
      httpStatus: 200,
      payload: { ok: true, status: 'healthy', server_time: '2026-11-30T19:06:00Z', session_valid: false, session_status: 'expired' },
      navigatorOnline: true,
      hasLocalToken: true,
      hadActiveSession: false,
      isProtectedRoute: false,
    }),
    {
      networkState: 'online',
      sessionState: 'expired',
      serverTime: '2026-11-30T19:06:00Z',
      nextHadActiveSession: false,
      sessionLost: false,
      shouldClearToken: true,
    }
  );
});

test('resolveServicePackageForCase, evaluateCaseWorkflowPipeline, checkStaffProcessingPaymentGate, and finish_process enforce submit -> pay -> process -> finish workflow', () => {
  // 1. Auto-resolving package from complaint type or explicit selection
  assert.equal(resolveServicePackageForCase(undefined, 'deepfake').code, 'deepfake_video');
  assert.equal(resolveServicePackageForCase(undefined, 'impersonation').code, 'impostor_account');
  assert.equal(resolveServicePackageForCase('fake_website', 'impersonation').code, 'fake_website');

  // 2. Unpaid submitted case -> step 2 active, step 3 locked, staff processing blocked
  const unpaidCase = {
    id: 'case-wf-1',
    case_number: 'FR-2026-2001',
    status: 'submitted' as const,
    service_code: 'fake_website',
  };
  const unpaidInvoice = [
    {
      id: 'inv-wf-1',
      invoice_number: 'INV-2026-2001',
      case_id: 'case-wf-1',
      service_code: 'fake_website',
      service_name: 'Fake Website & Brand Impersonation Removal',
      amount_usd: 1500,
      status: 'unpaid' as const,
      created_at: '2026-12-01T00:00:00.000Z',
    },
  ];
  const unpaidPipeline = evaluateCaseWorkflowPipeline(unpaidCase, unpaidInvoice, []);
  assert.equal(unpaidPipeline.paymentCleared, false);
  assert.equal(unpaidPipeline.activeStep, 2);
  assert.equal(unpaidPipeline.stages[0].state, 'completed');
  assert.equal(unpaidPipeline.stages[1].state, 'current');
  assert.equal(unpaidPipeline.stages[2].state, 'locked');
  assert.equal(unpaidPipeline.stages[3].state, 'upcoming');

  const gateBlocked = checkStaffProcessingPaymentGate(unpaidCase, 'start_review', unpaidInvoice, [], 'action');
  assert.equal(gateBlocked.allowed, false);
  assert.equal(gateBlocked.code, 'PAYMENT_REQUIRED');
  assert.match(gateBlocked.error || '', /INV-2026-2001/);

  // Non-processing actions (assign, request_information, reject) stay permitted while unpaid
  assert.equal(checkStaffProcessingPaymentGate(unpaidCase, 'assign', unpaidInvoice, [], 'action').allowed, true);
  assert.equal(checkStaffProcessingPaymentGate(unpaidCase, 'reject', unpaidInvoice, [], 'action').allowed, true);

  // 3. Paid / approved deposit unlocks staff processing
  const paidInvoice = [{ ...unpaidInvoice[0], status: 'paid' as const }];
  const paidPayments = [{ invoice_id: 'inv-wf-1', amount_usd: 1500, status: 'approved' as const }];
  const readyPipeline = evaluateCaseWorkflowPipeline(unpaidCase, paidInvoice, paidPayments);
  assert.equal(readyPipeline.paymentCleared, true);
  assert.equal(readyPipeline.activeStep, 3);
  assert.equal(readyPipeline.stages[1].state, 'completed');
  assert.equal(readyPipeline.stages[2].state, 'ready');
  assert.equal(checkStaffProcessingPaymentGate(unpaidCase, 'start_review', paidInvoice, paidPayments, 'action').allowed, true);

  // 4. Processing -> finish_process transitions cleanly to resolved (step 4)
  assert.equal(applyCaseTransition('reviewing', 'finish_process'), 'resolved');
  assert.equal(applyCaseTransition('approved', 'finish_process'), 'resolved');
  assert.equal(applyCaseTransition('submitted_to_platform', 'finish_process'), 'resolved');
  assert.equal(applyCaseTransition('action_taken', 'finish_process'), 'resolved');
  assert.equal(applyCaseTransition('submitted', 'finish_process'), null);

  const finishedPipeline = evaluateCaseWorkflowPipeline(
    { ...unpaidCase, status: 'resolved' },
    paidInvoice,
    paidPayments
  );
  assert.equal(finishedPipeline.isFinished, true);
  assert.equal(finishedPipeline.activeStep, 4);
  assert.equal(finishedPipeline.stages[2].state, 'completed');
  assert.equal(finishedPipeline.stages[3].state, 'completed');
});

test('sanitizeConfigValue, resolveSmtpTransportPlan, evaluateOtpStartDelivery, and parseApiJsonResponse handle SMTP/proxy failures safely', () => {
  // 1. Placeholder config sanitization
  assert.equal(isPlaceholderConfigValue(''), true);
  assert.equal(isPlaceholderConfigValue('Secret value'), true);
  assert.equal(isPlaceholderConfigValue('my_smtp_host'), true);
  assert.equal(isPlaceholderConfigValue('<SMTP_HOST>'), true);
  assert.equal(isPlaceholderConfigValue('smtp.example.com'), true);
  assert.equal(isPlaceholderConfigValue('smtp.gmail.com'), false);
  assert.equal(sanitizeConfigValue('Secret value'), '');
  assert.equal(sanitizeConfigValue('  "smtp.gmail.com"  '), 'smtp.gmail.com');
  assert.equal(sanitizeConfigValue("'Secret value'"), '');
  assert.deepEqual(
    resolveSmtpPassCandidates('smtp.gmail.com', '"abcd efgh ijkl mnop"'),
    ['abcdefghijklmnop', 'abcd efgh ijkl mnop']
  );
  assert.deepEqual(
    resolveSmtpPassCandidates('smtp.gmail.com', 'abcd-efgh-ijkl-mnop'),
    ['abcdefghijklmnop', 'abcd-efgh-ijkl-mnop']
  );
  assert.deepEqual(
    resolveSmtpPassCandidates('smtp.hostinger.com', '"MyPass 1234"'),
    ['MyPass 1234']
  );
  assert.equal(normalizeSmtpAuthUser('"Full Remove <fullremove2026@gmail.com>"'), 'fullremove2026@gmail.com');
  assert.equal(classifySmtpError(Object.assign(new Error('Invalid login: 535 5.7.8 Authentication failed.'), { code: 'EAUTH', responseCode: 535 })).isAuthFailure, true);
  assert.equal(classifySmtpError(Object.assign(new Error('connect ETIMEDOUT'), { code: 'ETIMEDOUT' })).code, 'ECONN');

  // 2. SMTP transport plan handles 465->587 fallback and forces STARTTLS (secure:false) on 587
  assert.deepEqual(resolveSmtpTransportPlan({ port: 465, secure: 'true' }), [
    { port: 465, secure: true },
    { port: 587, secure: false },
  ]);
  assert.deepEqual(resolveSmtpTransportPlan({ port: 587, secure: 'true' }), [
    { port: 587, secure: false },
  ]);

  // 3. OTP delivery evaluation respects strict production lockdown vs local preview fallback
  assert.deepEqual(
    evaluateOtpStartDelivery({
      smtpConfigured: true,
      smtpSent: true,
      allowDevLoginCode: false,
      isProductionEnv: true,
    }),
    {
      httpStatus: 200,
      ok: true,
      delivery: 'email',
      exposeDevCode: false,
      fallbackUsed: false,
      auditAction: 'otp_login_requested',
    }
  );

  // Non-production dev mode falls back to on-screen one-time code when SMTP fails
  const previewFallback = evaluateOtpStartDelivery({
    smtpConfigured: true,
    smtpSent: false,
    allowDevLoginCode: true,
    isProductionEnv: false,
  });
  assert.equal(previewFallback.httpStatus, 200);
  assert.equal(previewFallback.ok, true);
  assert.equal(previewFallback.delivery, 'preview');
  assert.equal(previewFallback.exposeDevCode, true);
  assert.equal(previewFallback.fallbackUsed, true);
  assert.equal(previewFallback.auditAction, 'otp_delivery_fallback');

  // Production with ALLOW_DEV_LOGIN_CODE=false never exposes dev_code and returns 503 (never 502)
  const lockedFailure = evaluateOtpStartDelivery({
    smtpConfigured: true,
    smtpSent: false,
    allowDevLoginCode: false,
    isProductionEnv: true,
  });
  assert.equal(lockedFailure.httpStatus, 503);
  assert.equal(lockedFailure.ok, false);
  assert.equal(lockedFailure.exposeDevCode, false);
  assert.equal(lockedFailure.auditAction, 'otp_delivery_failed');

  // 4. Safe JSON response parsing handles proxy HTML pages cleanly
  const htmlProxyRes = parseApiJsonResponse(
    '<html><body>502 Bad Gateway</body></html>',
    502,
    'Could not send login code.'
  );
  assert.equal(htmlProxyRes.parsed, false);
  assert.equal(htmlProxyRes.data, null);
  assert.equal(htmlProxyRes.errorMessage, 'Could not send login code. (HTTP 502)');

  const jsonErrorRes = parseApiJsonResponse<{ ok: boolean; error: string }>(
    '{"ok":false,"error":"Account suspended."}',
    403,
    'Could not send login code.'
  );
  assert.equal(jsonErrorRes.parsed, true);
  assert.equal(jsonErrorRes.data?.error, 'Account suspended.');
  assert.equal(jsonErrorRes.errorMessage, 'Account suspended.');
});

test('isCoreAdminEmail, resolveDefaultAccountRoleForEmail, and resolvePostLoginRoute grant Core Admin access exclusively to fullremove2026@gmail.com', () => {
  assert.equal(isCoreAdminEmail('fullremove2026@gmail.com'), true);
  assert.equal(isCoreAdminEmail('  FullRemove2026@Gmail.com '), true);
  assert.equal(isCoreAdminEmail('ops@fremove.com'), false);
  assert.equal(isCoreAdminEmail('sara@example.com'), false);
  assert.ok(CORE_ADMIN_EMAILS.includes('fullremove2026@gmail.com'));

  assert.equal(resolveDefaultAccountRoleForEmail('fullremove2026@gmail.com'), 'owner');
  assert.equal(resolveDefaultAccountRoleForEmail('fullremove2026@gmail.com', 'customer'), 'owner');
  assert.equal(resolveDefaultAccountRoleForEmail('new.analyst@fremove.com'), 'admin');
  assert.equal(resolveDefaultAccountRoleForEmail('amina@fremove.com', 'analyst'), 'analyst');
  assert.equal(resolveDefaultAccountRoleForEmail('client@example.com'), 'customer');

  assert.equal(resolvePostLoginRoute('owner'), '/platform-ops');
  assert.equal(resolvePostLoginRoute('owner', '/staff'), '/staff');
  assert.equal(resolvePostLoginRoute('analyst'), '/staff');
  assert.equal(resolvePostLoginRoute('customer'), '/workspace');
});

test('resolveClientPortalStage enforces Stage 2 -> Stage 3 -> Stage 4 lock -> Stage 5 unlock and allows team bypass', () => {
  assert.equal(normalizeGuidedPaymentMethod('zaincash'), 'zaincash');
  assert.equal(normalizeGuidedPaymentMethod('qicard'), 'qicard');
  assert.equal(normalizeGuidedPaymentMethod('fib'), 'fib');
  assert.equal(normalizeGuidedPaymentMethod('card_transfer'), 'card_transfer');
  assert.equal(normalizeGuidedPaymentMethod('unknown_method'), 'bank_transfer');

  // Stage 2: brand-new customer with 0 cases -> isolated New Request stage, workspace locked
  const stage2 = resolveClientPortalStage({
    userRole: 'customer',
    cases: [],
    invoices: [],
    payments: [],
  });
  assert.equal(stage2.stage, 'new_request');
  assert.equal(stage2.isCustomerGuided, true);
  assert.equal(stage2.workspaceLocked, true);
  assert.equal(stage2.timelineStep, 2);

  // Stage 3: customer submitted first case, unpaid invoice, no payment proof yet
  const submittedCase: ProtectionCase = {
    ...sampleCases[0],
    id: 'case-guided-1',
    case_number: 'FR-2026-2001',
    status: 'submitted',
    submitted_at: '2026-12-01T10:00:00.000Z',
  };
  const unpaidInv: InvoiceRecord = {
    id: 'inv-guided-1',
    invoice_number: 'INV-2026-2001',
    case_id: 'case-guided-1',
    case_number: 'FR-2026-2001',
    customer_email: 'client@example.com',
    service_code: 'impostor_account',
    service_name: 'Fake Account & Impersonation Removal',
    amount_usd: 180,
    status: 'unpaid',
    created_at: '2026-12-01T10:00:00.000Z',
  };
  const stage3 = resolveClientPortalStage({
    userRole: 'customer',
    cases: [submittedCase],
    invoices: [unpaidInv],
    payments: [],
  });
  assert.equal(stage3.stage, 'payment');
  assert.equal(stage3.workspaceLocked, true);
  assert.equal(stage3.timelineStep, 3);
  assert.equal(stage3.activeInvoice?.id, 'inv-guided-1');

  // Stage 4: payment submitted and awaiting Core Admin approval -> workspace MUST stay locked
  const pendingInv: InvoiceRecord = { ...unpaidInv, status: 'pending_review' };
  const pendingPay: PaymentSubmission = {
    id: 'pay-guided-1',
    invoice_id: 'inv-guided-1',
    invoice_number: 'INV-2026-2001',
    customer_email: 'client@example.com',
    method: 'zaincash',
    reference: 'ZC-991022',
    amount_usd: 180,
    status: 'pending_review',
    submitted_at: '2026-12-01T10:05:00.000Z',
  };
  const stage4 = resolveClientPortalStage({
    userRole: 'customer',
    cases: [submittedCase],
    invoices: [pendingInv],
    payments: [pendingPay],
  });
  assert.equal(stage4.stage, 'payment_approval');
  assert.equal(stage4.workspaceLocked, true);
  assert.equal(stage4.timelineStep, 4);
  assert.equal(stage4.pendingPayment?.id, 'pay-guided-1');

  // Edge case: if Core Admin rejects payment proof, client returns cleanly to Stage 3 with rejection note
  const rejectedPay: PaymentSubmission = {
    ...pendingPay,
    status: 'rejected',
    admin_note: 'Receipt reference did not match transfer ledger.',
  };
  const rejectedBackToPayment = resolveClientPortalStage({
    userRole: 'customer',
    cases: [submittedCase],
    invoices: [unpaidInv],
    payments: [rejectedPay],
  });
  assert.equal(rejectedBackToPayment.stage, 'payment');
  assert.equal(rejectedBackToPayment.workspaceLocked, true);
  assert.equal(
    rejectedBackToPayment.rejectedPayment?.admin_note,
    'Receipt reference did not match transfer ledger.'
  );

  // Stage 5: once Core Admin approves payment, workspace + monitoring unlock completely
  const paidInv: InvoiceRecord = { ...unpaidInv, status: 'paid' };
  const approvedPay: PaymentSubmission = {
    ...pendingPay,
    status: 'approved',
    reviewed_by: 'fullremove2026@gmail.com',
    reviewed_at: '2026-12-01T10:15:00.000Z',
  };
  const stage5 = resolveClientPortalStage({
    userRole: 'customer',
    cases: [submittedCase],
    invoices: [paidInv],
    payments: [approvedPay],
  });
  assert.equal(stage5.stage, 'workspace_unlocked');
  assert.equal(stage5.workspaceLocked, false);
  assert.equal(stage5.timelineStep, 5);
  assert.equal(stage5.approvedCaseCount, 1);

  // Opening a second unpaid case later keeps already-unlocked workspace accessible
  const secondCase: ProtectionCase = {
    ...submittedCase,
    id: 'case-guided-2',
    case_number: 'FR-2026-2002',
    submitted_at: '2026-12-02T10:00:00.000Z',
  };
  const secondUnpaidInv: InvoiceRecord = {
    ...unpaidInv,
    id: 'inv-guided-2',
    invoice_number: 'INV-2026-2002',
    case_id: 'case-guided-2',
    case_number: 'FR-2026-2002',
    created_at: '2026-12-02T10:00:00.000Z',
  };
  const multiCaseUnlocked = resolveClientPortalStage({
    userRole: 'customer',
    cases: [submittedCase, secondCase],
    invoices: [paidInv, secondUnpaidInv],
    payments: [approvedPay],
  });
  assert.equal(multiCaseUnlocked.stage, 'workspace_unlocked');
  assert.equal(multiCaseUnlocked.workspaceLocked, false);

  // Core Admin / Staff inspecting /workspace always bypass client lock
  const ownerBypass = resolveClientPortalStage({
    userRole: 'owner',
    cases: [],
    invoices: [],
    payments: [],
  });
  assert.equal(ownerBypass.stage, 'workspace_unlocked');
  assert.equal(ownerBypass.isCustomerGuided, false);
  assert.equal(ownerBypass.workspaceLocked, false);
});

test('Stage 2 authorization validation, Stage 3 receipt file validation, and deposit/installment allocations work accurately', () => {
  const deniedAuth = validateCaseAuthorizationInput({ accepted: false, signerName: 'Ali' });
  assert.equal(deniedAuth.ok, false);

  const okAuth = validateCaseAuthorizationInput({ accepted: true, signerName: '  Sara Kareem <tag> ' });
  assert.equal(okAuth.ok, true);
  if (okAuth.ok) {
    assert.equal(okAuth.signerName, 'Sara Kareem  tag');
  }

  // Receipt validation
  assert.equal(
    validateGuidedReceiptFile({ name: 'zaincash.png', type: 'image/png', size: 12000 }).ok,
    true
  );
  assert.equal(
    validateGuidedReceiptFile({ name: 'transfer.webp', type: 'image/webp', size: 8000 }).ok,
    true
  );
  assert.equal(
    validateGuidedReceiptFile({ name: 'fib-receipt.pdf', type: 'application/pdf', size: 2048 }).ok,
    true
  );
  assert.deepEqual(
    validateGuidedReceiptFile({ name: 'payload.exe', type: 'application/x-msdownload', size: 1024 }),
    { ok: false, reason: 'unsupported_type' }
  );
  assert.deepEqual(
    validateGuidedReceiptFile({ name: 'huge.png', type: 'image/png', size: MAX_RECEIPT_FILE_BYTES + 1 }),
    { ok: false, reason: 'file_too_large' }
  );
  assert.deepEqual(
    validateGuidedReceiptFile({ name: 'empty.png', type: 'image/png', size: 0 }),
    { ok: false, reason: 'empty_file' }
  );

  // Payment allocations: full, 50% deposit, 30% deposit, 3-part installment, and active pay link
  const full = computeGuidedPaymentAllocation({ remainingUsd: 300, plan: 'full' });
  assert.equal(full.paymentType, 'full');
  assert.equal(full.amountUsd, 300);
  assert.equal(full.remainingAfterUsd, 0);

  const dep50 = computeGuidedPaymentAllocation({ remainingUsd: 300, plan: 'deposit_50' });
  assert.equal(dep50.paymentType, 'deposit');
  assert.equal(dep50.amountUsd, 150);
  assert.equal(dep50.remainingAfterUsd, 150);

  const dep30 = computeGuidedPaymentAllocation({ remainingUsd: 250, plan: 'deposit_30' });
  assert.equal(dep30.paymentType, 'deposit');
  assert.equal(dep30.amountUsd, 75);
  assert.equal(dep30.remainingAfterUsd, 175);

  const inst3 = computeGuidedPaymentAllocation({ remainingUsd: 300, plan: 'installment_3' });
  assert.equal(inst3.paymentType, 'installment');
  assert.equal(inst3.amountUsd, 100);
  assert.equal(inst3.installmentNumber, 1);
  assert.equal(inst3.installmentTotal, 3);
  assert.equal(inst3.remainingAfterUsd, 200);

  const payLink = computeGuidedPaymentAllocation({
    remainingUsd: 300,
    plan: 'pay_link',
    activePayLink: {
      id: 'pl-123',
      amount_usd: 90,
      payment_type: 'deposit',
    },
  });
  assert.equal(payLink.paymentType, 'deposit');
  assert.equal(payLink.amountUsd, 90);
  assert.equal(payLink.paymentLinkId, 'pl-123');
  assert.equal(payLink.remainingAfterUsd, 210);

  // Approving a deposit unlocks Stage 5 workspace immediately even when invoice still has unpaid remainder
  const depCase: ProtectionCase = {
    ...sampleCases[0],
    id: 'case-dep-1',
    case_number: 'FR-2026-3001',
    status: 'submitted',
    authorization_accepted: true,
    authorization_accepted_at: '2026-12-02T10:00:00.000Z',
  };
  const partialInv: InvoiceRecord = {
    id: 'inv-dep-1',
    invoice_number: 'INV-2026-3001',
    case_id: 'case-dep-1',
    case_number: 'FR-2026-3001',
    customer_email: 'client@example.com',
    service_code: 'deepfake_video',
    service_name: 'Deepfake Takedown',
    amount_usd: 300,
    status: 'unpaid',
    created_at: '2026-12-02T10:00:00.000Z',
  };
  const approvedDepositPay: PaymentSubmission = {
    id: 'pay-dep-1',
    invoice_id: 'inv-dep-1',
    invoice_number: 'INV-2026-3001',
    customer_email: 'client@example.com',
    method: 'zaincash',
    reference: 'ZC-DEP-150',
    amount_usd: 150,
    payment_type: 'deposit',
    status: 'approved',
    has_encrypted_receipt: true,
    receipt_file_name: 'zaincash-receipt.png',
    submitted_at: '2026-12-02T10:05:00.000Z',
  };
  const unlockedAfterDeposit = resolveClientPortalStage({
    userRole: 'customer',
    cases: [depCase],
    invoices: [partialInv],
    payments: [approvedDepositPay],
  });
  assert.equal(unlockedAfterDeposit.stage, 'workspace_unlocked');
  assert.equal(unlockedAfterDeposit.workspaceLocked, false);
  assert.equal(unlockedAfterDeposit.approvedCaseCount, 1);
});

test('Core Admin recipient resolver, public URL sanitizer, and transactional email builders protect against XSS & header injection', () => {
  // Always includes both Core Admin mailboxes plus deduplicated ALERT_STAFF_EMAILS
  const admins = resolveCoreAdminAlertRecipients('ops@fremove.com, fullremove2026@gmail.com, invalid-email, sec@example.com');
  assert.deepEqual(admins, [
    'fullremove2026@gmail.com',
    'contact@fremove.com',
    'ops@fremove.com',
    'sec@example.com',
  ]);
  assert.ok(ADMIN_OPERATIONAL_ALERT_EMAILS.includes('contact@fremove.com'));

  // URL sanitization blocks javascript: / malformed URLs
  assert.equal(normalizePublicAppBaseUrl('https://fremove.com/'), 'https://fremove.com');
  assert.equal(normalizePublicAppBaseUrl('http://localhost:3000/workspace'), 'http://localhost:3000');
  assert.equal(normalizePublicAppBaseUrl('javascript:alert(1)'), 'https://fremove.com');
  assert.equal(normalizePublicAppBaseUrl('https://fremove.com\r\nBcc: evil@x.com'), 'https://fremove.com');

  // Admin alert: new case submitted with HTML/CRLF payloads escaped cleanly
  const newCaseMail = buildAdminNewCaseAlertEmail({
    caseNumber: 'FR-2026-4010\r\nBcc: attacker@x.com',
    title: '<script>alert(1)</script> Impostor Account',
    customerName: 'Zaid Hassan',
    customerEmail: 'zaid@example.com',
    platform: 'Instagram',
    complaintType: 'impersonation',
    sourceUrl: 'https://instagram.com/fake-zaid',
    serviceName: 'Impostor Account Removal',
    invoiceNumber: 'INV-2026-4010',
    amountUsd: 150,
    signerName: 'Zaid Hassan',
    hasInitialProof: true,
    appBaseUrl: 'https://fremove.com',
  });
  assert.ok(!newCaseMail.subject.includes('\r') && !newCaseMail.subject.includes('\n'));
  assert.ok(newCaseMail.html.includes('https://fremove.com/platform-ops'));
  assert.ok(newCaseMail.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!newCaseMail.html.includes('<script>'));
  assert.ok(newCaseMail.html.includes('AES-256-GCM encrypted in Vault'));

  // Admin alert: pending payment proof
  const pendingPayMail = buildAdminPendingPaymentAlertEmail({
    paymentId: 'pay-9001',
    invoiceNumber: 'INV-2026-4010',
    caseNumber: 'FR-2026-4010',
    customerEmail: 'zaid@example.com',
    method: 'zaincash',
    paymentType: 'deposit',
    reference: 'ZC-88412',
    amountUsd: 75,
    hasEncryptedReceipt: true,
    receiptFileName: 'receipt.pdf',
    appBaseUrl: 'https://fremove.com',
  });
  assert.ok(pendingPayMail.subject.includes('INV-2026-4010'));
  assert.ok(pendingPayMail.subject.includes('$75.00 USD'));
  assert.ok(pendingPayMail.html.includes('https://fremove.com/platform-ops'));
  assert.ok(pendingPayMail.html.includes('receipt.pdf'));

  // Client decision: Approved
  const approvedMail = buildClientPaymentDecisionEmail({
    decision: 'approved',
    invoiceNumber: 'INV-2026-4010',
    caseNumber: 'FR-2026-4010',
    reference: 'ZC-88412',
    method: 'zaincash',
    amountUsd: 75,
    remainingBalanceUsd: 75,
    paymentType: 'deposit',
    appBaseUrl: 'https://fremove.com',
  });
  assert.ok(approvedMail.html.includes('Your workspace is unlocked—track your case live'));
  assert.ok(approvedMail.html.includes('$75.00 USD remaining on your payment plan'));
  assert.ok(approvedMail.html.includes('https://fremove.com/workspace'));

  // Client decision: Rejected with reason + Stage 3 link
  const rejectedMail = buildClientPaymentDecisionEmail({
    decision: 'rejected',
    invoiceNumber: 'INV-2026-4010',
    reference: 'ZC-88412',
    method: 'zaincash',
    amountUsd: 75,
    adminNote: 'Receipt cropped out transaction ID. Upload full screenshot.',
    appBaseUrl: 'https://fremove.com',
  });
  assert.ok(rejectedMail.html.includes('Receipt cropped out transaction ID. Upload full screenshot.'));
  assert.ok(rejectedMail.html.includes('https://fremove.com/workspace?stage=payment'));

  // Client staff reply email
  const replyMail = buildClientStaffReplyEmail({
    caseNumber: 'FR-2026-4010',
    title: 'Impostor Account',
    platform: 'Instagram',
    senderEmail: 'fullremove2026@gmail.com',
    message: 'We filed escalation <Ref#99> directly with Meta Trust & Safety.',
    appBaseUrl: 'https://fremove.com',
  });
  assert.ok(replyMail.html.includes('&lt;Ref#99&gt;'));
  assert.ok(replyMail.html.includes('https://fremove.com/workspace'));

  // Client content removed / case resolved / certificate issued emails
  const removedMail = buildClientCaseResolutionOrCertificateEmail({
    eventKind: 'content_removed',
    caseNumber: 'FR-2026-4010',
    title: 'Impostor Account',
    platform: 'Instagram',
    sourceUrl: 'https://instagram.com/fake-zaid',
    status: 'action_taken',
    diagnosticNote: 'HTTP 404 confirmed on target URL.',
    appBaseUrl: 'https://fremove.com',
  });
  const expectedSeal = computeVerificationSealCode('FR-2026-4010');
  assert.ok(removedMail.html.includes(expectedSeal));
  assert.ok(removedMail.html.includes(`https://fremove.com/verify?code=${expectedSeal}`));

  const certMail = buildClientCaseResolutionOrCertificateEmail({
    eventKind: 'certificate_issued',
    caseNumber: 'FR-2026-4010',
    title: 'Impostor Account',
    platform: 'Instagram',
    sourceUrl: 'https://instagram.com/fake-zaid',
    status: 'resolved',
    appBaseUrl: 'https://fremove.com',
  });
  assert.ok(certMail.subject.includes(expectedSeal));
  assert.ok(certMail.html.includes('Official Final Removal Certificate'));
});


