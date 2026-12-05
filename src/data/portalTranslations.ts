import type { LangCode } from '../data/translations';
import type { AuditActivityChartLabels } from '../components/AuditActivityChartSection';
import type { CaseActivityVisualStatus } from '../lib/caseLogic';
import type {
  ActivityCategory,
  CasePendingPriorityTier,
  ComplaintType,
  EvidenceCategory,
  PendingThresholdPresetId,
  SlaHealth,
} from '../lib/caseLogic';

export interface PortalCopy {
  common: {
    brand: string;
    languageLabel: string;
    signOut: string;
    refresh: string;
    close: string;
    cancel: string;
    save: string;
    send: string;
    search: string;
    clear: string;
    resetFilters: string;
    viewAll: string;
    exportCsv: string;
    exportPdf: string;
    download: string;
    loading: string;
    noResults: string;
    unassigned: string;
    none: string;
    optional: string;
    usd: string;
    filesCount: (n: number) => string;
  };
  routes: {
    login: string;
    workspace: string;
    staff: string;
    platformOps: string;
    verify: string;
  };
  statuses: Record<string, string>;
  actions: Record<string, string>;
  roles: Record<string, string>;
  sla: Record<SlaHealth, string>;
  priorityBadges: Record<Exclude<CasePendingPriorityTier, 'normal'>, string>;
  thresholdPresets: Record<PendingThresholdPresetId, string>;
  phases: {
    investigation: { label: string; desc: string };
    submission: { label: string; desc: string };
    pending_verification: { label: string; desc: string };
    resolved: { label: string; desc: string };
  };
  journeyMilestones: {
    submission: { label: string; shortLabel: string };
    investigation: { label: string; shortLabel: string };
    platform_action: { label: string; shortLabel: string };
    verification: { label: string; shortLabel: string };
    completed: string;
    actionNeeded: string;
    inProgress: string;
    pending: string;
  };
  activityCategories: Record<ActivityCategory | 'all', string>;
  activityShortTone: Record<ActivityCategory, string>;
  workflowPipeline: {
    heading: string;
    stages: {
      submitted: string;
      payment: string;
      processing: string;
      finished: string;
    };
    stageStates: {
      submittedDone: string;
      paymentPaid: string;
      paymentDue: (amount: string) => string;
      paymentPendingReview: string;
      processingLocked: string;
      processingReady: string;
      processingActive: string;
      processingDone: string;
      processingRejected: string;
      finishedDone: string;
      finishedUpcoming: string;
      finishedRejected: string;
    };
    packageFieldLabel: string;
    packageFieldHint: string;
    submitNextStepNote: string;
    createdPayRedirect: (caseNum: string, invNum: string, amount: string) => string;
    payInvoiceCta: (amount: string) => string;
    payStepBannerTitle: (caseNum: string, invNum: string) => string;
    payStepBannerBody: string;
    staffPaymentCol: string;
    staffPaymentPaid: string;
    staffPaymentDue: string;
    staffPaymentReview: string;
    staffGateBlockedTitle: string;
    staffGateBlockedPending: string;
    staffGateBlockedUnpaid: (invNum: string) => string;
    finishProcessBtn: string;
    finishProcessHint: string;
    adminStatusLockedNote: string;
  };
  login: {
    backHome: string;
    portalTag: string;
    eyebrow: string;
    signInMode: string;
    registerMode: string;
    title: string;
    registerTitle: string;
    subtitle: string;
    registerSubtitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    sendCode: string;
    sendingCode: string;
    codeSentToast: (email: string) => string;
    devCodePrefix: string;
    codeLabel: string;
    signInBtn: string;
    signingInBtn: string;
    changeEmail: string;
    networkErrorStart: string;
    networkErrorVerify: string;
    codeSendFailed: string;
    codeInvalid: string;
    securityNote: string;
  };
  guidedFlow: {
    stageBadge: (step: number, total: number) => string;
    timelineAriaLabel: string;
    steps: Array<{
      step: number;
      id: 'portal' | 'new_request' | 'payment' | 'approval' | 'workspace';
      title: string;
      desc: string;
    }>;
    stepStates: {
      done: string;
      active: string;
      pendingApproval: string;
      locked: string;
      upcoming: string;
    };
    requestStage: {
      eyebrow: string;
      title: string;
      subtitle: string;
      isolatedNotice: string;
      submitCta: string;
      submittingCta: string;
      proofUploadLabel: string;
      proofUploadHint: string;
      proofAttachBtn: string;
      proofPreviewBtn: string;
      proofClearBtn: string;
      proofErrorUnsupported: string;
      proofErrorSize: string;
      authTitle: string;
      authCheckboxLabel: string;
      authSignerLabel: string;
      authSignerPlaceholder: string;
      authRequiredError: string;
      authBadgeDone: string;
    };
    paymentStage: {
      eyebrow: string;
      title: string;
      subtitle: string;
      invoiceSummaryLabel: string;
      caseRefLabel: string;
      servicePlanLabel: string;
      totalDueLabel: string;
      payingNowLabel: string;
      remainingAfterLabel: string;
      planTitle: string;
      planHint: string;
      planFull: string;
      planFullSub: string;
      planDeposit50: string;
      planDeposit50Sub: string;
      planDeposit30: string;
      planDeposit30Sub: string;
      planInstallment3: string;
      planInstallment3Sub: string;
      planPayLinkLabel: string;
      selectMethodTitle: string;
      selectMethodHint: string;
      methods: {
        zaincash: { label: string; sub: string };
        qicard: { label: string; sub: string };
        fib: { label: string; sub: string };
        bank_transfer: { label: string; sub: string };
        card_transfer: { label: string; sub: string };
        cash: { label: string; sub: string };
        gammal_tech: { label: string; sub: string };
      };
      walletDestinationLabel: string;
      copyWalletBtn: string;
      copiedWalletBtn: string;
      txRefLabel: string;
      txRefPlaceholder: string;
      cardAuthPlaceholder: string;
      payerNameLabel: string;
      payerNamePlaceholder: string;
      receiptUploadLabel: string;
      receiptUploadHint: string;
      receiptSelectBtn: string;
      receiptPreviewBtn: string;
      receiptClearBtn: string;
      receiptErrorType: string;
      receiptErrorSize: string;
      notesLabel: string;
      notesPlaceholder: string;
      submitProofBtn: string;
      submittingProofBtn: string;
      rejectedTitle: string;
      rejectedFallback: string;
      submittedSuccess: (ref: string) => string;
      viewStatementBtn: string;
    };
    approvalStage: {
      eyebrow: string;
      lockTitle: string;
      lockSubtitle: string;
      statusLabel: string;
      statusPending: string;
      autoCheckingNote: string;
      checkNowBtn: string;
      checkingBtn: string;
      receiptSummaryTitle: string;
      invoiceCol: string;
      caseCol: string;
      methodCol: string;
      refCol: string;
      amountCol: string;
      submittedAtCol: string;
      receiptFileCol: string;
      previewReceiptBtn: string;
      lockedModulesTitle: string;
      lockedModulesDesc: string;
      viewStatementBtn: string;
      contactSupportBtn: string;
      stillPendingToast: string;
    };
    unlockedStage: {
      bannerTitle: string;
      bannerSubtitle: (approvedCount: number) => string;
    };
  };
  workspace: {
    roleLabel: string;
    breadcrumbRoot: string;
    switchToStaff: string;
    openMenu: string;
    newCaseBtn: string;
    loadingText: string;
    loadError: string;
    nav: {
      overview: string;
      cases: string;
      submit: string;
      packages: string;
      billing: string;
      support: string;
      notifications: string;
      account: string;
    };
    summary: {
      title: string;
      subtitle: string;
      resolutionRate: string;
      ofTotal: (resolved: number, total: number) => string;
      activeCasesLabel: string;
      outOfTotal: (total: number) => string;
      awaitingReply: (n: number) => string;
      avgTimeLabel: string;
      acrossSubmissions: (total: number) => string;
      resolvedAvg: (val: string) => string;
    };
    kpis: {
      total: { label: string; note: string };
      inProgress: { label: string; note: string };
      needsAttention: { label: string; note: string };
      resolved: { label: string; note: string };
    };
    search: {
      globalPlaceholder: string;
      globalAriaLabel: string;
      viewMatchesBtn: (count: number) => string;
      overviewPlaceholder: string;
      casesPlaceholder: string;
      activeOnly: string;
      allCases: string;
      allStatuses: string;
      shownCount: (shown: number, total: number) => string;
      noMatch: (q: string) => string;
      sortNewest: string;
      sortOldest: string;
      sortCaseAz: string;
      sortStatus: string;
    };
    overview: {
      activeCasesTitle: string;
      recentUpdatesTitle: string;
      noActivityYet: string;
    };
    tracker: {
      detailEyebrow: string;
      overviewTitle: string;
      overviewSubtitle: string;
      liveActive: string;
      reconnecting: string;
      connecting: string;
      syncedAt: (utcTime: string) => string;
      oldestFirst: string;
      newestFirst: string;
      emptyText: string;
      activityLogTitle: string;
      eventsCount: (n: number) => string;
      showFewer: string;
      showAllEvents: (n: number) => string;
      noEvents: string;
      pendingOver: (duration: string, hours: number) => string;
      journeyHeading: string;
    };
    alerts: {
      ariaLabel: string;
      urgentInput: string;
      resolved: string;
      statusAlerts: string;
      popoverTitle: string;
      popoverSummary: (urgent: number, resolved: number) => string;
      resolvedNote: string;
      emptyAlerts: string;
      unreadCount: (n: number) => string;
      viewAllAlerts: string;
      viewResolution: string;
      replyNow: string;
      dismiss: string;
      removedBadge: string;
      removedTitle: string;
      removedBannerDesc: string;
    };
    casesTable: {
      caseNum: string;
      subject: string;
      platform: string;
      files: string;
      journey: string;
      status: string;
      response: string;
    };
    submitForm: {
      title: string;
      subtitle: string;
      caseTitleLabel: string;
      caseTitlePlaceholder: string;
      platformLabel: string;
      platformPlaceholder: string;
      urlLabel: string;
      categoryLabel: string;
      categories: Record<ComplaintType, string>;
      detailsLabel: string;
      detailsPlaceholder: string;
      submitBtn: string;
      readinessEyebrow: string;
      targetSla: string;
      whereWeReport: string;
      suggestedService: string;
      checklistTitle: string;
      createdBanner: (caseNum: string) => string;
      createFailed: string;
    };
    packagesTab: {
      formTitle: string;
      attachBtn: string;
      firstReview: (hours: number) => string;
      selectBtn: string;
      invoiceGenerated: (invNum: string, amount: string) => string;
    };
    billingTab: {
      cardTitle: string;
      autoVerified: string;
      selectUnpaidInvoice: string;
      cardHolderPlaceholder: string;
      cardLast4Placeholder: string;
      payNowBtn: string;
      payingBtn: string;
      manualTitle: string;
      selectInvoice: string;
      methods: {
        bank_transfer: string;
        cash: string;
        manual: string;
      };
      receiptCodePlaceholder: string;
      submitProofBtn: string;
      searchPlaceholder: string;
      sortNewest: string;
      sortAmountHigh: string;
      sortAmountLow: string;
      sortStatus: string;
      summaryTotalBilled: string;
      summaryPaid: string;
      summaryRemaining: string;
      summaryPending: string;
      cols: {
        invoice: string;
        caseNum: string;
        service: string;
        amount: string;
        balance: string;
        status: string;
        receipt: string;
      };
      viewPrint: string;
      statementEyebrow: string;
      billedAccount: string;
      statusDate: string;
      printBtn: string;
      cardSuccess: (ref: string, invNum: string) => string;
      manualSuccess: (ref: string) => string;
      gammalTitle: string;
      gammalBadge: string;
      gammalDesc: string;
      gammalPayBtn: string;
      gammalRedirecting: string;
      gammalNotConfiguredNote: string;
      gammalProjectLabel: string;
      gammalCurrencyLabel: string;
      gammalPublicKeyLabel: string;
      gammalKeyReady: string;
      gammalKeyViaUrl: string;
      gammalNotSet: string;
      gammalAmountLabel: string;
      gammalViewKeyBtn: string;
      gammalHideKeyBtn: string;
    };
    paymentSuccessPage: {
      verifyingTitle: string;
      verifyingSubtitle: string;
      verifiedTitle: string;
      verifiedSubtitle: string;
      alreadyProcessedNote: string;
      failedTitle: string;
      missingTokenNote: string;
      authRequiredTitle: string;
      authRequiredBody: string;
      signInBtn: string;
      retryVerifyBtn: string;
      returnWorkspaceBtn: string;
      invoiceLabel: string;
      txnLabel: string;
      amountLabel: string;
      statusLabel: string;
    };
    supportTab: {
      formTitle: string;
      subjectPlaceholder: string;
      categories: {
        takedown: string;
        billing: string;
        general: string;
      };
      priorities: {
        normal: string;
        high: string;
      };
      msgPlaceholder: string;
      createBtn: string;
      replyPlaceholder: string;
      replyBtn: string;
      emptyTickets: string;
      createdBanner: (ticketNum: string) => string;
      replyPosted: string;
    };
    notificationsTab: {
      title: (unread: number) => string;
      markAllRead: string;
      markRead: string;
      empty: string;
    };
    accountTab: {
      profileTitle: string;
      fullNamePlaceholder: string;
      phonePlaceholder: string;
      idDocPlaceholder: string;
      photoPlaceholder: string;
      idDocUploadLabel: string;
      facePhotoUploadLabel: string;
      kycHint: string;
      kycFileLimitError: string;
      kycFileTypeError: string;
      kycEncryptedBadge: string;
      kycDownloadBtn: string;
      kycClearBtn: string;
      kycStatusLabel: string;
      kycReviewedNoteLabel: string;
      kycStatuses: {
        pending: string;
        verified: string;
        rejected: string;
      };
      saveProfileBtn: string;
      privacyTitle: string;
      exportJson: string;
      requestExport: string;
      requestDeletion: string;
      notesPlaceholder: string;
      submitRequestBtn: string;
      submittedTitle: string;
      profileSaved: string;
      requestSaved: string;
    };
    caseModal: {
      tabs: {
        timeline: string;
        evidence: (n: number) => string;
        messages: (n: number) => string;
      };
      timelineTitle: string;
      submissionsTitle: string;
      verificationsTitle: string;
      uploadTitle: string;
      evTitlePlaceholder: string;
      evCategories: Record<EvidenceCategory, string>;
      attachFileLabel: string;
      stagedLabel: (name: string, size: string) => string;
      previewFile: string;
      fileNamePlaceholder: string;
      refUrlPlaceholder: string;
      notePlaceholder: string;
      saveEvidenceBtn: string;
      decryptDownload: string;
      noEvidence: string;
      replyPlaceholder: string;
      sendReplyBtn: string;
      noMessages: string;
      evidenceSaved: (hash: string) => string;
      messageSent: string;
    };
    previewModal: {
      eyebrow: string;
      fitView: string;
      fullSize: string;
      textContentLabel: string;
      truncatedNotice: string;
      emptyText: string;
      unsupportedTitle: string;
      unsupportedBody: (fileName: string, mime: string) => string;
      securityNote: string;
      removeFile: string;
      closePreview: string;
      confirmSave: string;
    };
  };
  staff: {
    brandTitle: string;
    consoleLabel: string;
    breadcrumbRoot: string;
    openCentralAdmin: string;
    backToWorkspace: string;
    loadingText: string;
    loadError: string;
    nav: {
      cases: string;
      inquiries: string;
      billing: string;
      team: string;
    };
    kpis: {
      total: string;
      open: string;
      waitingClient: string;
      resolved: string;
    };
    billingSummary: {
      unpaidInvoices: string;
      pendingQr: string;
      settledQr: string;
      configuredWallets: string;
    };
    filters: {
      searchPlaceholder: string;
      assignedToMe: string;
      sortNewest: string;
      sortOldest: string;
      sortCaseAz: string;
      sortStatus: string;
    };
    casesTable: {
      caseNum: string;
      client: string;
      title: string;
      platform: string;
      owner: string;
      status: string;
      response: string;
    };
    inquiriesTable: {
      sender: string;
      topic: string;
      message: string;
      status: string;
      actions: string;
      convertBtn: string;
      caseOpened: string;
      markReviewed: string;
      convertedToast: (caseNum: string) => string;
      updatedToast: string;
    };
    teamTab: {
      inviteTitle: string;
      emailPlaceholder: string;
      sendInviteBtn: string;
      member: string;
      role: string;
      status: string;
      manage: string;
      makeAdmin: string;
      pauseAccess: string;
      invitedToast: (email: string) => string;
    };
    caseModal: {
      actionsTitle: string;
      assignedTo: string;
      unassignedPool: string;
      draftNoticeBtn: string;
      actionNotePlaceholder: string;
      logSubmissionTitle: string;
      channels: {
        platform_portal: string;
        web_form: string;
        email: string;
      };
      extRefPlaceholder: string;
      subSummaryPlaceholder: string;
      saveSubmissionBtn: string;
      submissionSaved: string;
      verifyTitle: string;
      runUrlCheck: string;
      checkingUrl: string;
      verNotesPlaceholder: string;
      saveVerifyBtn: string;
      verifySaved: string;
      evidenceTitle: (n: number) => string;
      noEvidence: string;
      replyClientTitle: string;
      replyClientPlaceholder: string;
      teamNoteTitle: string;
      teamNotePlaceholder: string;
      saveNoteBtn: string;
      noticeRecorded: (caseNum: string) => string;
      kycSectionTitle: string;
      kycIdDocLabel: string;
      kycFacePhotoLabel: string;
      kycNoFile: string;
      kycNotePlaceholder: string;
      kycVerifyBtn: string;
      kycRejectBtn: string;
      kycResetPendingBtn: string;
      kycUpdatedToast: (status: string) => string;
    };
    noticeModal: {
      eyebrow: string;
      recipientDesk: string;
      channels: {
        platform_rights: string;
        registrar_whois: string;
        search_deindex: string;
        publisher_legal: string;
      };
      packetLabel: string;
      copyBtn: string;
      copiedBtn: string;
      downloadTxt: string;
      refPlaceholder: string;
      recordBtn: string;
      recordingBtn: string;
      domainIntel: {
        heading: string;
        lookupPlaceholder: string;
        lookupBtn: string;
        lookingUpBtn: string;
        registrarLabel: string;
        registrarAbuseLabel: string;
        hostingLabel: string;
        hostingAbuseLabel: string;
        nameserversLabel: string;
        ipsLabel: string;
        unavailable: string;
        emptyNotice: string;
        applyToNotice: string;
        copyEmail: string;
      };
    };
    auditActivity: AuditActivityChartLabels;
  };
  admin: {
    brandTitle: string;
    breadcrumbRoot: string;
    openStaffConsole: string;
    openClientWorkspace: string;
    loadingText: string;
    loadError: string;
    nav: {
      overview: string;
      customers: string;
      payments: string;
      cases: string;
      support: string;
      requests: string;
      audit: string;
      reports: string;
      visitors: string;
      roles: string;
    };
    overviewKpis: {
      customers: { label: string; sub: string };
      cases: { label: string; sub: (attention: number) => string };
      payments: { label: string; sub: string };
      support: { label: string; sub: string };
      requests: { label: string; sub: string };
      inquiries: { label: string; sub: string };
    };
    securityPosture: {
      criticalBadge: string;
      advisoryBadge: string;
      criticalTitle: string;
      advisoryTitle: string;
      criticalSubtitle: string;
      advisorySubtitle: string;
      configHint: string;
      alerts: {
        dev_login_code_active: string;
        smtp_unconfigured: string;
        cron_secret_missing: string;
      };
      chips: {
        devCodeActive: string;
        smtpMissing: string;
        cronMissing: string;
      };
    };
    gammalSetup: {
      title: string;
      subtitle: string;
      configuredBadge: string;
      pendingBadge: string;
      projectNameLabel: string;
      publicNameLabel: string;
      domainsLabel: string;
      verificationFileLabel: string;
      loginCallbackLabel: string;
      paymentCallbackLabel: string;
      webhookLabel: string;
      copyBtn: string;
      copiedBtn: string;
      showDetailsBtn: string;
      hideDetailsBtn: string;
      uploadHint: string;
      envHint: string;
    };
    broadcast: {
      title: string;
      allClients: string;
      subjectPlaceholder: string;
      bodyPlaceholder: string;
      sendBtn: string;
      sentToast: string;
    };
    intake: {
      title: string;
      converted: string;
      convertBtn: string;
      convertedToast: string;
    };
    customersView: {
      registered: string;
      activeBilling: string;
      needingAttention: string;
      cols: {
        organization: string;
        contact: string;
        cases: string;
        invoices: string;
        kyc: string;
        access: string;
        actions: string;
      };
      profileBtn: string;
      viewCasesBtn: string;
      restoreBtn: string;
      suspendBtn: string;
    };
    paymentsView: {
      summaryCollected: string;
      summaryPending: string;
      summaryApprovedCount: string;
      ledgerTitle: string;
      searchPlaceholder: string;
      allStatuses: string;
      allMethods: string;
      reviewedByPrefix: string;
      cols: {
        invoiceRef: string;
        client: string;
        amount: string;
        status: string;
        decision: string;
      };
      notePlaceholder: string;
      approveBtn: string;
      rejectBtn: string;
      previewReceiptBtn: string;
      downloadReceiptBtn: string;
      noReceiptFile: string;
    };
    casesView: {
      searchPlaceholder: string;
      clearOrgFilter: (org: string) => string;
      cols: {
        caseNum: string;
        client: string;
        subject: string;
        platform: string;
        owner: string;
        status: string;
        response: string;
      };
    };
    supportView: {
      cols: {
        ticket: string;
        client: string;
        subject: string;
        priority: string;
        status: string;
      };
    };
    requestsView: {
      cols: {
        client: string;
        type: string;
        notes: string;
        status: string;
        action: string;
      };
      notePlaceholder: string;
      completeBtn: string;
    };
    reportsView: {
      startDate: string;
      endDate: string;
      approvedRevenue: string;
      exportCsv: string;
    };
    visitorsView: {
      liveSummary: (online: number, rpm: number, country: string) => string;
      last7Days: string;
      last30Days: string;
      sessions: string;
      uniqueVisitors: string;
      pageViews: string;
      conversions: string;
      trafficTitle: string;
      cols: {
        session: string;
        location: string;
        device: string;
        pages: string;
        views: string;
        inquiry: string;
      };
      convertedTag: string;
    };
    rolesView: {
      formTitle: string;
      emailPlaceholder: string;
      assignBtn: string;
      cols: {
        email: string;
        role: string;
        status: string;
        manage: string;
      };
      activate: string;
      suspend: string;
    };
    profileModal: {
      eyebrow: string;
      email: string;
      phone: string;
      workspace: string;
      idDoc: string;
      facePhoto: string;
      kycTitle: string;
    };
    caseModal: {
      statusControl: string;
      updateStatusBtn: string;
      ownerTitle: string;
      assignBtn: string;
      replyTitle: string;
      replyPlaceholder: string;
      sendBtn: string;
      privateNoteTitle: string;
      privateNotePlaceholder: string;
      saveNoteBtn: string;
      filingTitle: string;
      refPlaceholder: string;
      filingNotePlaceholder: string;
      saveFilingBtn: string;
      verifyTitle: string;
      verifyNotePlaceholder: string;
      saveVerifyBtn: string;
      evidenceTitle: (n: number) => string;
    };
    ticketModal: {
      replyPlaceholder: string;
      sendReply: string;
      notePlaceholder: string;
      saveNote: string;
      saveStatus: string;
    };
    activityLog: {
      title: string;
      connected: string;
      reconnecting: string;
      connecting: string;
      disconnected: string;
      operatorsOnline: (n: number) => string;
      pause: string;
      resume: string;
      resumeQueued: (n: number) => string;
      fullLog: string;
      searchPlaceholder: string;
      emptyText: string;
      cols: {
        time: string;
        area: string;
        summary: string;
        by: string;
        item: string;
        client: string;
      };
      details: {
        eventId: string;
        timestamp: string;
        actor: string;
        target: string;
      };
    };
  };
  enhancements: {
    quickJump: {
      buttonLabel: string;
      title: string;
      placeholder: string;
      empty: string;
      sectionsLabel: string;
      casesLabel: string;
      hint: string;
    };
    templates: {
      heading: string;
      subtitle: string;
      checklistTitle: string;
      checkUrlOk: string;
      checkUrlTodo: string;
      checkDescOk: string;
      checkDescTodo: string;
      checkProofTip: string;
      items: Record<
        'impostor' | 'private_media' | 'deepfake' | 'brand_clone' | 'copyright',
        { label: string; sampleTitle: string; sampleDesc: string }
      >;
    };
    certificate: {
      downloadBtn: string;
      issueEmailBtn: string;
      issueEmailSent: (caseNumber: string) => string;
      printableBtn: string;
      copySealBtn: string;
      sealCopied: string;
      printNowBtn: string;
      sealCodeLabel: string;
      mirrorSummaryLabel: string;
      verifyOnlineHint: string;
      title: string;
      subtitle: string;
      caseNumber: string;
      client: string;
      platform: string;
      targetUrl: string;
      status: string;
      submitted: string;
      updated: string;
      filingHeader: string;
      verificationHeader: string;
      evidenceHeader: string;
      noFiling: string;
      noVerification: string;
      noEvidence: string;
      toastDownloaded: (caseNumber: string) => string;
      downloadReportBtn: string;
      evidenceReportTitle: string;
      workspaceReportTitle: string;
      generatedAt: string;
      caseDescription: string;
      evidenceCountLabel: (n: number) => string;
      evidenceColItem: string;
      evidenceColCategory: string;
      evidenceColIntegrity: string;
      evidenceColRecorded: string;
      encryptedVaultLabel: string;
      metadataOnlyLabel: string;
      casesCountLabel: (n: number) => string;
    };
    watchlist: {
      label: string;
      active: string;
      paused: string;
      enableBtn: string;
      pauseBtn: string;
      activeNote: string;
    };
    queueFilters: {
      all: string;
      open: string;
      submitted: string;
      reviewing: string;
      needs_information: string;
      submitted_to_platform: string;
      resolved: string;
      watched: string;
      sortUrgentSla: string;
      exportCsv: string;
      selectedCount: (n: number) => string;
      assignMe: string;
      startReview: string;
      toggleWatch: string;
      clearSelection: string;
      bulkUpdated: (n: number) => string;
      selectAll: string;
    };
    recheck: {
      toggleBtn: string;
      title: string;
      subtitle: string;
      reasonLabel: string;
      reasonPlaceholder: string;
      urlLabel: string;
      urlPlaceholder: string;
      submitBtn: string;
      submittingBtn: string;
      successBanner: (caseNumber: string) => string;
    };
    watchlistSweep: {
      runBtn: string;
      runningBtn: string;
      monitoredCount: (n: number) => string;
      summaryBanner: (checked: number, removed: number, online: number, flagged: number) => string;
    };
    quickReplies: {
      heading: string;
      items: Array<{ id: string; label: string; text: string }>;
    };
    analytics: {
      title: string;
      subtitle: string;
      slaCompliance: string;
      watchedLinks: string;
      overdueCases: string;
      resolutionRate: string;
      byPlatform: string;
      byCategory: string;
      platformCol: string;
      totalCol: string;
      resolvedCol: string;
      rateCol: string;
      avgTurnaroundCol: string;
      exportPlatformCsv: string;
      emptyText: string;
    };
    verifyPage: {
      backHome: string;
      eyebrow: string;
      title: string;
      subtitle: string;
      placeholder: string;
      verifyBtn: string;
      verifyingBtn: string;
      privacyNote: string;
      validBadge: string;
      caseNumber: string;
      platform: string;
      status: string;
      submittedAt: string;
      latestCheck: string;
      mirrorsLabel: string;
      mirrorsCount: (removed: number, total: number) => string;
      notFoundTitle: string;
      notFoundBody: string;
      openLogin: string;
    };
    caseActivityLog: {
      title: string;
      subtitle: string;
      filters: {
        all: string;
        status: string;
        admin: string;
      };
      allCasesOption: string;
      searchPlaceholder: string;
      sortNewest: string;
      sortOldest: string;
      summaryCounts: (total: number, statusUpdates: number, adminActions: number) => string;
      kinds: {
        status_update: string;
        admin_action: string;
      };
      actors: {
        client: string;
        staff: string;
        platform: string;
        system: string;
      };
      eventLabels: Record<string, string>;
      empty: string;
      openCaseLabel: string;
      visualStatuses: {
        pending: string;
        in_progress: string;
        resolved: string;
        attention: string;
      };
    };
    evidenceDropZone: {
      overviewTitle: string;
      overviewSubtitle: string;
      activeCaseLabel: string;
      categoryLabel: string;
      titleLabel: string;
      titlePlaceholder: string;
      notesPlaceholder: string;
      noActiveCases: string;
      dropPrompt: string;
      browseBtn: string;
      acceptedFormatsHint: string;
      draggingHint: string;
      unsupportedTypeError: string;
      fileTooLargeError: string;
      attachBtn: string;
      attachingBtn: string;
      stagedReady: string;
    };
  };
  paymentsModule: {
    paymentHistory: {
      title: string;
      subtitle: string;
      refreshBtn: string;
      searchPlaceholder: string;
      allMethods: string;
      allStatuses: string;
      totalApproved: string;
      totalPending: string;
      countLabel: string;
      emptyTitle: string;
      emptySubtitle: string;
      loadingError: string;
      cols: {
        date: string;
        invoice: string;
        method: string;
        type: string;
        reference: string;
        amount: string;
        status: string;
      };
      methodLabels: Record<string, string>;
      typeLabels: Record<string, string>;
      viewReceiptBtn: string;
    };
    payLinks: {
      titleCustomer: string;
      titleStaff: string;
      subtitleCustomer: string;
      subtitleStaff: string;
      activeWalletsLabel: string;
      zaincashTitle: string;
      qicardTitle: string;
      fibTitle: string;
      copyWalletBtn: string;
      copiedBtn: string;
      createTitle: string;
      invoiceLabel: string;
      noUnpaidInvoices: string;
      providerLabel: string;
      typeLabel: string;
      typeFull: string;
      typeDeposit: string;
      typeInstallment: string;
      depositPercentLabel: string;
      installmentNumberLabel: string;
      installmentTotalLabel: string;
      amountLabel: string;
      remainingLabel: (amt: string) => string;
      whatsappPhoneLabel: string;
      whatsappPhonePlaceholder: string;
      noteLabel: string;
      notePlaceholder: string;
      generateBtn: string;
      generatingBtn: string;
      generatedSuccess: (invNum: string) => string;
      activeLinksTitle: string;
      emptyLinks: string;
      statusLabels: Record<string, string>;
      copyPayLinkBtn: string;
      openPayPageBtn: string;
      sendWhatsAppBtn: string;
      sendReminderBtn: string;
      remindedCount: (n: number) => string;
      cancelLinkBtn: string;
      settledRefLabel: string;
      cancelledToast: string;
      missingWalletHint: string;
      customerNotice: string;
      submitTransferTitle: string;
      txRefPlaceholder: string;
      payerNamePlaceholder: string;
      submitTransferBtn: string;
      submittingTransferBtn: string;
      settledSuccess: (invNum: string) => string;
    };
    walletSettings: {
      title: string;
      subtitle: string;
      roleBadgeAdmin: string;
      roleBadgeLocked: string;
      lockedNotice: string;
      zaincashWalletLabel: string;
      zaincashWalletPlaceholder: string;
      zaincashTitleLabel: string;
      qicardWalletLabel: string;
      qicardWalletPlaceholder: string;
      qicardTitleLabel: string;
      fibWalletLabel: string;
      fibWalletPlaceholder: string;
      fibTitleLabel: string;
      currencyLabel: string;
      instructionsLabel: string;
      instructionsPlaceholder: string;
      lastUpdatedLabel: (by: string) => string;
      saveBtn: string;
      savingBtn: string;
      savedSuccess: string;
    };
    publicPayPage: {
      eyebrow: string;
      loadingText: string;
      notFoundTitle: string;
      notFoundSubtitle: string;
      backHomeBtn: string;
      portalBtn: string;
      billSummaryTitle: string;
      invoiceLabel: string;
      caseLabel: string;
      serviceLabel: string;
      clientLabel: string;
      totalBillLabel: string;
      alreadyPaidLabel: string;
      remainingLabel: string;
      amountDueNowLabel: string;
      destinationTitle: string;
      scanQrHint: string;
      copyWalletBtn: string;
      confirmTitle: string;
      confirmSubtitle: string;
      txRefLabel: string;
      txRefPlaceholder: string;
      payerNameLabel: string;
      payerNamePlaceholder: string;
      submitBtn: string;
      submittingBtn: string;
      settledTitle: string;
      settledSubtitle: string;
      alreadySettledNote: string;
      receiptIdLabel: string;
      postedStatusLabel: string;
      autoApprovedTag: string;
      cancelledBanner: string;
      expiredBanner: string;
    };
    systemControls: {
      heading: string;
      subtitle: string;
      roleLockedNotice: string;
      paymentMethodsTitle: string;
      paymentMethodsHint: string;
      otherMethodsTitle: string;
      methodActiveBadge: string;
      methodPausedBadge: string;
      activateBtn: string;
      deactivateBtn: string;
      gammalReadyBadge: string;
      gammalNeedsConfigBadge: string;
      caseIntakeTitle: string;
      caseIntakeHint: string;
      intakeOpenBadge: string;
      intakePausedBadge: string;
      pauseIntakeBtn: string;
      resumeIntakeBtn: string;
      pauseMessageLabel: string;
      pauseMessagePlaceholder: string;
      savePauseNoteBtn: string;
      savedMethodToast: (label: string, enabled: boolean) => string;
      savedIntakeToast: (paused: boolean) => string;
      clientNoMethodsTitle: string;
      clientNoMethodsBody: string;
      clientPausedTitle: string;
      clientPausedDefaultBody: string;
      clientPausedBadge: string;
    };
  };
}

export const PORTAL_TRANSLATIONS: Record<LangCode, PortalCopy> = {
  en: {
    common: {
      brand: 'Full Remove',
      languageLabel: 'Language switcher',
      signOut: 'Sign out',
      refresh: 'Refresh',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      send: 'Send',
      search: 'Search',
      clear: 'Clear',
      resetFilters: 'Reset filters',
      viewAll: 'View all',
      exportCsv: 'Export CSV',
      exportPdf: 'Export PDF',
      download: 'Download',
      loading: 'Loading...',
      noResults: 'No matching items found.',
      unassigned: 'Unassigned',
      none: 'None',
      optional: 'Optional',
      usd: 'USD',
      filesCount: (n) => `${n} ${n === 1 ? 'file' : 'files'}`,
    },
    routes: {
      login: 'Sign in · Full Remove',
      workspace: 'My Workspace · Full Remove',
      staff: 'Staff Console · Full Remove',
      platformOps: 'Central Admin · Full Remove',
      verify: 'Verify Removal · Full Remove',
    },
    statuses: {
      submitted: 'Submitted',
      reviewing: 'In review',
      needs_information: 'Needs your reply',
      approved: 'Approved',
      submitted_to_platform: 'Sent to platform',
      action_taken: 'Platform acted',
      resolved: 'Done',
      rejected: 'Closed (not approved)',
      disputed: 'Under re-check',
      closed: 'Closed',
      paid: 'Paid',
      unpaid: 'Unpaid',
      pending_review: 'Waiting review',
      new: 'New',
      reviewed: 'Reviewed',
      archived: 'Archived',
      converted: 'Opened as case',
      open: 'Open',
      in_progress: 'In progress',
      waiting_customer: 'Waiting on client',
      completed: 'Done',
      confirmed_removed: 'Removed',
      still_accessible: 'Still online',
      redirected: 'Redirected',
      login_required: 'Login required',
      active: 'Active',
      suspended: 'Paused',
      under_review: 'Under review',
      acknowledged: 'Acknowledged',
      prepared: 'Prepared',
      withdrawn: 'Withdrawn',
    },
    actions: {
      start_review: 'Start review',
      request_info: 'Ask client for info',
      request_information: 'Ask client for info',
      approve: 'Approve case',
      mark_submitted: 'Mark sent to platform',
      mark_action: 'Platform took action',
      mark_action_taken: 'Platform took action',
      resolve: 'Mark as done',
      finish_process: 'Finish process',
      reject: 'Close without approval',
      reopen: 'Reopen review',
      reopen_dispute: 'Reopen review',
      close: 'Close case',
    },
    roles: {
      operations_admin: 'Central Admin',
      case_manager: 'Case Manager',
      support_agent: 'Support Agent',
      privacy_officer: 'Privacy Officer',
      auditor: 'Auditor',
      owner: 'Owner',
      admin: 'Team Admin',
      analyst: 'Reviewer',
      viewer: 'Read-only',
      customer: 'Client',
      staff: 'Staff',
    },
    sla: {
      completed: 'Done',
      on_track: 'On track',
      due_soon: 'Reply soon',
      overdue: 'Needs attention',
    },
    priorityBadges: {
      high_priority: 'High priority',
      urgent: 'Urgent',
    },
    thresholdPresets: {
      strict: 'Priority alerts: 12h / 24h',
      standard: 'Priority alerts: 24h / 48h',
      relaxed: 'Priority alerts: 48h / 72h',
    },
    phases: {
      investigation: {
        label: 'Checking proof',
        desc: 'We review your links, photos, and ownership details.',
      },
      submission: {
        label: 'Sending report',
        desc: 'We submit an official takedown report to the platform.',
      },
      pending_verification: {
        label: 'Waiting on platform',
        desc: 'We follow up and check if the content has been removed.',
      },
      resolved: {
        label: 'Done',
        desc: 'Result checked and final summary saved for your records.',
      },
    },
    journeyMilestones: {
      submission: { label: 'Sent', shortLabel: 'Sent' },
      investigation: { label: 'Team check', shortLabel: 'Check' },
      platform_action: { label: 'Reported', shortLabel: 'Reported' },
      verification: { label: 'Verified', shortLabel: 'Done' },
      completed: 'Done',
      actionNeeded: 'Needs reply',
      inProgress: 'In progress',
      pending: 'Next',
    },
    activityCategories: {
      all: 'All',
      case_workflow: 'Cases & files',
      payment_billing: 'Payments',
      security_role: 'Team & access',
      support_privacy: 'Support & privacy',
      system_modification: 'System',
    },
    activityShortTone: {
      case_workflow: 'Case',
      payment_billing: 'Payment',
      security_role: 'Access',
      support_privacy: 'Support',
      system_modification: 'System',
    },
    login: {
      backHome: 'Back to home',
      portalTag: 'Private Client Portal',
      eyebrow: 'Client portal access',
      signInMode: 'Sign in',
      registerMode: 'Create account',
      title: 'Welcome back to Full Remove',
      registerTitle: 'Create your private client portal',
      subtitle:
        'Sign in using your email and one-time verification code to continue your protection workflow.',
      registerSubtitle:
        'Register your private client account with a one-time email verification code, then submit your removal request.',
      fullNameLabel: 'Full name',
      fullNamePlaceholder: 'Your full name or studio',
      phoneLabel: 'Phone / WhatsApp',
      phonePlaceholder: '+964 7xx xxx xxxx',
      emailLabel: 'Your email address',
      emailPlaceholder: 'you@example.com',
      sendCode: 'Send one-time verification code',
      sendingCode: 'Sending code...',
      codeSentToast: (email) => `We created a one-time verification code for ${email}.`,
      devCodePrefix: 'Your login code:',
      codeLabel: '6-digit verification code',
      signInBtn: 'Continue to Client Portal',
      signingInBtn: 'Verifying...',
      changeEmail: 'Change email',
      networkErrorStart: 'Could not reach the server. Please try again.',
      networkErrorVerify: 'Could not verify the code right now. Please try again.',
      codeSendFailed: 'Could not send login code.',
      codeInvalid: 'That code is invalid or expired.',
      securityNote: 'Your session stays private using signed tokens and secure cookies.',
    },
    workspace: {
      roleLabel: 'Client workspace',
      breadcrumbRoot: 'Workspace',
      switchToStaff: 'Open staff console',
      openMenu: 'Open menu',
      newCaseBtn: '+ New case',
      loadingText: 'Loading your workspace...',
      loadError: 'Could not load your workspace.',
      nav: {
        overview: 'Overview',
        cases: 'My cases',
        submit: 'New request',
        packages: 'Services',
        billing: 'Payments',
        support: 'Help & support',
        notifications: 'Alerts',
        account: 'Profile & privacy',
      },
      summary: {
        title: 'Case summary',
        subtitle: 'Your open cases and average reply time at a glance.',
        resolutionRate: 'Completed:',
        ofTotal: (resolved, total) => `${resolved} of ${total}`,
        activeCasesLabel: 'Open cases',
        outOfTotal: (total) => `Out of ${total} total cases`,
        awaitingReply: (n) => `${n} waiting for your reply`,
        avgTimeLabel: 'Average time',
        acrossSubmissions: (total) => `Average time across ${total} cases`,
        resolvedAvg: (val) => `Finished avg: ${val}`,
      },
      kpis: {
        total: { label: 'All cases', note: 'Everything you sent' },
        inProgress: { label: 'In progress', note: 'With our team or platform' },
        needsAttention: { label: 'Needs your reply', note: 'Waiting for extra info' },
        resolved: { label: 'Done', note: 'Checked and closed' },
      },
      search: {
        globalPlaceholder: 'Search cases by ID, title, or status...',
        globalAriaLabel: 'Global case search by case ID, title, or status',
        viewMatchesBtn: (count) => `View (${count})`,
        overviewPlaceholder: 'Filter by case ID, title, or status (e.g. FR-2026-1038)...',
        casesPlaceholder: 'Search by case ID, title, or status...',
        activeOnly: 'Open cases only',
        allCases: 'All cases',
        allStatuses: 'All statuses',
        shownCount: (shown, total) => `Showing ${shown} of ${total}`,
        noMatch: (q) => `No cases match "${q}".`,
        sortNewest: 'Newest first',
        sortOldest: 'Oldest first',
        sortCaseAz: 'Case # A–Z',
        sortStatus: 'Status',
      },
      overview: {
        activeCasesTitle: 'Your cases',
        recentUpdatesTitle: 'Latest updates',
        noActivityYet: 'No updates recorded yet.',
      },
      tracker: {
        detailEyebrow: 'Current step',
        overviewTitle: 'Case progress & log',
        overviewSubtitle: 'Follow each step from checking proof to final confirmation.',
        liveActive: 'Live updates on',
        reconnecting: 'Reconnecting...',
        connecting: 'Connecting...',
        syncedAt: (t) => `Updated ${t} UTC`,
        oldestFirst: 'Oldest → Newest',
        newestFirst: 'Newest first',
        emptyText: 'Send a new case request to track every step and update here.',
        activityLogTitle: 'Step-by-step log',
        eventsCount: (n) => `${n} ${n === 1 ? 'update' : 'updates'}`,
        showFewer: 'Show less',
        showAllEvents: (n) => `Show all ${n} updates`,
        noEvents: 'No updates logged yet.',
        pendingOver: (duration, hours) => `Waiting ${duration} (over ${hours}h)`,
        journeyHeading: 'Progress from start to finish',
      },
      alerts: {
        ariaLabel: 'Case alerts',
        urgentInput: 'Needs reply',
        resolved: 'Done',
        statusAlerts: 'Alerts',
        popoverTitle: 'Case updates',
        popoverSummary: (u, r) => `${u} waiting on you · ${r} done`,
        resolvedNote: 'Checked and completed',
        emptyAlerts: 'You are all caught up — no urgent alerts.',
        unreadCount: (n) => `${n} unread alerts`,
        viewAllAlerts: 'See all alerts',
        viewResolution: 'View result',
        replyNow: 'Reply now',
        dismiss: 'Dismiss',
        removedBadge: 'Removed confirmed',
        removedTitle: 'Content successfully removed',
        removedBannerDesc: 'Removal has been verified. Your closure certificate is ready to download.',
      },
      casesTable: {
        caseNum: 'Case #',
        subject: 'Title',
        platform: 'Platform',
        files: 'Files',
        journey: 'Progress',
        status: 'Status',
        response: 'Update',
      },
      submitForm: {
        title: 'Start a new case',
        subtitle:
          'Share the link and tell us what happened. You can upload screenshots or proof files right after creating the case.',
        caseTitleLabel: 'Short title',
        caseTitlePlaceholder: 'e.g. Fake Instagram account using my name',
        platformLabel: 'App or website',
        platformPlaceholder: 'Instagram, TikTok, Website...',
        urlLabel: 'Link to the content',
        categoryLabel: 'What kind of issue is this?',
        categories: {
          impersonation: 'Fake account or impersonation',
          deepfake: 'Deepfake or AI edit',
          extortion: 'Blackmail or threats',
          copyright: 'Stolen photos, video, or work',
          privacy: 'Private info or media shared',
          harassment: 'Harassment or false posts',
          other: 'Other content issue',
        },
        detailsLabel: 'Tell us what happened',
        detailsPlaceholder: 'Share any helpful details so our team can review quickly...',
        submitBtn: 'Send request',
        readinessEyebrow: 'Case check',
        targetSla: 'First review',
        whereWeReport: 'Where we report',
        suggestedService: 'Suggested plan',
        checklistTitle: 'What helps most',
        createdBanner: (caseNum) => `Case ${caseNum} created. You can now add screenshots or files inside the case.`,
        createFailed: 'Could not create the case. Please check your link and title.',
      },
      packagesTab: {
        formTitle: 'Pick a service for an open case',
        attachBtn: 'Create invoice',
        firstReview: (h) => `First check within ${h}h`,
        selectBtn: 'Choose plan',
        invoiceGenerated: (invNum, amt) => `Invoice ${invNum} ready for ${amt}.`,
      },
      billingTab: {
        cardTitle: 'Pay by card',
        autoVerified: 'Instant confirmation',
        selectUnpaidInvoice: 'Choose an unpaid invoice',
        cardHolderPlaceholder: 'Name on card',
        cardLast4Placeholder: 'Last 4 digits (e.g. 4242)',
        payNowBtn: 'Pay now',
        payingBtn: 'Processing...',
        manualTitle: 'Bank or office transfer',
        selectInvoice: 'Choose invoice',
        methods: {
          bank_transfer: 'Bank transfer / Wire',
          cash: 'Office cash receipt',
          manual: 'Other receipt code',
        },
        receiptCodePlaceholder: 'Transfer receipt or reference #',
        submitProofBtn: 'Send payment proof',
        searchPlaceholder: 'Search invoices...',
        sortNewest: 'Newest first',
        sortAmountHigh: 'Highest amount',
        sortAmountLow: 'Lowest amount',
        sortStatus: 'Status',
        summaryTotalBilled: 'Total billed',
        summaryPaid: 'Approved paid',
        summaryRemaining: 'Remaining due',
        summaryPending: 'Under review',
        cols: {
          invoice: 'Invoice',
          caseNum: 'Case #',
          service: 'Service',
          amount: 'Amount',
          balance: 'Remaining',
          status: 'Status',
          receipt: 'Receipt',
        },
        viewPrint: 'View / Print',
        statementEyebrow: 'Full Remove Receipt',
        billedAccount: 'Client account',
        statusDate: 'Status & date',
        printBtn: 'Print receipt',
        cardSuccess: (ref, invNum) => `Payment confirmed (${ref}) — ${invNum} is now paid.`,
        manualSuccess: (ref) => `Receipt ${ref} sent to our team for confirmation.`,
        gammalTitle: 'Pay via Gammal Tech Pay',
        gammalBadge: 'RS256 Verified · USD / Card / Wallet',
        gammalDesc:
          'Complete checkout securely on Gammal Tech’s hosted gateway and return automatically for cryptographic receipt verification.',
        gammalPayBtn: 'Pay online with Gammal Tech',
        gammalRedirecting: 'Opening Gammal Tech checkout...',
        gammalNotConfiguredNote:
          'Gateway awaiting GAMMAL_PROJECT_ID configuration in Hostinger config.local.php.',
        gammalProjectLabel: 'Project ID',
        gammalCurrencyLabel: 'Currency',
        gammalPublicKeyLabel: 'Public Key',
        gammalKeyReady: 'RS256 PEM Ready',
        gammalKeyViaUrl: 'Verified via endpoint',
        gammalNotSet: 'Not set',
        gammalAmountLabel: 'Invoice Total',
        gammalViewKeyBtn: 'View public key',
        gammalHideKeyBtn: 'Hide public key',
      },
      paymentSuccessPage: {
        verifyingTitle: 'Verifying your Gammal Tech payment',
        verifyingSubtitle: 'Checking the cryptographic payment token with Gammal Tech servers...',
        verifiedTitle: 'Payment verified & invoice settled',
        verifiedSubtitle: 'Your invoice has been marked paid and your case queue is updated.',
        alreadyProcessedNote: 'This transaction was already verified and settled previously.',
        failedTitle: 'Payment verification incomplete',
        missingTokenNote:
          'No payment_token was found in the return URL. Complete payment from Billing in your Workspace.',
        authRequiredTitle: 'Sign in to attach this verified payment',
        authRequiredBody:
          'Your payment token is preserved safely. Sign in to confirm ownership and credit the invoice in your workspace.',
        signInBtn: 'Sign in & verify payment',
        retryVerifyBtn: 'Verify again',
        returnWorkspaceBtn: 'Return to Workspace Billing',
        invoiceLabel: 'Invoice',
        txnLabel: 'Transaction ID',
        amountLabel: 'Settled amount',
        statusLabel: 'Gateway status',
      },
      supportTab: {
        formTitle: 'Ask our team for help',
        subjectPlaceholder: 'What do you need help with?',
        categories: {
          takedown: 'Case question',
          billing: 'Payments & receipts',
          general: 'General help',
        },
        priorities: {
          normal: 'Normal',
          high: 'Urgent',
        },
        msgPlaceholder: 'Write your question here...',
        createBtn: 'Send message',
        replyPlaceholder: 'Write a reply...',
        replyBtn: 'Send',
        emptyTickets: 'No support messages yet.',
        createdBanner: (tNum) => `Support request ${tNum} sent.`,
        replyPosted: 'Reply sent.',
      },
      notificationsTab: {
        title: (unread) => `Alerts (${unread} unread)`,
        markAllRead: 'Mark all read',
        markRead: 'Mark read',
        empty: 'No alerts yet.',
      },
      accountTab: {
        profileTitle: 'Your contact & KYC identity vault',
        fullNamePlaceholder: 'Full name',
        phonePlaceholder: 'Phone or WhatsApp',
        idDocPlaceholder: 'Government ID / Passport (PDF, JPG, PNG)',
        photoPlaceholder: 'Verification selfie photo (JPG, PNG, WebP)',
        idDocUploadLabel: 'Government ID / Passport (AES-256-GCM encrypted)',
        facePhotoUploadLabel: 'Face verification photo (AES-256-GCM encrypted)',
        kycHint: 'Files are encrypted inside our vault/. Uploading a new document resets KYC review to Pending.',
        kycFileLimitError: 'KYC file exceeds the 10 MB upload limit.',
        kycFileTypeError: 'Unsupported KYC file format. Use PDF/JPEG/PNG for ID or JPEG/PNG/WebP for face photo.',
        kycEncryptedBadge: 'AES-256-GCM Vault',
        kycDownloadBtn: 'Download encrypted copy',
        kycClearBtn: 'Remove',
        kycStatusLabel: 'KYC verification status',
        kycReviewedNoteLabel: 'Reviewer note',
        kycStatuses: {
          pending: 'Pending verification',
          verified: 'Verified',
          rejected: 'Rejected',
        },
        saveProfileBtn: 'Save details & KYC vault',
        privacyTitle: 'Your data & privacy',
        exportJson: 'Download my data (JSON)',
        requestExport: 'Ask for a copy of all my data',
        requestDeletion: 'Ask to delete my account data',
        notesPlaceholder: 'Any notes for our privacy team...',
        submitRequestBtn: 'Send request',
        submittedTitle: 'Your privacy requests',
        profileSaved: 'Your details and encrypted KYC vault have been saved.',
        requestSaved: 'Your privacy request has been sent.',
      },
      caseModal: {
        tabs: {
          timeline: 'Updates',
          evidence: (n) => `Files (${n})`,
          messages: (n) => `Messages (${n})`,
        },
        timelineTitle: 'Case timeline',
        submissionsTitle: 'Reports sent to platforms',
        verificationsTitle: 'Result checks',
        uploadTitle: 'Upload a video, screenshot, or proof file',
        evTitlePlaceholder: 'What is this file? (e.g. Deepfake clip or fake profile screenshot)',
        evCategories: {
          screenshot: 'Screenshot',
          ownership_proof: 'Proof it is yours',
          identity: 'ID confirmation',
          correspondence: 'Emails or notices',
          threat_log: 'Threat or blackmail messages',
        },
        attachFileLabel: 'Choose a file (PDF, JPG, PNG, MP4, WebM, MOV · up to 25 MB)',
        stagedLabel: (name, size) => `Ready: ${name} (${size})`,
        previewFile: 'Preview file',
        fileNamePlaceholder: 'File name (optional)',
        refUrlPlaceholder: 'Related link (optional)',
        notePlaceholder: 'Short note for our team...',
        saveEvidenceBtn: 'Upload file safely',
        decryptDownload: 'Download file',
        noEvidence: 'No files uploaded yet.',
        replyPlaceholder: 'Write a message to your case team...',
        sendReplyBtn: 'Send',
        noMessages: 'No messages yet.',
        evidenceSaved: (hash) => `File saved safely (ID ${hash}).`,
        messageSent: 'Message sent to your team.',
      },
      previewModal: {
        eyebrow: 'File preview',
        fitView: 'Fit to screen',
        fullSize: 'Full size',
        textContentLabel: 'Document text',
        truncatedNotice: 'Showing the first 12,000 characters',
        emptyText: '(Empty file)',
        unsupportedTitle: 'Preview is not available for this file type',
        unsupportedBody: (fileName, mime) =>
          `"${fileName}" (${mime}) is ready to upload and will be stored safely once you submit.`,
        securityNote: 'Stored safely with encryption when uploaded',
        removeFile: 'Remove file',
        closePreview: 'Close',
        confirmSave: 'Save file to case',
      },
    },
    staff: {
      brandTitle: 'Full Remove',
      consoleLabel: 'Team console',
      breadcrumbRoot: 'Staff',
      openCentralAdmin: 'Central Admin',
      backToWorkspace: 'Client view',
      loadingText: 'Loading team queue...',
      loadError: 'Could not load team console.',
      nav: {
        cases: 'Case queue',
        inquiries: 'Website messages',
        billing: 'Pay links & QR',
        team: 'Team',
      },
      kpis: {
        total: 'All cases',
        open: 'Open cases',
        waitingClient: 'Waiting on client',
        resolved: 'Done',
      },
      billingSummary: {
        unpaidInvoices: 'Unpaid invoices',
        pendingQr: 'Pending QR bills',
        settledQr: 'Settled QR receipts',
        configuredWallets: 'Active wallets',
      },
      filters: {
        searchPlaceholder: 'Search by case #, client, platform, or status...',
        assignedToMe: 'My cases only',
        sortNewest: 'Newest first',
        sortOldest: 'Oldest first',
        sortCaseAz: 'Case # A–Z',
        sortStatus: 'Status',
      },
      casesTable: {
        caseNum: 'Case #',
        client: 'Client',
        title: 'Title',
        platform: 'Platform',
        owner: 'Owner',
        status: 'Status',
        response: 'Timer',
      },
      inquiriesTable: {
        sender: 'From',
        topic: 'Topic',
        message: 'Message',
        status: 'Status',
        actions: 'Actions',
        convertBtn: 'Open case',
        caseOpened: 'Case opened',
        markReviewed: 'Mark checked',
        convertedToast: (c) => `Opened new case ${c}.`,
        updatedToast: 'Message updated.',
      },
      teamTab: {
        inviteTitle: 'Invite a teammate',
        emailPlaceholder: 'teammate@fremove.com',
        sendInviteBtn: 'Send invite',
        member: 'Team member',
        role: 'Role',
        status: 'Status',
        manage: 'Actions',
        makeAdmin: 'Make admin',
        pauseAccess: 'Pause',
        invitedToast: (email) => `Invite sent to ${email}.`,
      },
      caseModal: {
        actionsTitle: 'Case steps & owner',
        assignedTo: 'Assigned to:',
        unassignedPool: 'Not assigned yet',
        draftNoticeBtn: 'Draft takedown letter',
        actionNotePlaceholder: 'Optional note for this update...',
        logSubmissionTitle: 'Save platform report details',
        channels: {
          platform_portal: 'Platform help form',
          web_form: 'Website form',
          email: 'Abuse / legal email',
        },
        extRefPlaceholder: 'Platform ticket # (e.g. IG-99104)',
        subSummaryPlaceholder: 'Short summary of what was sent...',
        saveSubmissionBtn: 'Save report log',
        submissionSaved: 'Platform report saved.',
        verifyTitle: 'Check if link is still live',
        runUrlCheck: 'Check link now',
        checkingUrl: 'Checking...',
        verNotesPlaceholder: 'Notes on what you saw...',
        saveVerifyBtn: 'Save check',
        verifySaved: 'Result check saved.',
        evidenceTitle: (n) => `Client files (${n})`,
        noEvidence: 'No files uploaded yet.',
        replyClientTitle: 'Message the client',
        replyClientPlaceholder: 'Write an update the client can see...',
        teamNoteTitle: 'Private team note',
        teamNotePlaceholder: 'Note visible only to staff...',
        saveNoteBtn: 'Save note',
        noticeRecorded: (c) => `Report saved for ${c}.`,
        kycSectionTitle: 'Client KYC Identity Verification',
        kycIdDocLabel: 'Government ID',
        kycFacePhotoLabel: 'Face photo',
        kycNoFile: 'No file in vault',
        kycNotePlaceholder: 'Verification decision note (optional)...',
        kycVerifyBtn: 'Verify KYC',
        kycRejectBtn: 'Reject KYC',
        kycResetPendingBtn: 'Set Pending',
        kycUpdatedToast: (status) => `KYC verification updated: ${status}.`,
      },
      noticeModal: {
        eyebrow: 'Takedown letter builder',
        recipientDesk: 'Send to:',
        channels: {
          platform_rights: 'Platform safety desk',
          registrar_whois: 'Domain host / registrar',
          search_deindex: 'Search removal',
          publisher_legal: 'Website publisher',
        },
        packetLabel: 'Letter text (editable, with file list)',
        copyBtn: 'Copy letter',
        copiedBtn: 'Copied',
        downloadTxt: 'Download .txt',
        refPlaceholder: 'Report ticket #',
        recordBtn: 'Save as sent',
        recordingBtn: 'Saving...',
        domainIntel: {
          heading: 'RDAP / DNS & Abuse Contact Lookup',
          lookupPlaceholder: 'Domain or URL (e.g. fake-brand.com)',
          lookupBtn: 'Lookup RDAP/DNS',
          lookingUpBtn: 'Looking up...',
          registrarLabel: 'Registrar & IANA',
          registrarAbuseLabel: 'Registrar abuse email',
          hostingLabel: 'Hosting network / ASN',
          hostingAbuseLabel: 'Hosting abuse email',
          nameserversLabel: 'Nameservers',
          ipsLabel: 'Resolved IPs',
          unavailable: 'Not published',
          emptyNotice: 'No public DNS or RDAP records found for this hostname. Enter a live domain to query.',
          applyToNotice: 'Sync network details into letter',
          copyEmail: 'Copy email',
        },
      },
      auditActivity: {
        title: 'Audit log activity (last 30 days)',
        subtitle: 'Daily security, login, workflow, and administrative changes recorded in audit_logs.',
        refreshBtn: 'Refresh activity chart',
        loading: 'Loading 30-day audit activity...',
        errorText: 'Could not load 30-day audit activity.',
        retryBtn: 'Try again',
        emptyText: 'No matching audit events recorded in the last 30 days.',
        modeStacked: 'Severity',
        modeTotal: 'Total',
        modeAlerts: 'Alerts',
        categoryAll: 'All categories',
        categories: {
          auth: 'Authentication & sessions',
          case_workflow: 'Case workflow',
          payment_billing: 'Payments & billing',
          security_role: 'Roles & security',
          support_privacy: 'Support & privacy',
          deletion: 'Deletions & revocations',
          system_modification: 'System updates',
        },
        stats: {
          totalEvents: '30-day events',
          dailyAverage: 'Daily avg',
          peakDay: 'Peak day',
          alertsCount: 'Warnings & critical',
          activeDays: (active, windowDays) => `${active}/${windowDays} active days`,
        },
        legend: {
          info: 'Routine (info)',
          warning: 'Warning / failed',
          critical: 'Critical admin action',
          totalLine: '7-day trend',
        },
        tooltip: {
          eventsLabel: 'events',
          info: 'Info',
          warning: 'Warning',
          critical: 'Critical',
          deniedOrFailed: 'Denied / failed',
        },
        svgAriaLabel: 'D3 bar chart of daily audit log activity over the last 30 days',
        searchPlaceholder: 'Filter by username or action type...',
        clearSearch: 'Clear',
        entriesHeading: 'Audit log entries',
        matchingCount: (shown, total) => `Showing ${shown} of ${total} matching entries`,
        emptySearchText: 'No audit log entries match that username or action type.',
        showAllBtn: (total) => `Show all (${total})`,
        showFewerBtn: 'Show fewer',
        columns: {
          time: 'Timestamp (UTC)',
          user: 'User',
          action: 'Action type',
          target: 'Target',
          severity: 'Severity',
        },
      },
    },
    admin: {
      brandTitle: 'Central Admin',
      breadcrumbRoot: 'Admin',
      openStaffConsole: 'Staff console',
      openClientWorkspace: 'Client view',
      loadingText: 'Loading Central Admin...',
      loadError: 'Could not load Central Admin.',
      nav: {
        overview: 'Overview',
        customers: 'Clients',
        payments: 'Payments',
        cases: 'Cases',
        support: 'Support',
        requests: 'Privacy requests',
        audit: 'Live activity',
        reports: 'Reports',
        visitors: 'Site visitors',
        roles: 'Staff roles',
      },
      overviewKpis: {
        customers: { label: 'Clients', sub: 'Active client accounts' },
        cases: { label: 'All cases', sub: (att) => `${att} need attention · open / total` },
        payments: { label: 'Payments to check', sub: 'Transfers waiting for approval' },
        support: { label: 'Support queue', sub: 'Open / total help requests' },
        requests: { label: 'Privacy requests', sub: 'Data download & delete requests' },
        inquiries: { label: 'Website messages', sub: 'New messages from the homepage' },
      },
      securityPosture: {
        criticalBadge: 'Action Required · Production Host',
        advisoryBadge: 'Launch Hardening Checklist',
        criticalTitle: 'Preview login code shortcut is still active in production',
        advisoryTitle: 'Production configuration hardening pending before go-live',
        criticalSubtitle:
          'Disable in-browser code previews (ALLOW_DEV_LOGIN_CODE = false) in config.local.php or environment variables immediately so OTP codes are only delivered by email.',
        advisorySubtitle:
          'In-response code previews are helpful during local setup, but must be turned off before deploying to Hostinger alongside Hostinger SMTP and a strong CRON_SECRET.',
        configHint:
          'Copy php-backend/config.local.php.example to config.local.php on Hostinger with ALLOW_DEV_LOGIN_CODE = false, smtp.hostinger.com:465, and a random CRON_SECRET.',
        alerts: {
          dev_login_code_active:
            'In-response verification code preview (ALLOW_DEV_LOGIN_CODE) is currently enabled.',
          smtp_unconfigured: 'Outbound SMTP mail credentials are not configured yet.',
          cron_secret_missing:
            'CRON_SECRET is empty — automated watchlist sweep HTTP cron triggers remain locked.',
        },
        chips: {
          devCodeActive: 'Dev Code Preview: ON',
          smtpMissing: 'SMTP: Not Configured',
          cronMissing: 'CRON_SECRET: Missing',
        },
      },
      gammalSetup: {
        title: 'Gammal Tech Payment Gateway Form Values',
        subtitle:
          'Copy these exact values into your project settings on my.gammal.tech -> Edit Project -> Payments.',
        configuredBadge: 'Gateway Ready',
        pendingBadge: 'Project ID Needed',
        projectNameLabel: 'Project Name / Public Project Name',
        publicNameLabel: 'Public Project Name',
        domainsLabel: 'Allowed Domains',
        verificationFileLabel: 'Domain Verification File Path',
        loginCallbackLabel: 'Login Callback URL',
        paymentCallbackLabel: 'Payment Callback URL *',
        webhookLabel: 'Webhook URL (RS256 Signed JWT)',
        copyBtn: 'Copy',
        copiedBtn: 'Copied',
        showDetailsBtn: 'Show setup values',
        hideDetailsBtn: 'Hide setup values',
        uploadHint:
          'Upload the downloaded gammal-tech.html directly into public_html/ before clicking "Save & Verify" on Gammal Tech.',
        envHint:
          'Add your Gammal Project ID as GAMMAL_PROJECT_ID in config.local.php (or .env) so checkout redirects activate.',
      },
      broadcast: {
        title: 'Send an alert to clients',
        allClients: 'All client accounts',
        subjectPlaceholder: 'Alert title...',
        bodyPlaceholder: 'Write a short update for their Alerts bell...',
        sendBtn: 'Send alert',
        sentToast: 'Alert sent to client workspace.',
      },
      intake: {
        title: 'Recent website messages',
        converted: 'Case opened',
        convertBtn: 'Open case',
        convertedToast: 'Message turned into an active case.',
      },
      customersView: {
        registered: 'Client accounts',
        activeBilling: 'Active invoices / plans',
        needingAttention: 'Cases waiting on client',
        cols: {
          organization: 'Client / Workspace',
          contact: 'Email',
          cases: 'Cases',
          invoices: 'Invoices',
          kyc: 'KYC',
          access: 'Access',
          actions: 'Actions',
        },
        profileBtn: 'Details',
        viewCasesBtn: 'View cases',
        restoreBtn: 'Restore',
        suspendBtn: 'Pause',
      },
      paymentsView: {
        summaryCollected: 'Approved collected',
        summaryPending: 'Pending review',
        summaryApprovedCount: 'Verified receipts',
        ledgerTitle: 'Payment Review Ledger',
        searchPlaceholder: 'Search invoice, client, reference, or method...',
        allStatuses: 'All statuses',
        allMethods: 'All methods',
        reviewedByPrefix: 'Reviewed by',
        cols: {
          invoiceRef: 'Invoice & receipt',
          client: 'Client',
          amount: 'Amount',
          status: 'Status',
          decision: 'Review & approve',
        },
        notePlaceholder: 'Short note...',
        approveBtn: 'Approve',
        rejectBtn: 'Reject',
        previewReceiptBtn: 'Preview receipt',
        downloadReceiptBtn: 'Download receipt',
        noReceiptFile: 'Ref only',
      },
      casesView: {
        searchPlaceholder: 'Search by case #, client, platform, or status...',
        clearOrgFilter: (org) => `Clear filter (${org})`,
        cols: {
          caseNum: 'Case #',
          client: 'Client',
          subject: 'Title',
          platform: 'Platform',
          owner: 'Owner',
          status: 'Status',
          response: 'Timer',
        },
      },
      supportView: {
        cols: {
          ticket: 'Ticket #',
          client: 'Client',
          subject: 'Topic',
          priority: 'Priority',
          status: 'Status',
        },
      },
      requestsView: {
        cols: {
          client: 'Client',
          type: 'Request',
          notes: 'Notes',
          status: 'Status',
          action: 'Action',
        },
        notePlaceholder: 'Note...',
        completeBtn: 'Mark done',
      },
      reportsView: {
        startDate: 'From date',
        endDate: 'To date',
        approvedRevenue: 'Approved total',
        exportCsv: 'Download CSV',
      },
      visitorsView: {
        liveSummary: (online, rpm, country) =>
          `${online} online now · ${rpm} views/min · Top country: ${country}`,
        last7Days: 'Last 7 days',
        last30Days: 'Last 30 days',
        sessions: 'Visits',
        uniqueVisitors: 'Visitors',
        pageViews: 'Page views',
        conversions: 'Messages sent',
        trafficTitle: 'Traffic over the last hour',
        cols: {
          session: 'Visit ID',
          location: 'Location',
          device: 'Device & browser',
          pages: 'First → Last page',
          views: 'Views',
          inquiry: 'Message sent',
        },
        convertedTag: 'Sent',
      },
      rolesView: {
        formTitle: 'Add or update staff role',
        emailPlaceholder: 'team@fremove.com',
        assignBtn: 'Save role',
        cols: {
          email: 'Email',
          role: 'Role',
          status: 'Status',
          manage: 'Action',
        },
        activate: 'Activate',
        suspend: 'Pause',
      },
      profileModal: {
        eyebrow: 'Client details',
        email: 'Email',
        phone: 'Phone',
        workspace: 'Workspace',
        idDoc: 'ID file',
        facePhoto: 'Face photo',
        kycTitle: 'KYC Vault & Verification',
      },
      caseModal: {
        statusControl: 'Change status',
        updateStatusBtn: 'Update status',
        ownerTitle: 'Assigned owner',
        assignBtn: 'Save owner',
        replyTitle: 'Message client',
        replyPlaceholder: 'Write a visible update...',
        sendBtn: 'Send reply',
        privateNoteTitle: 'Private team note',
        privateNotePlaceholder: 'Internal note...',
        saveNoteBtn: 'Save note',
        filingTitle: 'Save platform report',
        refPlaceholder: 'Ticket # (e.g. META-9421)',
        filingNotePlaceholder: 'What was sent...',
        saveFilingBtn: 'Save report',
        verifyTitle: 'Verify outcome',
        verifyNotePlaceholder: 'Check notes...',
        saveVerifyBtn: 'Save check',
        evidenceTitle: (n) => `Uploaded files (${n})`,
      },
      ticketModal: {
        replyPlaceholder: 'Reply to client...',
        sendReply: 'Send reply',
        notePlaceholder: 'Private team note...',
        saveNote: 'Save note',
        saveStatus: 'Update status',
      },
      activityLog: {
        title: 'Live activity log',
        connected: 'Live updates on',
        reconnecting: 'Reconnecting...',
        connecting: 'Connecting...',
        disconnected: 'Disconnected',
        operatorsOnline: (n) => `${n} ${n === 1 ? 'person' : 'people'} online`,
        pause: 'Pause',
        resume: 'Resume',
        resumeQueued: (n) => `Resume (${n} new)`,
        fullLog: 'Full log',
        searchPlaceholder: 'Search by person, action, or item...',
        emptyText: 'No activity matches this filter.',
        cols: {
          time: 'Time',
          area: 'Area',
          summary: 'What happened',
          by: 'By',
          item: 'Item',
          client: 'Client',
        },
        details: {
          eventId: 'Event ID',
          timestamp: 'Time (UTC)',
          actor: 'Person',
          target: 'Target',
        },
      },
    },
    enhancements: {
      quickJump: {
        buttonLabel: 'Quick jump',
        title: 'Quick jump across portal',
        placeholder: 'Type a section name, case ID (e.g. FR-2026-1041), or platform...',
        empty: 'No matching sections or cases.',
        sectionsLabel: 'Sections',
        casesLabel: 'Cases',
        hint: 'Use arrow keys and Enter to jump · Esc to close',
      },
      templates: {
        heading: 'Quick templates',
        subtitle: 'Pick a scenario to pre-fill the right category and helpful details.',
        checklistTitle: 'Case readiness check',
        checkUrlOk: 'Direct link format looks valid',
        checkUrlTodo: 'Add a full link starting with https://',
        checkDescOk: 'Description has clear details',
        checkDescTodo: 'Add at least 15 characters describing the issue',
        checkProofTip: 'After sending, upload a screenshot or ownership proof to speed up review.',
        items: {
          impostor: {
            label: 'Fake / Impostor account',
            sampleTitle: 'Impostor profile using my name and photos',
            sampleDesc:
              'This account is copying my profile photos and messaging people while pretending to be me.',
          },
          private_media: {
            label: 'Private photo / video',
            sampleTitle: 'Private photo or video shared without permission',
            sampleDesc:
              'Private personal media was posted or shared on this channel without my consent.',
          },
          deepfake: {
            label: 'AI / Deepfake content',
            sampleTitle: 'Altered AI video or photo using my face',
            sampleDesc:
              'This post uses an AI-edited face or voice clip impersonating me without permission.',
          },
          brand_clone: {
            label: 'Fake website / Brand clone',
            sampleTitle: 'Clone website imitating our business name and storefront',
            sampleDesc:
              'This website copies our business logo, domain style, or checkout flow to mislead visitors.',
          },
          copyright: {
            label: 'Copyright / Stolen work',
            sampleTitle: 'Re-uploaded original photos or video without permission',
            sampleDesc:
              'Original creative work owned by me was copied and re-posted here without authorization.',
          },
        },
      },
      certificate: {
        downloadBtn: 'Closure certificate (PDF)',
        issueEmailBtn: 'Issue & Email Certificate',
        issueEmailSent: (caseNumber) => `Final Removal Certificate issued & emailed for ${caseNumber}.`,
        printableBtn: 'Official Verification Certificate',
        copySealBtn: 'Copy seal code',
        sealCopied: 'Seal copied',
        printNowBtn: 'Print certificate',
        sealCodeLabel: 'Public verification seal',
        mirrorSummaryLabel: 'Tracked links removed',
        verifyOnlineHint: 'Verify authenticity anytime at /verify',
        title: 'Official Case & Removal Summary',
        subtitle: 'Issued from Full Remove verification records',
        caseNumber: 'Case number',
        client: 'Client',
        platform: 'Platform',
        targetUrl: 'Target link',
        status: 'Current status',
        submitted: 'Submitted',
        updated: 'Last updated',
        filingHeader: 'Platform filing record',
        verificationHeader: 'Latest link verification',
        evidenceHeader: 'Archived proof (SHA-256)',
        noFiling: 'No external platform filing recorded yet.',
        noVerification: 'No live link verification check recorded yet.',
        noEvidence: 'No evidence files attached.',
        toastDownloaded: (caseNumber) => `Saved PDF summary for ${caseNumber}.`,
        downloadReportBtn: 'Download Report',
        evidenceReportTitle: 'Case Evidence & Verification Report',
        workspaceReportTitle: 'Workspace Evidence & Case Dossier',
        generatedAt: 'Generated',
        caseDescription: 'Case summary',
        evidenceCountLabel: (n) => `${n} archived ${n === 1 ? 'item' : 'items'}`,
        evidenceColItem: 'Evidence item & notes',
        evidenceColCategory: 'Category',
        evidenceColIntegrity: 'Integrity & encryption',
        evidenceColRecorded: 'Recorded',
        encryptedVaultLabel: 'AES-256-GCM Vault',
        metadataOnlyLabel: 'Metadata record',
        casesCountLabel: (n) => `${n} ${n === 1 ? 'case' : 'cases'}`,
      },
      watchlist: {
        label: 'URL Watchlist',
        active: 'Watching link',
        paused: 'Watch paused',
        enableBtn: 'Enable URL watch',
        pauseBtn: 'Pause URL watch',
        activeNote: 'Staff are keeping this link on active re-check watch.',
      },
      queueFilters: {
        all: 'All',
        open: 'Open',
        submitted: 'New',
        reviewing: 'Reviewing',
        needs_information: 'Needs info',
        submitted_to_platform: 'With platform',
        resolved: 'Done',
        watched: 'Watchlist',
        sortUrgentSla: 'Urgent SLA first',
        exportCsv: 'Export CSV',
        selectedCount: (n) => `${n} selected`,
        assignMe: 'Assign to me',
        startReview: 'Start review',
        toggleWatch: 'Toggle watch',
        clearSelection: 'Clear',
        bulkUpdated: (n) => `Updated ${n} case(s).`,
        selectAll: 'Select all visible cases',
      },
      recheck: {
        toggleBtn: 'Report content returned / Request re-check',
        title: 'Request a compliance re-check',
        subtitle: 'If the link went back online or a similar copy appeared, let our team review it right away.',
        reasonLabel: 'What happened?',
        reasonPlaceholder: 'Describe why this case needs a second check (min 8 characters)...',
        urlLabel: 'New or reappeared link (optional)',
        urlPlaceholder: 'https://...',
        submitBtn: 'Submit re-check request',
        submittingBtn: 'Submitting...',
        successBanner: (caseNumber) => `Re-check opened for ${caseNumber}. Link added to priority watch.`,
      },
      watchlistSweep: {
        runBtn: 'Run watchlist sweep',
        runningBtn: 'Checking links...',
        monitoredCount: (n) => `${n} watched`,
        summaryBanner: (checked, removed, online, flagged) =>
          `Sweep checked ${checked} watched link(s): ${removed} removed, ${online} still accessible${flagged > 0 ? ` (${flagged} reappeared alert)` : ''}.`,
      },
      quickReplies: {
        heading: 'Quick replies:',
        items: [
          {
            id: 'docs_needed',
            label: 'Need ownership proof',
            text: 'Could you share a clear ID or original ownership proof in the Files tab so we can complete this filing?',
          },
          {
            id: 'filed_platform',
            label: 'Filed with platform',
            text: 'We have submitted your official removal packet to the platform team and are monitoring their response.',
          },
          {
            id: 'verify_removed',
            label: 'Removal confirmed',
            text: 'Good news — our live verification confirmed the reported content is no longer accessible online.',
          },
          {
            id: 'recheck_started',
            label: 'Re-check underway',
            text: 'We reopened your case for priority re-check and enabled active link monitoring.',
          },
        ],
      },
      analytics: {
        title: 'Platform & Category Analytics',
        subtitle: 'Resolution rates, active queues, SLA health, and average turnaround per platform.',
        slaCompliance: 'SLA on-track',
        watchedLinks: 'Watched links',
        overdueCases: 'Overdue SLA',
        resolutionRate: 'Overall resolution',
        byPlatform: 'Cases by platform',
        byCategory: 'Cases by category',
        platformCol: 'Platform',
        totalCol: 'Total',
        resolvedCol: 'Done',
        rateCol: 'Resolution %',
        avgTurnaroundCol: 'Avg time',
        exportPlatformCsv: 'Export platform CSV',
        emptyText: 'No cases in this date range.',
      },
      verifyPage: {
        backHome: 'Back to home',
        eyebrow: 'Public Record Check',
        title: 'Verify a Full Remove certificate seal',
        subtitle: 'Enter a certificate seal code (such as FR-SEAL-1022A4) or case number to check current takedown status without exposing private client data.',
        placeholder: 'Enter seal code (e.g. FR-SEAL-1022A4)',
        verifyBtn: 'Verify record',
        verifyingBtn: 'Checking...',
        privacyNote: 'Client names, emails, and private evidence remain strictly hidden.',
        validBadge: 'Authentic Full Remove case record',
        caseNumber: 'Case number',
        platform: 'Platform',
        status: 'Case status',
        submittedAt: 'Opened on',
        latestCheck: 'Latest live check',
        mirrorsLabel: 'Tracked links removed',
        mirrorsCount: (removed, total) => `${removed} of ${total} removed`,
        notFoundTitle: 'No matching record found',
        notFoundBody: 'Double-check the seal code on your PDF certificate or contact the case owner.',
        openLogin: 'Open client portal',
      },
      caseActivityLog: {
        title: 'Case Activity Log',
        subtitle: 'Historical status updates and administrative actions',
        filters: {
          all: 'All activity',
          status: 'Status updates',
          admin: 'Admin actions',
        },
        allCasesOption: 'All cases',
        searchPlaceholder: 'Search log or ref #',
        sortNewest: 'Newest first',
        sortOldest: 'Oldest first',
        summaryCounts: (total, statusUpdates, adminActions) =>
          `${total} ${total === 1 ? 'entry' : 'entries'} · ${statusUpdates} status · ${adminActions} admin`,
        kinds: {
          status_update: 'Status update',
          admin_action: 'Admin action',
        },
        actors: {
          client: 'Client',
          staff: 'Case Team',
          platform: 'Platform',
          system: 'Watchlist Monitor',
        },
        eventLabels: {
          submitted: 'Case submitted',
          reviewing: 'Investigation started',
          needs_information: 'Information requested',
          approved: 'Approved for filing',
          submitted_to_platform: 'Submitted to platform',
          action_taken: 'Platform action taken',
          resolved: 'Removed / Resolved',
          rejected: 'Case rejected',
          disputed: 'Re-check opened',
          closed: 'Case closed',
          watchlist_monitor: 'URL watchlist updated',
          platform_submission: 'Platform filing submitted',
          platform_response: 'Platform response logged',
          verification_check: 'Live link verification',
          watchlist_sweep: 'Automated watchlist check',
          staff_evidence: 'Staff verification evidence',
          staff_message: 'Team status notice',
          evidence_added: 'Evidence archived',
        },
        empty: 'No activity entries match this filter.',
        openCaseLabel: 'Open case',
        visualStatuses: {
          pending: 'Pending',
          in_progress: 'In Progress',
          resolved: 'Resolved',
          attention: 'Needs Review',
        },
      },
      evidenceDropZone: {
        overviewTitle: 'Attach supporting evidence',
        overviewSubtitle:
          'Upload screenshots, PDFs, or deepfake/extortion video clips directly to an active case via multipart transfer. Files are encrypted with AES-256-GCM and fingerprinted with SHA-256.',
        activeCaseLabel: 'Active case',
        categoryLabel: 'Evidence type',
        titleLabel: 'Document title',
        titlePlaceholder: 'e.g. Deepfake video clip or platform notice screenshot',
        notesPlaceholder: 'Optional context for your case analyst',
        noActiveCases: 'All cases are currently resolved or closed.',
        dropPrompt: 'Drag and drop a PDF, image, or video clip (MP4, WebM, MOV)',
        browseBtn: 'Browse file',
        acceptedFormatsHint: 'PDF, JPEG, PNG, or Video (MP4, WebM, MOV) · Max 25 MB',
        draggingHint: 'Drop file to stage for encrypted multipart upload',
        unsupportedTypeError: 'Only PDF, JPEG, PNG, MP4, WebM, and MOV files are supported.',
        fileTooLargeError: 'File exceeds the 25 MB upload limit.',
        attachBtn: 'Attach to active case',
        attachingBtn: 'Encrypting & uploading...',
        stagedReady: 'Ready for encrypted upload',
      },
    },
    paymentsModule: {
      paymentHistory: {
        title: 'Transaction & Payment History',
        subtitle:
          'Complete ledger of your ZainCash, QiCard, FIB, Gammal Tech, card, and manual payment receipts.',
        refreshBtn: 'Refresh',
        searchPlaceholder: 'Search by invoice #, reference, or note...',
        allMethods: 'All methods',
        allStatuses: 'All statuses',
        totalApproved: 'Approved receipts',
        totalPending: 'Pending confirmation',
        countLabel: 'Transactions',
        emptyTitle: 'No transactions recorded yet',
        emptySubtitle:
          'Completed deposits, installments, and invoice payments will appear here with automatic receipts.',
        loadingError: 'Unable to load payment history.',
        cols: {
          date: 'Date',
          invoice: 'Invoice',
          method: 'Method',
          type: 'Type',
          reference: 'Reference',
          amount: 'Amount',
          status: 'Status',
        },
        methodLabels: {
          zaincash: 'ZainCash',
          qicard: 'QiCard',
          fib: 'FIB (First Iraqi Bank)',
          gammal_pay: 'Gammal Tech',
          gammal_tech: 'Gammal Tech',
          card_gateway: 'Instant Card',
          card_transfer: 'Card Checkout Proof',
          bank_transfer: 'Bank transfer / Wire',
          cash: 'Office Cash',
          manual: 'Manual Receipt',
        },
        typeLabels: {
          full: 'Full bill',
          deposit: 'Deposit',
          installment: 'Installment',
        },
        viewReceiptBtn: 'Receipt',
      },
      payLinks: {
        titleCustomer: 'ZainCash, QiCard & FIB QR Payment Bills',
        titleStaff: 'Client Bill QR Links & WhatsApp Reminders',
        subtitleCustomer:
          'Scan any issued ZainCash, QiCard, or FIB QR code below to send your booking deposit or installment, then submit your transfer reference.',
        subtitleStaff:
          'Generate payable QR checkout links for client deposits or installments across ZainCash, QiCard, or FIB and dispatch bills on WhatsApp.',
        activeWalletsLabel: 'Clinic Settlement Wallets',
        zaincashTitle: 'ZainCash',
        qicardTitle: 'QiCard',
        fibTitle: 'FIB',
        copyWalletBtn: 'Copy wallet',
        copiedBtn: 'Copied',
        createTitle: 'Generate payable QR link',
        invoiceLabel: 'Invoice',
        noUnpaidInvoices: 'All invoices are settled',
        providerLabel: 'Wallet network',
        typeLabel: 'Payment schedule',
        typeFull: 'Full balance',
        typeDeposit: 'Booking deposit',
        typeInstallment: 'Installment',
        depositPercentLabel: 'Deposit %',
        installmentNumberLabel: 'Installment #',
        installmentTotalLabel: 'Total parts',
        amountLabel: 'Amount (USD)',
        remainingLabel: (amt) => `Remaining: ${amt}`,
        whatsappPhoneLabel: 'WhatsApp number',
        whatsappPhonePlaceholder: '+964 780 ...',
        noteLabel: 'Payment note (optional)',
        notePlaceholder: 'e.g. Booking deposit · Phase 1',
        generateBtn: 'Generate QR pay link',
        generatingBtn: 'Creating link...',
        generatedSuccess: (invNum) => `Pay link & QR code ready for ${invNum}.`,
        activeLinksTitle: 'Issued Payment Links & QR Bills',
        emptyLinks:
          'No ZainCash, QiCard, or FIB QR bills have been issued for your account yet. Our billing staff or Central Admin will issue one when a deposit or installment is scheduled.',
        statusLabels: {
          pending: 'Awaiting payment',
          paid: 'Paid · Receipt posted',
          cancelled: 'Cancelled',
          expired: 'Expired',
        },
        copyPayLinkBtn: 'Copy link',
        openPayPageBtn: 'Open pay page',
        sendWhatsAppBtn: 'Send bill on WhatsApp',
        sendReminderBtn: 'Send WhatsApp reminder',
        remindedCount: (n) => `${n} sent`,
        cancelLinkBtn: 'Cancel',
        settledRefLabel: 'Settled ref',
        cancelledToast: 'Payment link cancelled.',
        missingWalletHint: 'Wallet address not configured yet by a core administrator.',
        customerNotice:
          'Only Central Admin and Staff Console operators generate official ZainCash, QiCard, and FIB QR bills. Scan the QR code, transfer the exact amount to the wallet shown, and submit your transaction reference below.',
        submitTransferTitle: 'Submit payment via scanned QR',
        txRefPlaceholder: 'Ref # (e.g. ZC-884210)',
        payerNamePlaceholder: 'Sender name (optional)',
        submitTransferBtn: 'Submit & confirm payment',
        submittingTransferBtn: 'Confirming...',
        settledSuccess: (invNum) =>
          `Transfer submitted and receipt auto-posted for ${invNum}.`,
      },
      walletSettings: {
        title: 'Clinic ZainCash, QiCard & FIB Wallets',
        subtitle:
          'Configure the official clinic wallet destinations shown on client QR links and remote deposit checkout pages.',
        roleBadgeAdmin: 'Core Admin · Editable',
        roleBadgeLocked: 'Core Admins Only',
        lockedNotice:
          'Only core administrators (Owner or Admin role) may modify clinic ZainCash, QiCard, and FIB wallet addresses.',
        zaincashWalletLabel: 'ZainCash Wallet Number / Merchant ID',
        zaincashWalletPlaceholder: '0780 558 6584',
        zaincashTitleLabel: 'ZainCash Display Label',
        qicardWalletLabel: 'QiCard Card / Wallet Account',
        qicardWalletPlaceholder: '6218 0041 9204 8812',
        qicardTitleLabel: 'QiCard Display Label',
        fibWalletLabel: 'FIB Account / IBAN / Card ID',
        fibWalletPlaceholder: '4490 1280 0031 7742',
        fibTitleLabel: 'FIB Display Label',
        currencyLabel: 'Currency',
        instructionsLabel: 'Payer Settlement Instructions',
        instructionsPlaceholder: 'Instructions shown on the remote QR pay page...',
        lastUpdatedLabel: (by) => `Last updated by ${by}`,
        saveBtn: 'Save Clinic Wallets',
        savingBtn: 'Saving wallets...',
        savedSuccess: 'Clinic ZainCash, QiCard & FIB wallet addresses updated.',
      },
      publicPayPage: {
        eyebrow: 'Full Remove Remote Settlement',
        loadingText: 'Loading payment details...',
        notFoundTitle: 'Payment link unavailable',
        notFoundSubtitle:
          'This payment link does not exist or may have been revoked. Please contact billing for a fresh QR link.',
        backHomeBtn: 'Return home',
        portalBtn: 'Client portal',
        billSummaryTitle: 'Invoice & Balance Summary',
        invoiceLabel: 'Invoice',
        caseLabel: 'Case',
        serviceLabel: 'Service',
        clientLabel: 'Account',
        totalBillLabel: 'Invoice total',
        alreadyPaidLabel: 'Already paid',
        remainingLabel: 'Remaining balance',
        amountDueNowLabel: 'Due on this link',
        destinationTitle: 'Transfer Destination & QR',
        scanQrHint: 'Scan QR or copy the wallet number below to transfer the exact USD amount.',
        copyWalletBtn: 'Copy wallet',
        confirmTitle: 'Confirm Transfer & Auto-Post Receipt',
        confirmSubtitle:
          'After completing your ZainCash, QiCard, or FIB transfer, enter your transaction reference ID to automatically post your receipt.',
        txRefLabel: 'ZainCash / QiCard / FIB transaction reference',
        txRefPlaceholder: 'e.g. ZC-984122, QI-774011, or FIB-440291',
        payerNameLabel: 'Sender name (optional)',
        payerNamePlaceholder: 'Name on wallet transfer',
        submitBtn: 'Confirm payment & post receipt',
        submittingBtn: 'Posting receipt...',
        settledTitle: 'Payment Confirmed & Receipt Posted',
        settledSubtitle:
          'Your receipt has been automatically approved and credited to the invoice balance.',
        alreadySettledNote: 'This payment link was already settled and receipted.',
        receiptIdLabel: 'Receipt ID',
        postedStatusLabel: 'Receipt status',
        autoApprovedTag: 'Auto-Approved',
        cancelledBanner: 'This payment link has been cancelled and can no longer accept payments.',
        expiredBanner: 'This payment link has expired. Please request an updated WhatsApp bill link.',
      },
      systemControls: {
        heading: 'Core Admin · Payment Methods & Case Intake',
        subtitle:
          'Activate or deactivate ZainCash, QiCard, FIB, and Gammal Tech individually for customers, or temporarily pause new case submissions.',
        roleLockedNotice:
          'Only core administrators (Owner / Operations Admin) can modify active payment methods or pause new case submissions.',
        paymentMethodsTitle: 'Customer-Facing Payment Gateways & Wallets',
        paymentMethodsHint:
          'Toggle each method independently. Deactivated methods are immediately hidden from customers and blocked on submission.',
        otherMethodsTitle: 'Additional Manual Options',
        methodActiveBadge: 'Active · Visible to clients',
        methodPausedBadge: 'Deactivated · Hidden from clients',
        activateBtn: 'Activate',
        deactivateBtn: 'Deactivate',
        gammalReadyBadge: 'Gateway Configured',
        gammalNeedsConfigBadge: 'Requires GAMMAL_PROJECT_ID',
        caseIntakeTitle: 'New Case Submissions',
        caseIntakeHint:
          'Temporarily pause new case submissions without affecting active cases, client messages, or pending invoice payments.',
        intakeOpenBadge: 'Accepting New Cases',
        intakePausedBadge: 'Temporarily Paused',
        pauseIntakeBtn: 'Pause New Cases',
        resumeIntakeBtn: 'Resume New Cases',
        pauseMessageLabel: 'Temporary pause notice shown to clients (optional)',
        pauseMessagePlaceholder:
          'e.g. New case intake is paused temporarily for capacity balancing. Existing cases continue normally.',
        savePauseNoteBtn: 'Save Notice',
        savedMethodToast: (label, enabled) =>
          `${label} ${enabled ? 'activated and visible to customers' : 'deactivated and hidden from customers'}.`,
        savedIntakeToast: (paused) =>
          paused
            ? 'New case submissions paused temporarily.'
            : 'New case submissions resumed for customers.',
        clientNoMethodsTitle: 'Payment methods are temporarily unavailable',
        clientNoMethodsBody:
          'An administrator has temporarily paused online and manual payment channels. Please message Support for assistance.',
        clientPausedTitle: 'New Case Submissions Temporarily Paused',
        clientPausedDefaultBody:
          'New case submissions are temporarily paused by Core Administration. Existing active cases and pending invoice payments continue normally.',
        clientPausedBadge: 'Intake Paused',
      },
    },
    workflowPipeline: {
      heading: '4-Step Case Workflow',
      stages: {
        submitted: '1. Case submitted',
        payment: '2. Pay invoice',
        processing: '3. Staff processing',
        finished: '4. Finish process',
      },
      stageStates: {
        submittedDone: 'Submitted by client',
        paymentPaid: 'Invoice paid',
        paymentDue: (amount) => `Pay ${amount} due`,
        paymentPendingReview: 'Payment awaiting review',
        processingLocked: 'Locked until paid',
        processingReady: 'Unlocked · ready for staff',
        processingActive: 'Staff processing',
        processingDone: 'Processed by staff',
        processingRejected: 'Closed without approval',
        finishedDone: 'Process finished',
        finishedUpcoming: 'Awaiting completion',
        finishedRejected: 'Closed',
      },
      packageFieldLabel: 'Service plan & invoice amount',
      packageFieldHint: 'An invoice for this service is generated automatically when you submit so you can proceed directly to payment.',
      submitNextStepNote: 'Next step after submitting: pay the generated invoice to unlock staff processing.',
      createdPayRedirect: (caseNum, invNum, amount) =>
        `Case ${caseNum} submitted. Invoice ${invNum} (${amount}) is ready — pay below to unlock staff processing.`,
      payInvoiceCta: (amount) => `Pay invoice (${amount})`,
      payStepBannerTitle: (caseNum, invNum) => `Step 2 of 4 · Pay ${invNum} for ${caseNum}`,
      payStepBannerBody: 'Complete payment below using Card, Gammal Tech, or ZainCash / QiCard / FIB to unlock staff case processing.',
      staffPaymentCol: 'Payment',
      staffPaymentPaid: 'Paid',
      staffPaymentDue: 'Awaiting payment',
      staffPaymentReview: 'Pending review',
      staffGateBlockedTitle: 'Waiting for Step 2 (Client Invoice Payment)',
      staffGateBlockedPending: 'Client submitted payment proof and is awaiting Core Admin approval before processing actions unlock.',
      staffGateBlockedUnpaid: (invNum) =>
        `Staff processing is locked until the client pays invoice ${invNum}.`,
      finishProcessBtn: 'Finish process',
      finishProcessHint: 'Completes Step 4 and marks the case resolved with final confirmation.',
      adminStatusLockedNote: 'Processing statuses remain locked until the client invoice is paid or approved.',
    },
    guidedFlow: {
      stageBadge: (step, total) => `Stage 0${step} of 0${total}`,
      timelineAriaLabel: 'Client case onboarding and activation progress',
      steps: [
        { step: 1, id: 'portal', title: 'Client Portal', desc: 'Verified access' },
        { step: 2, id: 'new_request', title: 'New Request', desc: 'Submit case details' },
        { step: 3, id: 'payment', title: 'Payment', desc: 'Select method & proof' },
        { step: 4, id: 'approval', title: 'Payment Approval', desc: 'Verification lock' },
        { step: 5, id: 'workspace', title: 'Workspace & Monitor', desc: 'Live case tracking' },
      ],
      stepStates: {
        done: 'Completed',
        active: 'Current stage',
        pendingApproval: 'Under review',
        locked: 'Locked',
        upcoming: 'Next',
      },
      requestStage: {
        eyebrow: 'Stage 02 · Case Submission',
        title: 'Submit your removal request',
        subtitle: 'Fill in the offending content link and choose your removal service plan. Your workspace will proceed straight to invoice settlement next.',
        isolatedNotice: 'Guided flow active: complete your case request and payment approval before monitoring modules unlock.',
        submitCta: 'Submit Request & Continue to Payment',
        submittingCta: 'Submitting request...',
        proofUploadLabel: 'Initial screenshot or proof (optional)',
        proofUploadHint: 'PNG, JPG, PDF, or MP4 up to 25 MB — encrypted immediately into your case vault.',
        proofAttachBtn: 'Attach proof file',
        proofPreviewBtn: 'Preview',
        proofClearBtn: 'Remove',
        proofErrorUnsupported: 'Please upload PNG, JPG, PDF, MP4, WebM, or MOV proof files.',
        proofErrorSize: 'Initial proof file exceeds the 25 MB limit.',
        authTitle: 'Authority to Act & Takedown Authorization',
        authCheckboxLabel: 'I confirm I am the affected person or authorized representative, authorize Full Remove to prepare and file DMCA, privacy, or impersonation takedown notices on my behalf, and certify the information above is accurate.',
        authSignerLabel: 'Full legal name for takedown authorization',
        authSignerPlaceholder: 'Type your full name as authorization signature',
        authRequiredError: 'Please check the Takedown Authorization consent box before submitting.',
        authBadgeDone: 'Signed Takedown Authority',
      },
      paymentStage: {
        eyebrow: 'Stage 03 · Payment Submission',
        title: 'Complete your invoice payment',
        subtitle: 'Choose full payment or a deposit/installment plan, select your payment channel, and submit your transfer reference with an optional receipt screenshot or PDF.',
        invoiceSummaryLabel: 'Issued Invoice',
        caseRefLabel: 'Case Reference',
        servicePlanLabel: 'Service Plan',
        totalDueLabel: 'Total Invoice',
        payingNowLabel: 'Due Now',
        remainingAfterLabel: 'Remaining Later',
        planTitle: '1. Choose settlement option',
        planHint: 'Pay in full or start case processing right away with an approved deposit or installment.',
        planFull: 'Full Settlement',
        planFullSub: '100% paid at once',
        planDeposit50: '50% Deposit',
        planDeposit50Sub: 'Unlock case, pay 50% later',
        planDeposit30: '30% Starter Deposit',
        planDeposit30Sub: 'Minimum upfront activation',
        planInstallment3: '3-Part Installment',
        planInstallment3Sub: '1st of 3 equal payments',
        planPayLinkLabel: 'Staff Pay Link',
        selectMethodTitle: '2. Select payment method',
        selectMethodHint: 'Choose one channel to view exact destination details and submit your receipt proof.',
        methods: {
          zaincash: { label: 'ZainCash Wallet', sub: 'Mobile transfer & ref' },
          qicard: { label: 'QiCard', sub: 'Card wallet transfer' },
          fib: { label: 'FIB Bank', sub: 'First Iraqi Bank QR/ID' },
          bank_transfer: { label: 'Bank Wire', sub: 'IBAN / SWIFT transfer' },
          card_transfer: { label: 'Card Checkout', sub: 'Cardholder & auth code' },
          cash: { label: 'Office Cash', sub: 'Receipt voucher #' },
          gammal_tech: { label: 'Gammal Tech', sub: 'Hosted online gateway' },
        },
        walletDestinationLabel: 'Official settlement account / number',
        copyWalletBtn: 'Copy account',
        copiedWalletBtn: 'Copied',
        txRefLabel: 'Transaction / receipt reference',
        txRefPlaceholder: 'Enter transfer ID, receipt #, or wallet confirmation code',
        cardAuthPlaceholder: 'Card authorization code / last 4 digits reference (e.g. AUTH-4242)',
        payerNameLabel: 'Payer / sender name',
        payerNamePlaceholder: 'Name on sending wallet, bank account, or card',
        receiptUploadLabel: 'Upload payment receipt screenshot or PDF (recommended)',
        receiptUploadHint: 'PNG, JPG, WebP, or PDF up to 15 MB — encrypted in vault for instant Core Admin verification.',
        receiptSelectBtn: 'Attach receipt screenshot / PDF',
        receiptPreviewBtn: 'Preview receipt',
        receiptClearBtn: 'Remove',
        receiptErrorType: 'Receipt must be PNG, JPG, WebP, or PDF.',
        receiptErrorSize: 'Receipt file exceeds the 15 MB maximum.',
        notesLabel: 'Additional payment details (optional)',
        notesPlaceholder: 'Transfer time, branch, or extra verification note...',
        submitProofBtn: 'Submit Payment Details for Approval',
        submittingProofBtn: 'Submitting payment...',
        rejectedTitle: 'Previous payment proof could not be confirmed',
        rejectedFallback: 'Please double-check your transfer reference and resubmit payment details.',
        submittedSuccess: (ref) => `Payment proof (${ref}) submitted. Your workspace is awaiting Core Admin approval.`,
        viewStatementBtn: 'View / Print Invoice',
      },
      approvalStage: {
        eyebrow: 'Stage 04 · Payment Approval Lock',
        lockTitle: 'Workspace locked until payment approval',
        lockSubtitle: 'We received your payment details. For security and operational verification, your workspace and live case monitoring remain locked until Core Admin approves this payment completely.',
        statusLabel: 'Verification status',
        statusPending: 'Awaiting Core Admin approval',
        autoCheckingNote: 'Status updates automatically every 8 seconds',
        checkNowBtn: 'Check approval status',
        checkingBtn: 'Checking...',
        receiptSummaryTitle: 'Submitted payment dossier',
        invoiceCol: 'Invoice',
        caseCol: 'Case',
        methodCol: 'Payment method',
        refCol: 'Reference',
        amountCol: 'Amount',
        submittedAtCol: 'Submitted',
        receiptFileCol: 'Attached receipt',
        previewReceiptBtn: 'Preview encrypted receipt',
        lockedModulesTitle: 'What unlocks immediately upon approval',
        lockedModulesDesc: 'Full case monitoring timeline, encrypted evidence vault, direct specialist messaging, and automated takedown watchlist tracking.',
        viewStatementBtn: 'View / Print Statement',
        contactSupportBtn: 'Message Billing Desk',
        stillPendingToast: 'Payment is still awaiting Core Admin approval. Please check again shortly.',
      },
      unlockedStage: {
        bannerTitle: 'Payment Approved · Full Workspace & Live Monitoring Unlocked',
        bannerSubtitle: (approvedCount) =>
          `${approvedCount} cleared ${approvedCount === 1 ? 'case is' : 'cases are'} now active for staff processing and continuous removal monitoring.`,
      },
    },
  },

  ar: {
    common: {
      brand: 'Full Remove',
      languageLabel: 'تغيير اللغة',
      signOut: 'تسجيل الخروج',
      refresh: 'تحديث',
      close: 'إغلاق',
      cancel: 'إلغاء',
      save: 'حفظ',
      send: 'إرسال',
      search: 'بحث',
      clear: 'مسح',
      resetFilters: 'إعادة ضبط البحث',
      viewAll: 'عرض الكل',
      exportCsv: 'تصدير CSV',
      exportPdf: 'تصدير PDF',
      download: 'تنزيل',
      loading: 'جارٍ التحميل...',
      noResults: 'لا توجد نتائج مطابقة.',
      unassigned: 'غير معيّن',
      none: 'لا يوجد',
      optional: 'اختياري',
      usd: 'دولار',
      filesCount: (n) => (n === 1 ? 'ملف واحد' : `${n} ملفات`),
    },
    routes: {
      login: 'تسجيل الدخول · Full Remove',
      workspace: 'مساحتي · Full Remove',
      staff: 'لوحة الفريق · Full Remove',
      platformOps: 'الإدارة المركزية · Full Remove',
      verify: 'التحقق من الشهادة · Full Remove',
    },
    statuses: {
      submitted: 'تم الإرسال',
      reviewing: 'قيد المراجعة',
      needs_information: 'بانتظار ردك',
      approved: 'تمت الموافقة',
      submitted_to_platform: 'أُرسل للمنصة',
      action_taken: 'تم الإجراء',
      resolved: 'مكتمل',
      rejected: 'مغلق (غير مقبول)',
      disputed: 'إعادة فحص',
      closed: 'مغلق',
      paid: 'مدفوع',
      unpaid: 'غير مدفوع',
      pending_review: 'بانتظار المراجعة',
      new: 'جديد',
      reviewed: 'تمت المراجعة',
      archived: 'مؤرشف',
      converted: 'فُتحت كحالة',
      open: 'مفتوح',
      in_progress: 'قيد المعالجة',
      waiting_customer: 'بانتظار العميل',
      completed: 'مكتمل',
      confirmed_removed: 'تمت الإزالة',
      still_accessible: 'لا يزال متاحاً',
      redirected: 'تم تحويل الرابط',
      login_required: 'يتطلب تسجيل دخول',
      active: 'نشط',
      suspended: 'موقوف مؤقتاً',
      under_review: 'قيد المراجعة',
      acknowledged: 'تم الاستلام',
      prepared: 'مُجهّز',
      withdrawn: 'مسحوب',
    },
    actions: {
      start_review: 'بدء المراجعة',
      request_info: 'طلب معلومات من العميل',
      request_information: 'طلب معلومات من العميل',
      approve: 'اعتماد الحالة',
      mark_submitted: 'تحديد كمُرسل للمنصة',
      mark_action: 'تم اتخاذ إجراء من المنصة',
      mark_action_taken: 'تم اتخاذ إجراء من المنصة',
      resolve: 'تحديد كمكتمل',
      finish_process: 'إنهاء المعالجة',
      reject: 'إغلاق بدون موافقة',
      reopen: 'إعادة فتح المراجعة',
      reopen_dispute: 'إعادة فتح المراجعة',
      close: 'إغلاق الحالة',
    },
    roles: {
      operations_admin: 'مدير مركزي',
      case_manager: 'مدير حالات',
      support_agent: 'موظف دعم',
      privacy_officer: 'مسؤول خصوصية',
      auditor: 'مدقق',
      owner: 'المالك',
      admin: 'مشرف الفريق',
      analyst: 'مراجع',
      viewer: 'قراءة فقط',
      customer: 'عميل',
      staff: 'فريق العمل',
    },
    sla: {
      completed: 'مكتمل',
      on_track: 'ضمن الوقت',
      due_soon: 'يحتاج متابعة قريباً',
      overdue: 'يحتاج انتباه',
    },
    priorityBadges: {
      high_priority: 'أولوية عالية',
      urgent: 'عاجل',
    },
    thresholdPresets: {
      strict: 'تنبيهات التأخير: ١٢ / ٢٤ ساعة',
      standard: 'تنبيهات التأخير: ٢٤ / ٤٨ ساعة',
      relaxed: 'تنبيهات التأخير: ٤٨ / ٧٢ ساعة',
    },
    phases: {
      investigation: {
        label: 'فحص الإثباتات',
        desc: 'نراجع الروابط والصور وإثبات الهوية أو الملكية.',
      },
      submission: {
        label: 'إرسال البلاغ',
        desc: 'نرسل بلاغ إزالة رسمي إلى المنصة المعنية.',
      },
      pending_verification: {
        label: 'متابعة المنصة',
        desc: 'نتابع الرد ونتحقق مما إذا تمت إزالة المحتوى.',
      },
      resolved: {
        label: 'مكتمل',
        desc: 'تم التحقق من النتيجة وحفظ الملخص النهائي لك.',
      },
    },
    journeyMilestones: {
      submission: { label: 'أُرسل', shortLabel: 'أُرسل' },
      investigation: { label: 'فحص الفريق', shortLabel: 'الفحص' },
      platform_action: { label: 'أُبلغت المنصة', shortLabel: 'البلاغ' },
      verification: { label: 'تم التحقق', shortLabel: 'مكتمل' },
      completed: 'مكتمل',
      actionNeeded: 'يحتاج ردك',
      inProgress: 'قيد التنفيذ',
      pending: 'الخطوة التالية',
    },
    activityCategories: {
      all: 'الكل',
      case_workflow: 'الحالات والملفات',
      payment_billing: 'المدفوعات',
      security_role: 'الفريق والصلاحيات',
      support_privacy: 'الدعم والخصوصية',
      system_modification: 'النظام',
    },
    activityShortTone: {
      case_workflow: 'حالة',
      payment_billing: 'دفع',
      security_role: 'صلاحية',
      support_privacy: 'دعم',
      system_modification: 'نظام',
    },
    login: {
      backHome: 'العودة للرئيسية',
      portalTag: 'بوابة العملاء الخاصة',
      eyebrow: 'الدخول إلى بوابة العميل',
      signInMode: 'تسجيل الدخول',
      registerMode: 'إنشاء حساب',
      title: 'أهلاً بك في Full Remove',
      registerTitle: 'أنشئ حسابك في بوابة العملاء',
      subtitle:
        'سجّل الدخول ببريدك الإلكتروني ورمز التحقق لمرة واحدة لمتابعة مسار الحماية الخاص بك.',
      registerSubtitle:
        'أنشئ حساب العميل الخاص بك برمز تحقق عبر البريد الإلكتروني ثم قدّم طلب الإزالة مباشرة.',
      fullNameLabel: 'الاسم الكامل',
      fullNamePlaceholder: 'الاسم الكامل أو اسم المكتب',
      phoneLabel: 'الهاتف / واتساب',
      phonePlaceholder: '+964 7xx xxx xxxx',
      emailLabel: 'بريدك الإلكتروني',
      emailPlaceholder: 'you@example.com',
      sendCode: 'إرسال رمز التحقق لمرة واحدة',
      sendingCode: 'جارٍ الإرسال...',
      codeSentToast: (email) => `تم إنشاء رمز دخول لمرة واحدة للبريد ${email}.`,
      devCodePrefix: 'رمز الدخول الخاص بك:',
      codeLabel: 'رمز التحقق من ٦ أرقام',
      signInBtn: 'المتابعة إلى البوابة',
      signingInBtn: 'جارٍ التحقق...',
      changeEmail: 'تغيير البريد',
      networkErrorStart: 'تعذر الاتصال بالخادم. حاول مرة أخرى.',
      networkErrorVerify: 'تعذر التحقق من الرمز الآن. حاول مرة أخرى.',
      codeSendFailed: 'تعذر إرسال رمز الدخول.',
      codeInvalid: 'الرمز غير صحيح أو منتهي الصلاحية.',
      securityNote: 'تبقى جلستك محمية باستخدام رموز موقّعة وملفات تعريف ارتباط آمنة.',
    },
    workspace: {
      roleLabel: 'مساحة العميل',
      breadcrumbRoot: 'مساحتي',
      switchToStaff: 'فتح لوحة الفريق',
      openMenu: 'فتح القائمة',
      newCaseBtn: '+ حالة جديدة',
      loadingText: 'جارٍ تحميل مساحتك...',
      loadError: 'تعذر تحميل مساحة العمل.',
      nav: {
        overview: 'نظرة عامة',
        cases: 'حالاتي',
        submit: 'طلب جديد',
        packages: 'الخدمات',
        billing: 'المدفوعات',
        support: 'المساعدة والدعم',
        notifications: 'التنبيهات',
        account: 'الملف والخصوصية',
      },
      summary: {
        title: 'ملخص الحالات',
        subtitle: 'حالاتك المفتوحة ومتوسط سرعة الاستجابة في مكان واحد.',
        resolutionRate: 'المكتمل:',
        ofTotal: (resolved, total) => `${resolved} من ${total}`,
        activeCasesLabel: 'الحالات المفتوحة',
        outOfTotal: (total) => `من أصل ${total} حالة`,
        awaitingReply: (n) => `${n} بانتظار ردك`,
        avgTimeLabel: 'متوسط الوقت',
        acrossSubmissions: (total) => `متوسط الوقت عبر ${total} حالة`,
        resolvedAvg: (val) => `متوسط المكتمل: ${val}`,
      },
      kpis: {
        total: { label: 'كل الحالات', note: 'جميع الطلبات المرسلة' },
        inProgress: { label: 'قيد التنفيذ', note: 'مع الفريق أو المنصة' },
        needsAttention: { label: 'يحتاج ردك', note: 'بانتظار معلومات إضافية' },
        resolved: { label: 'مكتمل', note: 'تم التحقق والإغلاق' },
      },
      search: {
        globalPlaceholder: 'ابحث في الحالات برقم الحالة أو العنوان أو الحالة...',
        globalAriaLabel: 'بحث شامل في الحالات برقم الحالة أو العنوان أو الحالة',
        viewMatchesBtn: (count) => `عرض (${count})`,
        overviewPlaceholder: 'تصفية برقم الحالة أو العنوان أو الحالة (مثل FR-2026-1038)...',
        casesPlaceholder: 'ابحث برقم الحالة أو العنوان أو الحالة...',
        activeOnly: 'المفتوحة فقط',
        allCases: 'كل الحالات',
        allStatuses: 'كل الحالات',
        shownCount: (shown, total) => `عرض ${shown} من ${total}`,
        noMatch: (q) => `لا توجد حالات مطابقة لـ "${q}".`,
        sortNewest: 'الأحدث أولاً',
        sortOldest: 'الأقدم أولاً',
        sortCaseAz: 'رقم الحالة أ–ي',
        sortStatus: 'حسب الحالة',
      },
      overview: {
        activeCasesTitle: 'حالاتك',
        recentUpdatesTitle: 'آخر التحديثات',
        noActivityYet: 'لا توجد تحديثات بعد.',
      },
      tracker: {
        detailEyebrow: 'المرحلة الحالية',
        overviewTitle: 'تقدّم الحالات والسجل الزمني',
        overviewSubtitle: 'تابع كل خطوة من فحص الإثباتات حتى التأكيد النهائي.',
        liveActive: 'التحديث المباشر متصل',
        reconnecting: 'إعادة الاتصال...',
        connecting: 'جارٍ الاتصال...',
        syncedAt: (t) => `آخر تحديث ${t} UTC`,
        oldestFirst: 'الأقدم ← الأحدث',
        newestFirst: 'الأحدث أولاً',
        emptyText: 'أرسل طلباً جديداً لمتابعة جميع الخطوات والتحديثات هنا.',
        activityLogTitle: 'سجل الخطوات',
        eventsCount: (n) => (n === 1 ? 'تحديث واحد' : `${n} تحديثات`),
        showFewer: 'عرض أقل',
        showAllEvents: (n) => `عرض كل ${n} التحديثات`,
        noEvents: 'لا توجد تحديثات مسجلة بعد.',
        pendingOver: (duration, hours) => `بانتظار ${duration} (أكثر من ${hours} ساعة)`,
        journeyHeading: 'مسار الحالة من البداية للنهاية',
      },
      alerts: {
        ariaLabel: 'تنبيهات الحالات',
        urgentInput: 'يحتاج ردك',
        resolved: 'مكتمل',
        statusAlerts: 'التنبيهات',
        popoverTitle: 'تحديثات الحالات',
        popoverSummary: (u, r) => `${u} بانتظار ردك · ${r} مكتمل`,
        resolvedNote: 'تم الفحص والإنجاز',
        emptyAlerts: 'لا توجد تنبيهات عاجلة حالياً.',
        unreadCount: (n) => `${n} تنبيهات غير مقروءة`,
        viewAllAlerts: 'عرض كل التنبيهات',
        viewResolution: 'عرض النتيجة',
        replyNow: 'الرد الآن',
        dismiss: 'إخفاء',
        removedBadge: 'تمت إزالة المحتوى',
        removedTitle: 'تمت إزالة المحتوى بنجاح',
        removedBannerDesc: 'تم التحقق من إزالة المحتوى. شهادة الإغلاق الخاصة بك جاهزة للتنزيل.',
      },
      casesTable: {
        caseNum: 'رقم الحالة',
        subject: 'العنوان',
        platform: 'المنصة',
        files: 'الملفات',
        journey: 'التقدم',
        status: 'الوضع',
        response: 'المتابعة',
      },
      submitForm: {
        title: 'بدء حالة جديدة',
        subtitle:
          'أضف الرابط واشرح ما حدث. يمكنك إرفاق لقطات الشاشة والملفات مباشرة بعد إنشاء الحالة.',
        caseTitleLabel: 'عنوان مختصر',
        caseTitlePlaceholder: 'مثال: حساب مزيف باسمي على إنستغرام',
        platformLabel: 'التطبيق أو الموقع',
        platformPlaceholder: 'Instagram، TikTok، موقع إلكتروني...',
        urlLabel: 'رابط المحتوى',
        categoryLabel: 'ما نوع المشكلة؟',
        categories: {
          impersonation: 'حساب مزيف أو انتحال شخصية',
          deepfake: 'فيديو مزيف أو تعديل بالذكاء الاصطناعي',
          extortion: 'ابتزاز أو تهديد',
          copyright: 'صور أو أعمال مسروقة',
          privacy: 'نشر معلومات أو صور خاصة',
          harassment: 'مضايقة أو منشورات مسيئة',
          other: 'مشكلة محتوى أخرى',
        },
        detailsLabel: 'اشرح ما حدث',
        detailsPlaceholder: 'أضف أي تفاصيل تساعد فريقنا على مراجعة الحالة بسرعة...',
        submitBtn: 'إرسال الطلب',
        readinessEyebrow: 'فحص الجاهزية',
        targetSla: 'أول مراجعة',
        whereWeReport: 'جهة البلاغ',
        suggestedService: 'الخدمة المناسبة',
        checklistTitle: 'ما يساعدنا أكثر',
        createdBanner: (caseNum) => `تم إنشاء الحالة ${caseNum}. يمكنك الآن رفع الصور أو الإثباتات داخلها.`,
        createFailed: 'تعذر إنشاء الحالة. تأكد من إدخال العنوان والرابط بشكل صحيح.',
      },
      packagesTab: {
        formTitle: 'اختيار خدمة لحالة مفتوحة',
        attachBtn: 'إنشاء فاتورة',
        firstReview: (h) => `أول مراجعة خلال ${h} ساعة`,
        selectBtn: 'اختر الخدمة',
        invoiceGenerated: (invNum, amt) => `تم إنشاء الفاتورة ${invNum} بمبلغ ${amt}.`,
      },
      billingTab: {
        cardTitle: 'الدفع بالبطاقة',
        autoVerified: 'تأكيد فوري',
        selectUnpaidInvoice: 'اختر فاتورة غير مدفوعة',
        cardHolderPlaceholder: 'الاسم على البطاقة',
        cardLast4Placeholder: 'آخر ٤ أرقام (مثال: 4242)',
        payNowBtn: 'ادفع الآن',
        payingBtn: 'جارٍ التأكيد...',
        manualTitle: 'تحويل بنكي أو دفع في المكتب',
        selectInvoice: 'اختر الفاتورة',
        methods: {
          bank_transfer: 'حوالة بنكية',
          cash: 'إيصال دفع نقدي',
          manual: 'رقم إيصال آخر',
        },
        receiptCodePlaceholder: 'رقم إيصال التحويل أو المرجع',
        submitProofBtn: 'إرسال إثبات الدفع',
        searchPlaceholder: 'ابحث في الفواتير...',
        sortNewest: 'الأحدث أولاً',
        sortAmountHigh: 'الأعلى مبلغاً',
        sortAmountLow: 'الأقل مبلغاً',
        sortStatus: 'الحالة',
        summaryTotalBilled: 'إجمالي الفواتير',
        summaryPaid: 'المدفوع المعتمد',
        summaryRemaining: 'المتبقي للسداد',
        summaryPending: 'قيد المراجعة',
        cols: {
          invoice: 'الفاتورة',
          caseNum: 'رقم الحالة',
          service: 'الخدمة',
          amount: 'المبلغ',
          balance: 'المتبقي',
          status: 'الحالة',
          receipt: 'الإيصال',
        },
        viewPrint: 'عرض / طباعة',
        statementEyebrow: 'إيصال Full Remove',
        billedAccount: 'حساب العميل',
        statusDate: 'الحالة والتاريخ',
        printBtn: 'طباعة الإيصال',
        cardSuccess: (ref, invNum) => `تم تأكيد الدفع (${ref}) — الفاتورة ${invNum} مدفوعة الآن.`,
        manualSuccess: (ref) => `تم إرسال الإيصال ${ref} للمراجعة والتأكيد.`,
        gammalTitle: 'الدفع الإلكتروني عبر Gammal Tech',
        gammalBadge: 'تحقق RS256 · USD / بطاقة / محفظة',
        gammalDesc:
          'أكمل الدفع بأمان عبر بوابة Gammal Tech الرسمية ليتم توثيق الفاتورة تلقائياً فور العودة.',
        gammalPayBtn: 'ادفع الآن عبر Gammal Tech',
        gammalRedirecting: 'جارٍ التحويل إلى بوابة Gammal Tech...',
        gammalNotConfiguredNote:
          'البوابة بانتظار إضافة GAMMAL_PROJECT_ID في ملف config.local.php على الاستضافة.',
        gammalProjectLabel: 'معرّف المشروع',
        gammalCurrencyLabel: 'العملة',
        gammalPublicKeyLabel: 'المفتاح العام',
        gammalKeyReady: 'مفتاح RS256 جاهز',
        gammalKeyViaUrl: 'التحقق عبر الرابط',
        gammalNotSet: 'غير مضبوط',
        gammalAmountLabel: 'قيمة الفاتورة',
        gammalViewKeyBtn: 'عرض المفتاح العام',
        gammalHideKeyBtn: 'إخفاء المفتاح العام',
      },
      paymentSuccessPage: {
        verifyingTitle: 'جارٍ التحقق من عملية الدفع عبر Gammal Tech',
        verifyingSubtitle: 'يتم فحص التوقيع الرقمي لرمز الدفع مع خوادم Gammal Tech...',
        verifiedTitle: 'تم توثيق الدفع وسداد الفاتورة',
        verifiedSubtitle: 'تم تسجيل الفاتورة كمدفوعة وتحديث أولوية الحالة الخاصة بك.',
        alreadyProcessedNote: 'تم التحقق من هذه المعاملة وتسويتها مسبقاً.',
        failedTitle: 'تعذّر إكمال التحقق من الدفع',
        missingTokenNote:
          'لم يتم العثور على payment_token في الرابط. يرجى إتمام الدفع من قسم المدفوعات في مساحتك.',
        authRequiredTitle: 'سجّل الدخول لربط عملية الدفع بحسابك',
        authRequiredBody:
          'تم حفظ رمز الدفع بأمان. يرجى تسجيل الدخول لتأكيد ملكية الفاتورة واعتماد السداد.',
        signInBtn: 'تسجيل الدخول وتأكيد الدفع',
        retryVerifyBtn: 'إعادة التحقق',
        returnWorkspaceBtn: 'العودة إلى مدفوعات المساحة',
        invoiceLabel: 'الفاتورة',
        txnLabel: 'رقم المعاملة',
        amountLabel: 'المبلغ المدفوع',
        statusLabel: 'حالة البوابة',
      },
      supportTab: {
        formTitle: 'اسأل فريق الدعم',
        subjectPlaceholder: 'بماذا يمكننا مساعدتك؟',
        categories: {
          takedown: 'سؤال عن حالة',
          billing: 'المدفوعات والفواتير',
          general: 'استفسار عام',
        },
        priorities: {
          normal: 'عادي',
          high: 'عاجل',
        },
        msgPlaceholder: 'اكتب رسالتك هنا...',
        createBtn: 'إرسال الرسالة',
        replyPlaceholder: 'اكتب رداً...',
        replyBtn: 'إرسال',
        emptyTickets: 'لا توجد طلبات دعم بعد.',
        createdBanner: (tNum) => `تم إرسال طلب الدعم ${tNum}.`,
        replyPosted: 'تم إرسال الرد.',
      },
      notificationsTab: {
        title: (unread) => `التنبيهات (${unread} غير مقروءة)`,
        markAllRead: 'تحديد الكل كمقروء',
        markRead: 'تحديد كمقروء',
        empty: 'لا توجد تنبيهات حالياً.',
      },
      accountTab: {
        profileTitle: 'بيانات التواصل والتحقق المشفّر (KYC)',
        fullNamePlaceholder: 'الاسم الكامل',
        phonePlaceholder: 'رقم الهاتف أو واتساب',
        idDocPlaceholder: 'وثيقة الهوية / جواز السفر (PDF, JPG, PNG)',
        photoPlaceholder: 'صورة التحقق الشخصية (JPG, PNG, WebP)',
        idDocUploadLabel: 'وثيقة الهوية / جواز السفر (مشفرة بـ AES-256-GCM)',
        facePhotoUploadLabel: 'صورة الوجه للتحقق (مشفرة بـ AES-256-GCM)',
        kycHint: 'تُخزّن الملفات مشفّرة في الخزنة الأمنية. رفع وثيقة جديدة يعيد حالة التحقق إلى قيد المراجعة.',
        kycFileLimitError: 'حجم ملف التحقق يتجاوز الحد الأقصى المسموح به (10 ميجابايت).',
        kycFileTypeError: 'صيغة ملف غير مدعومة. استخدم PDF/JPEG/PNG للهوية أو JPEG/PNG/WebP لصورة الوجه.',
        kycEncryptedBadge: 'خزنة AES-256-GCM',
        kycDownloadBtn: 'تنزيل النسخة المشفّرة',
        kycClearBtn: 'إزالة',
        kycStatusLabel: 'حالة التحقق من الهوية (KYC)',
        kycReviewedNoteLabel: 'ملاحظة المراجع',
        kycStatuses: {
          pending: 'بانتظار التحقق',
          verified: 'تم التحقق',
          rejected: 'مرفوض',
        },
        saveProfileBtn: 'حفظ البيانات وملفات التحقق',
        privacyTitle: 'بياناتك وخصوصيتك',
        exportJson: 'تنزيل بياناتي (JSON)',
        requestExport: 'طلب نسخة من جميع بياناتي',
        requestDeletion: 'طلب حذف بيانات حسابي',
        notesPlaceholder: 'ملاحظات إضافية لفريق الخصوصية...',
        submitRequestBtn: 'إرسال الطلب',
        submittedTitle: 'طلبات الخصوصية المرسلة',
        profileSaved: 'تم حفظ بياناتك وملفات الخزنة بنجاح.',
        requestSaved: 'تم إرسال طلب الخصوصية للمراجعة.',
      },
      caseModal: {
        tabs: {
          timeline: 'التحديثات',
          evidence: (n) => `الملفات (${n})`,
          messages: (n) => `الرسائل (${n})`,
        },
        timelineTitle: 'سجل الحالة',
        submissionsTitle: 'البلاغات المرسلة للمنصات',
        verificationsTitle: 'نتائج الفحص',
        uploadTitle: 'رفع مقطع فيديو أو لقطة شاشة أو إثبات',
        evTitlePlaceholder: 'وصف الملف (مثال: مقطع فيديو تزييف أو لقطة شاشة)',
        evCategories: {
          screenshot: 'لقطة شاشة',
          ownership_proof: 'إثبات ملكية',
          identity: 'تأكيد الهوية',
          correspondence: 'رسائل أو بلاغات',
          threat_log: 'سجل تهديد أو ابتزاز',
        },
        attachFileLabel: 'اختر ملفاً (PDF، صورة، أو فيديو MP4/WebM/MOV · حتى 25 ميجابايت)',
        stagedLabel: (name, size) => `جاهز للرفع: ${name} (${size})`,
        previewFile: 'معاينة الملف',
        fileNamePlaceholder: 'اسم الملف (اختياري)',
        refUrlPlaceholder: 'رابط ذو صلة (اختياري)',
        notePlaceholder: 'ملاحظة قصيرة للفريق...',
        saveEvidenceBtn: 'حفظ الملف بأمان',
        decryptDownload: 'تنزيل الملف',
        noEvidence: 'لم يتم رفع ملفات بعد.',
        replyPlaceholder: 'اكتب رسالة لفريق حالتك...',
        sendReplyBtn: 'إرسال',
        noMessages: 'لا توجد رسائل بعد.',
        evidenceSaved: (hash) => `تم حفظ الملف بأمان (مرجع ${hash}).`,
        messageSent: 'تم إرسال رسالتك إلى الفريق.',
      },
      previewModal: {
        eyebrow: 'معاينة الملف',
        fitView: 'ملاءمة الشاشة',
        fullSize: 'الحجم الكامل',
        textContentLabel: 'محتوى المستند',
        truncatedNotice: 'عرض أول ١٢٬٠٠٠ حرف',
        emptyText: '(ملف فارغ)',
        unsupportedTitle: 'المعاينة المباشرة غير متاحة لهذا النوع من الملفات',
        unsupportedBody: (fileName, mime) =>
          `الملف "${fileName}" (${mime}) جاهز وسيتم حفظه مشفراً عند الإرسال.`,
        securityNote: 'يُحفظ مشفراً بأمان عند إضافته للحالة',
        removeFile: 'إزالة الملف',
        closePreview: 'إغلاق',
        confirmSave: 'حفظ الملف في الحالة',
      },
    },
    staff: {
      brandTitle: 'Full Remove',
      consoleLabel: 'لوحة الفريق',
      breadcrumbRoot: 'الفريق',
      openCentralAdmin: 'الإدارة المركزية',
      backToWorkspace: 'واجهة العميل',
      loadingText: 'جارٍ تحميل قائمة العمل...',
      loadError: 'تعذر تحميل لوحة الفريق.',
      nav: {
        cases: 'قائمة الحالات',
        inquiries: 'رسائل الموقع',
        billing: 'روابط الدفع و QR',
        team: 'أعضاء الفريق',
      },
      kpis: {
        total: 'كل الحالات',
        open: 'الحالات المفتوحة',
        waitingClient: 'بانتظار العميل',
        resolved: 'مكتمل',
      },
      billingSummary: {
        unpaidInvoices: 'فواتير غير مسددة',
        pendingQr: 'روابط QR معلقة',
        settledQr: 'روابط QR مكتملة',
        configuredWallets: 'المحافظ المفعّلة',
      },
      filters: {
        searchPlaceholder: 'ابحث برقم الحالة أو العميل أو المنصة...',
        assignedToMe: 'حالاتي فقط',
        sortNewest: 'الأحدث أولاً',
        sortOldest: 'الأقدم أولاً',
        sortCaseAz: 'رقم الحالة أ–ي',
        sortStatus: 'الحالة',
      },
      casesTable: {
        caseNum: 'رقم الحالة',
        client: 'العميل',
        title: 'العنوان',
        platform: 'المنصة',
        owner: 'المسؤول',
        status: 'الحالة',
        response: 'المؤقت',
      },
      inquiriesTable: {
        sender: 'المرسل',
        topic: 'الموضوع',
        message: 'الرسالة',
        status: 'الحالة',
        actions: 'الإجراءات',
        convertBtn: 'فتح حالة',
        caseOpened: 'تم فتح حالة',
        markReviewed: 'تحديد كمقروء',
        convertedToast: (c) => `تم تحويل الرسالة إلى الحالة ${c}.`,
        updatedToast: 'تم تحديث الرسالة.',
      },
      teamTab: {
        inviteTitle: 'دعوة عضو جديد للفريق',
        emailPlaceholder: 'teammate@fremove.com',
        sendInviteBtn: 'إرسال الدعوة',
        member: 'العضو',
        role: 'الدور',
        status: 'الحالة',
        manage: 'إدارة',
        makeAdmin: 'تعيين مشرف',
        pauseAccess: 'إيقاف مؤقت',
        invitedToast: (email) => `تم إرسال الدعوة إلى ${email}.`,
      },
      caseModal: {
        actionsTitle: 'خطوات الحالة والمسؤول',
        assignedTo: 'معيّن إلى:',
        unassignedPool: 'غير معيّن بعد',
        draftNoticeBtn: 'إنشاء رسالة إزالة',
        actionNotePlaceholder: 'ملاحظة اختيارية مع هذا الإجراء...',
        logSubmissionTitle: 'حفظ تفاصيل البلاغ للمنصة',
        channels: {
          platform_portal: 'بوابة المنصة',
          web_form: 'نموذج ويب رسمي',
          email: 'بريد البلاغات القانوني',
        },
        extRefPlaceholder: 'رقم مرجع المنصة (مثل IG-99104)',
        subSummaryPlaceholder: 'ملخص ما تم إرساله...',
        saveSubmissionBtn: 'حفظ البلاغ',
        submissionSaved: 'تم حفظ سجل البلاغ.',
        verifyTitle: 'التحقق من حالة الرابط',
        runUrlCheck: 'فحص الرابط الآن',
        checkingUrl: 'جارٍ الفحص...',
        verNotesPlaceholder: 'ملاحظات الفحص...',
        saveVerifyBtn: 'حفظ النتيجة',
        verifySaved: 'تم حفظ نتيجة الفحص.',
        evidenceTitle: (n) => `ملفات العميل (${n})`,
        noEvidence: 'لا توجد ملفات مرفوعة بعد.',
        replyClientTitle: 'مراسلة العميل',
        replyClientPlaceholder: 'رد يظهر للعميل...',
        teamNoteTitle: 'ملاحظة داخلية للفريق',
        teamNotePlaceholder: 'ملاحظة خاصة بالموظفين فقط...',
        saveNoteBtn: 'حفظ الملاحظة',
        noticeRecorded: (c) => `تم تسجيل البلاغ للحالة ${c}.`,
        kycSectionTitle: 'التحقق من هوية العميل (KYC)',
        kycIdDocLabel: 'وثيقة الهوية',
        kycFacePhotoLabel: 'صورة الوجه',
        kycNoFile: 'لا يوجد ملف في الخزنة',
        kycNotePlaceholder: 'ملاحظة قرار التحقق (اختياري)...',
        kycVerifyBtn: 'اعتماد التحقق',
        kycRejectBtn: 'رفض الوثائق',
        kycResetPendingBtn: 'إرجاع لقيد الانتظار',
        kycUpdatedToast: (status) => `تم تحديث حالة التحقق: ${status}.`,
      },
      noticeModal: {
        eyebrow: 'منشئ خطاب الإزالة',
        recipientDesk: 'الجهة المستلمة:',
        channels: {
          platform_rights: 'فريق أمان المنصة',
          registrar_whois: 'مستضيف الموقع / المسجّل',
          search_deindex: 'إزالة من نتائج البحث',
          publisher_legal: 'الناشر أو الموقع',
        },
        packetLabel: 'نص الخطاب (قابل للتعديل مع قائمة الإثباتات)',
        copyBtn: 'نسخ النص',
        copiedBtn: 'تم النسخ',
        downloadTxt: 'تنزيل .txt',
        refPlaceholder: 'رقم المرجع',
        recordBtn: 'حفظ كمُرسل',
        recordingBtn: 'جارٍ الحفظ...',
        domainIntel: {
          heading: 'فحص RDAP / DNS وجهات اتصال إساءة الاستضافة',
          lookupPlaceholder: 'الدومين أو الرابط (مثال: fake-brand.com)',
          lookupBtn: 'فحص الدومين',
          lookingUpBtn: 'جارٍ الفحص...',
          registrarLabel: 'المسجّل ورقم IANA',
          registrarAbuseLabel: 'بريد إساءة الاستخدام (المسجّل)',
          hostingLabel: 'شبكة الاستضافة / ASN',
          hostingAbuseLabel: 'بريد إساءة الاستخدام (الاستضافة)',
          nameserversLabel: 'خوادم الأسماء (NS)',
          ipsLabel: 'عناوين IP',
          unavailable: 'غير منشور',
          emptyNotice: 'لم يتم العثور على سجلات DNS أو RDAP عامة لهذا النطاق. أدخل نطاقاً نشطاً لإعادة الفحص.',
          applyToNotice: 'تضمين البيانات في الخطاب',
          copyEmail: 'نسخ البريد',
        },
      },
      auditActivity: {
        title: 'نشاط سجل التدقيق (آخر 30 يوماً)',
        subtitle: 'التكرار اليومي لعمليات تسجيل الدخول، وتحديثات الحالات، والإجراءات الإدارية في سجل التدقيق.',
        refreshBtn: 'تحديث الرسم البياني',
        loading: 'جارٍ تحميل نشاط آخر 30 يوماً...',
        errorText: 'تعذر تحميل نشاط سجل التدقيق.',
        retryBtn: 'إعادة المحاولة',
        emptyText: 'لا توجد أحداث تدقيق مطابقة خلال آخر 30 يوماً.',
        modeStacked: 'مستوى الخطورة',
        modeTotal: 'الإجمالي',
        modeAlerts: 'التنبيهات',
        categoryAll: 'كل التصنيفات',
        categories: {
          auth: 'المصادقة والجلسات',
          case_workflow: 'سير عمل الحالات',
          payment_billing: 'المدفوعات والفواتير',
          security_role: 'الصلاحيات والأمان',
          support_privacy: 'الدعم والخصوصية',
          deletion: 'الحذف وإلغاء الجلسات',
          system_modification: 'تعديلات النظام',
        },
        stats: {
          totalEvents: 'أحداث 30 يوماً',
          dailyAverage: 'المتوسط اليومي',
          peakDay: 'يوم الذروة',
          alertsCount: 'تحذيرات وحرجة',
          activeDays: (active, windowDays) => `${active}/${windowDays} يوماً نشطاً`,
        },
        legend: {
          info: 'اعتيادي (معلومات)',
          warning: 'تحذير / فشل',
          critical: 'إجراء إداري حرج',
          totalLine: 'متوسط 7 أيام',
        },
        tooltip: {
          eventsLabel: 'حدث',
          info: 'اعتيادي',
          warning: 'تحذير',
          critical: 'حرج',
          deniedOrFailed: 'مرفوض / فاشل',
        },
        svgAriaLabel: 'رسم بياني D3 لتكرار أحداث سجل التدقيق خلال آخر 30 يوماً',
        searchPlaceholder: 'تصفية باسم المستخدم أو نوع الإجراء...',
        clearSearch: 'مسح',
        entriesHeading: 'سجلات التدقيق',
        matchingCount: (shown, total) => `عرض ${shown} من أصل ${total} سجل مطابق`,
        emptySearchText: 'لا توجد سجلات تدقيق تطابق اسم المستخدم أو نوع الإجراء.',
        showAllBtn: (total) => `عرض الكل (${total})`,
        showFewerBtn: 'عرض أقل',
        columns: {
          time: 'الوقت (UTC)',
          user: 'المستخدم',
          action: 'نوع الإجراء',
          target: 'الهدف',
          severity: 'الأهمية',
        },
      },
    },
    admin: {
      brandTitle: 'الإدارة المركزية',
      breadcrumbRoot: 'الإدارة',
      openStaffConsole: 'لوحة الفريق',
      openClientWorkspace: 'واجهة العميل',
      loadingText: 'جارٍ تحميل الإدارة المركزية...',
      loadError: 'تعذر تحميل الإدارة المركزية.',
      nav: {
        overview: 'نظرة عامة',
        customers: 'العملاء',
        payments: 'المدفوعات',
        cases: 'الحالات',
        support: 'الدعم',
        requests: 'طلبات الخصوصية',
        audit: 'النشاط المباشر',
        reports: 'التقارير',
        visitors: 'زوار الموقع',
        roles: 'صلاحيات الفريق',
      },
      overviewKpis: {
        customers: { label: 'العملاء', sub: 'حسابات العملاء النشطة' },
        cases: { label: 'كل الحالات', sub: (att) => `${att} تحتاج متابعة · مفتوح / الإجمالي` },
        payments: { label: 'مدفوعات للمراجعة', sub: 'حوالات بانتظار التأكيد' },
        support: { label: 'قائمة الدعم', sub: 'طلبات مفتوحة / الإجمالي' },
        requests: { label: 'طلبات الخصوصية', sub: 'طلبات تنزيل أو حذف البيانات' },
        inquiries: { label: 'رسائل الموقع', sub: 'رسائل جديدة من الصفحة الرئيسية' },
      },
      securityPosture: {
        criticalBadge: 'إجراء عاجل · بيئة الإنتاج',
        advisoryBadge: 'قائمة تأمين ما قبل الإطلاق',
        criticalTitle: 'معاينة كود الدخول المباشر لا تزال مفعّلة في الإنتاج',
        advisoryTitle: 'إعدادات الأمان مطلوبة قبل النشر الفعلي على الاستضافة',
        criticalSubtitle:
          'قم بتعطيل معاينة الرمز في ملف config.local.php (ALLOW_DEV_LOGIN_CODE = false) فوراً لضمان إرسال رموز التحقق عبر البريد فقط.',
        advisorySubtitle:
          'معاينة الرمز مفيدة محلياً فقط، لكن يجب تعطيلها قبل الرفع على Hostinger مع ضبط بريد SMTP ومفتاح CRON_SECRET قوي.',
        configHint:
          'انسخ php-backend/config.local.php.example إلى config.local.php على Hostinger مع تعيين ALLOW_DEV_LOGIN_CODE = false وإعداد smtp.hostinger.com:465 ومفتاح CRON_SECRET.',
        alerts: {
          dev_login_code_active:
            'عرض رمز التحقق مباشرة في الاستجابة (ALLOW_DEV_LOGIN_CODE) مفعّل حالياً.',
          smtp_unconfigured: 'بيانات خادم البريد SMTP غير مكتملة بعد.',
          cron_secret_missing:
            'مفتاح CRON_SECRET فارغ — تشغيل فحص المراقبة التلقائي عبر HTTP مقفول حالياً.',
        },
        chips: {
          devCodeActive: 'معاينة الرمز: مفعّل',
          smtpMissing: 'البريد SMTP: غير مضبوط',
          cronMissing: 'CRON_SECRET: مفقود',
        },
      },
      gammalSetup: {
        title: 'بيانات إعداد بوابة الدفع Gammal Tech',
        subtitle:
          'انسخ هذه القيم بالضبط في لوحة my.gammal.tech -> Edit Project -> Payments.',
        configuredBadge: 'البوابة جاهزة',
        pendingBadge: 'بانتظار Project ID',
        projectNameLabel: 'اسم المشروع / الاسم العام',
        publicNameLabel: 'الاسم العام للمشروع',
        domainsLabel: 'النطاقات المسموحة (Allowed Domains)',
        verificationFileLabel: 'مسار ملف إثبات الملكية',
        loginCallbackLabel: 'Login Callback URL',
        paymentCallbackLabel: 'Payment Callback URL *',
        webhookLabel: 'Webhook URL (توقيع RS256)',
        copyBtn: 'نسخ',
        copiedBtn: 'تم النسخ',
        showDetailsBtn: 'عرض بيانات الربط',
        hideDetailsBtn: 'إخفاء بيانات الربط',
        uploadHint:
          'ارفع ملف gammal-tech.html مباشرة داخل مجلد public_html قبل الضغط على "Save & Verify".',
        envHint:
          'أضف معرف المشروع في GAMMAL_PROJECT_ID داخل config.local.php لتفعيل زر الدفع المباشر.',
      },
      broadcast: {
        title: 'إرسال تنبيه للعملاء',
        allClients: 'جميع حسابات العملاء',
        subjectPlaceholder: 'عنوان التنبيه...',
        bodyPlaceholder: 'اكتب رسالة قصيرة تصل لجرس تنبيهات العميل...',
        sendBtn: 'إرسال التنبيه',
        sentToast: 'تم إرسال التنبيه إلى العميل.',
      },
      intake: {
        title: 'أحدث رسائل الموقع',
        converted: 'تم فتح حالة',
        convertBtn: 'فتح حالة',
        convertedToast: 'تم تحويل الرسالة إلى حالة نشطة.',
      },
      customersView: {
        registered: 'حسابات العملاء',
        activeBilling: 'الفواتير والخطط النشطة',
        needingAttention: 'حالات بانتظار العميل',
        cols: {
          organization: 'العميل / المساحة',
          contact: 'البريد',
          cases: 'الحالات',
          invoices: 'الفواتير',
          kyc: 'الهوية',
          access: 'الوصول',
          actions: 'الإجراءات',
        },
        profileBtn: 'التفاصيل',
        viewCasesBtn: 'الحالات',
        restoreBtn: 'تفعيل',
        suspendBtn: 'إيقاف مؤقت',
      },
      paymentsView: {
        summaryCollected: 'المحصّل المعتمد',
        summaryPending: 'بانتظار المراجعة',
        summaryApprovedCount: 'إيصالات موثقة',
        ledgerTitle: 'سجل مراجعة المدفوعات',
        searchPlaceholder: 'ابحث برقم الفاتورة أو العميل أو المرجع...',
        allStatuses: 'كل الحالات',
        allMethods: 'كل الوسائل',
        reviewedByPrefix: 'روجع بواسطة',
        cols: {
          invoiceRef: 'الفاتورة والمرجع',
          client: 'العميل',
          amount: 'المبلغ',
          status: 'الحالة',
          decision: 'المراجعة والاعتماد',
        },
        notePlaceholder: 'ملاحظة قصيرة...',
        approveBtn: 'اعتماد',
        rejectBtn: 'رفض',
        previewReceiptBtn: 'معاينة الإيصال',
        downloadReceiptBtn: 'تنزيل الإيصال',
        noReceiptFile: 'مرجع فقط',
      },
      casesView: {
        searchPlaceholder: 'ابحث برقم الحالة أو العميل أو المنصة...',
        clearOrgFilter: (org) => `إلغاء التصفية (${org})`,
        cols: {
          caseNum: 'رقم الحالة',
          client: 'العميل',
          subject: 'العنوان',
          platform: 'المنصة',
          owner: 'المسؤول',
          status: 'الحالة',
          response: 'المؤقت',
        },
      },
      supportView: {
        cols: {
          ticket: 'رقم التذكرة',
          client: 'العميل',
          subject: 'الموضوع',
          priority: 'الأولوية',
          status: 'الحالة',
        },
      },
      requestsView: {
        cols: {
          client: 'العميل',
          type: 'النوع',
          notes: 'الملاحظات',
          status: 'الحالة',
          action: 'الإجراء',
        },
        notePlaceholder: 'ملاحظة...',
        completeBtn: 'تم التنفيذ',
      },
      reportsView: {
        startDate: 'من تاريخ',
        endDate: 'إلى تاريخ',
        approvedRevenue: 'إجمالي المبالغ المعتمدة',
        exportCsv: 'تنزيل CSV',
      },
      visitorsView: {
        liveSummary: (online, rpm, country) =>
          `${online} متصل الآن · ${rpm} زيارة/دقيقة · أعلى بلد: ${country}`,
        last7Days: 'آخر ٧ أيام',
        last30Days: 'آخر ٣٠ يوماً',
        sessions: 'الزيارات',
        uniqueVisitors: 'الزوار',
        pageViews: 'مشاهدات الصفحات',
        conversions: 'الرسائل المرسلة',
        trafficTitle: 'الزيارات خلال الساعة الأخيرة',
        cols: {
          session: 'رقم الجلسة',
          location: 'الموقع',
          device: 'الجهاز والمتصفح',
          pages: 'الصفحة الأولى ← الأخيرة',
          views: 'المشاهدات',
          inquiry: 'أرسل رسالة',
        },
        convertedTag: 'أُرسلت',
      },
      rolesView: {
        formTitle: 'إضافة أو تعديل صلاحية موظف',
        emailPlaceholder: 'team@fremove.com',
        assignBtn: 'حفظ الصلاحية',
        cols: {
          email: 'البريد',
          role: 'الصلاحية',
          status: 'الحالة',
          manage: 'الإجراء',
        },
        activate: 'تفعيل',
        suspend: 'إيقاف',
      },
      profileModal: {
        eyebrow: 'بيانات العميل',
        email: 'البريد',
        phone: 'الهاتف',
        workspace: 'المساحة',
        idDoc: 'ملف الهوية',
        facePhoto: 'صورة الوجه',
        kycTitle: 'خزنة الهوية وحالة التحقق (KYC)',
      },
      caseModal: {
        statusControl: 'تغيير الحالة',
        updateStatusBtn: 'تحديث الحالة',
        ownerTitle: 'الموظف المسؤول',
        assignBtn: 'حفظ المسؤول',
        replyTitle: 'مراسلة العميل',
        replyPlaceholder: 'رسالة يراها العميل...',
        sendBtn: 'إرسال الرد',
        privateNoteTitle: 'ملاحظة داخلية',
        privateNotePlaceholder: 'ملاحظة للفريق فقط...',
        saveNoteBtn: 'حفظ الملاحظة',
        filingTitle: 'حفظ بلاغ المنصة',
        refPlaceholder: 'رقم المرجع (مثل META-9421)',
        filingNotePlaceholder: 'تفاصيل البلاغ...',
        saveFilingBtn: 'حفظ البلاغ',
        verifyTitle: 'تأكيد النتيجة',
        verifyNotePlaceholder: 'ملاحظات الفحص...',
        saveVerifyBtn: 'حفظ الفحص',
        evidenceTitle: (n) => `الملفات المرفوعة (${n})`,
      },
      ticketModal: {
        replyPlaceholder: 'الرد على العميل...',
        sendReply: 'إرسال الرد',
        notePlaceholder: 'ملاحظة داخلية...',
        saveNote: 'حفظ الملاحظة',
        saveStatus: 'تحديث الحالة',
      },
      activityLog: {
        title: 'سجل النشاط المباشر',
        connected: 'متصل مباشرة',
        reconnecting: 'إعادة الاتصال...',
        connecting: 'جارٍ الاتصال...',
        disconnected: 'غير متصل',
        operatorsOnline: (n) => (n === 1 ? 'موظف واحد متصل' : `${n} موظفين متصلين`),
        pause: 'إيقاف مؤقت',
        resume: 'استئناف',
        resumeQueued: (n) => `استئناف (${n} جديد)`,
        fullLog: 'السجل الكامل',
        searchPlaceholder: 'ابحث بالاسم أو الإجراء أو العنصر...',
        emptyText: 'لا يوجد نشاط مطابق للبحث.',
        cols: {
          time: 'الوقت',
          area: 'القسم',
          summary: 'ما حدث',
          by: 'بواسطة',
          item: 'العنصر',
          client: 'العميل',
        },
        details: {
          eventId: 'رقم الحدث',
          timestamp: 'الوقت (UTC)',
          actor: 'المنفّذ',
          target: 'الهدف',
        },
      },
    },
    enhancements: {
      quickJump: {
        buttonLabel: 'انتقال سريع',
        title: 'الانتقال السريع في البوابة',
        placeholder: 'اكتب اسم قسم أو رقم حالة (مثل FR-2026-1041) أو منصة...',
        empty: 'لا توجد أقسام أو حالات مطابقة.',
        sectionsLabel: 'الأقسام',
        casesLabel: 'الحالات',
        hint: 'استخدم الأسهم و Enter للانتقال · Esc للإغلاق',
      },
      templates: {
        heading: 'قوالب سريعة',
        subtitle: 'اختر نوع المشكلة لتعبئة التصنيف والتفاصيل المناسبة بسرعة.',
        checklistTitle: 'فحص جاهزية الطلب',
        checkUrlOk: 'صيغة الرابط المباشر صحيحة',
        checkUrlTodo: 'أضف رابطاً كاملاً يبدأ بـ https://',
        checkDescOk: 'الوصف يحتوي على تفاصيل واضحة',
        checkDescTodo: 'اكتب 15 حرفاً على الأقل لوصف المشكلة',
        checkProofTip: 'بعد الإرسال، أرفق لقطة شاشة أو إثبات ملكية لتسريع المراجعة.',
        items: {
          impostor: {
            label: 'حساب مزيف أو منتحل',
            sampleTitle: 'حساب منتحل يستخدم اسمي وصوري',
            sampleDesc:
              'هذا الحساب ينسخ صوري الشخصية ويتواصل مع الآخرين منتحلاً هويتي.',
          },
          private_media: {
            label: 'صور أو فيديو خاص',
            sampleTitle: 'نشر صور أو مقاطع خاصة دون إذن',
            sampleDesc:
              'تم نشر محتوى شخصي خاص بي على هذه القناة أو الصفحة دون موافقتي.',
          },
          deepfake: {
            label: 'محتوى ذكاء اصطناعي مزيف',
            sampleTitle: 'مقطع أو صورة معدّلة بالذكاء الاصطناعي لوجهي',
            sampleDesc:
              'هذا المنشور يستخدم تعديلاً بالذكاء الاصطناعي لوجهي أو صوتي دون إذن.',
          },
          brand_clone: {
            label: 'موقع مزيف أو تقليد علامة',
            sampleTitle: 'موقع مقلّد ينتحل اسم نشاطنا ومتجرنا',
            sampleDesc:
              'هذا الموقع ينسخ شعارنا وهويتنا أو صفحة الدفع لتضليل العملاء.',
          },
          copyright: {
            label: 'حقوق نشر / عمل مسروق',
            sampleTitle: 'إعادة نشر صور أو أعمال أصلية دون إذن',
            sampleDesc:
              'تم نسخ أعمالي الأصلية وإعادة نشرها هنا دون تصريح أو موافقة.',
          },
        },
      },
      certificate: {
        downloadBtn: 'شهادة الإغلاق (PDF)',
        issueEmailBtn: 'إصدار وإرسال الشهادة بالبريد',
        issueEmailSent: (caseNumber) => `تم إصدار شهادة الإزالة النهائية وإرسالها بالبريد للحالة ${caseNumber}.`,
        printableBtn: 'شهادة التحقق الرسمية',
        copySealBtn: 'نسخ رمز التحقق',
        sealCopied: 'تم النسخ',
        printNowBtn: 'طباعة الشهادة',
        sealCodeLabel: 'رمز التحقق العام',
        mirrorSummaryLabel: 'الروابط المزالة',
        verifyOnlineHint: 'تحقق من صحة الشهادة عبر /verify',
        title: 'ملخص الإزالة والتحقق الرسمي',
        subtitle: 'صادر من سجلات التحقق في Full Remove',
        caseNumber: 'رقم الحالة',
        client: 'العميل',
        platform: 'المنصة',
        targetUrl: 'الرابط المستهدف',
        status: 'الحالة الحالية',
        submitted: 'تاريخ الإرسال',
        updated: 'آخر تحديث',
        filingHeader: 'سجل البلاغ للمنصة',
        verificationHeader: 'آخر فحص للرابط',
        evidenceHeader: 'الأدلة المؤرشفة (SHA-256)',
        noFiling: 'لم يُسجَّل بلاغ خارجي للمنصة بعد.',
        noVerification: 'لم يُجرَ فحص مباشر للرابط بعد.',
        noEvidence: 'لا توجد ملفات أدلة مرفقة.',
        toastDownloaded: (caseNumber) => `تم حفظ شهادة PDF للحالة ${caseNumber}.`,
        downloadReportBtn: 'تحميل التقرير',
        evidenceReportTitle: 'تقرير أدلة الحالة والتحقق الرسمي',
        workspaceReportTitle: 'ملف أدلة وتقارير الحالات الشامل',
        generatedAt: 'تاريخ الإصدار',
        caseDescription: 'ملخص الحالة',
        evidenceCountLabel: (n) => `${n} ${n === 1 ? 'مرفق موثّق' : 'مرفقات موثّقة'}`,
        evidenceColItem: 'الدليل والملاحظات',
        evidenceColCategory: 'التصنيف',
        evidenceColIntegrity: 'التحقق والتشفير',
        evidenceColRecorded: 'تاريخ التوثيق',
        encryptedVaultLabel: 'خزنة AES-256-GCM',
        metadataOnlyLabel: 'سجل بيانات',
        casesCountLabel: (n) => `${n} ${n === 1 ? 'حالة' : 'حالات'}`,
      },
      watchlist: {
        label: 'مراقبة الرابط',
        active: 'تحت المراقبة',
        paused: 'المراقبة متوقفة',
        enableBtn: 'تفعيل مراقبة الرابط',
        pauseBtn: 'إيقاف المراقبة',
        activeNote: 'يتابع الفريق إعادة فحص هذا الرابط للتأكد من بقائه محذوفاً.',
      },
      queueFilters: {
        all: 'الكل',
        open: 'المفتوحة',
        submitted: 'جديدة',
        reviewing: 'قيد المراجعة',
        needs_information: 'تحتاج معلومات',
        submitted_to_platform: 'لدى المنصة',
        resolved: 'مكتملة',
        watched: 'قائمة المراقبة',
        sortUrgentSla: 'الأكثر استعجالاً أولاً',
        exportCsv: 'تصدير CSV',
        selectedCount: (n) => `${n} محددة`,
        assignMe: 'تعيين لي',
        startReview: 'بدء المراجعة',
        toggleWatch: 'تبديل المراقبة',
        clearSelection: 'مسح',
        bulkUpdated: (n) => `تم تحديث ${n} حالة.`,
        selectAll: 'تحديد كل الحالات الظاهرة',
      },
      recheck: {
        toggleBtn: 'الإبلاغ عن عودة المحتوى / طلب إعادة فحص',
        title: 'طلب إعادة فحص ومراجعة',
        subtitle: 'إذا عاد الرابط للظهور أو نُشرت نسخة مطابقة، أبلغنا ليراجعها الفريق فوراً.',
        reasonLabel: 'ماذا حدث؟',
        reasonPlaceholder: 'اشرح سبب طلب إعادة الفحص (٨ أحرف على الأقل)...',
        urlLabel: 'الرابط الجديد أو العائد (اختياري)',
        urlPlaceholder: 'https://...',
        submitBtn: 'إرسال طلب إعادة الفحص',
        submittingBtn: 'جارٍ الإرسال...',
        successBanner: (caseNumber) => `تم فتح إعادة الفحص للحالة ${caseNumber} وتفعيل المراقبة.`,
      },
      watchlistSweep: {
        runBtn: 'فحص كل الروابط المراقَبة',
        runningBtn: 'جارٍ فحص الروابط...',
        monitoredCount: (n) => `${n} تحت المراقبة`,
        summaryBanner: (checked, removed, online, flagged) =>
          `تم فحص ${checked} رابط(روابط) مراقبة: ${removed} محذوف، ${online} لا يزال متاحاً${flagged > 0 ? ` (${flagged} تنبيه عودة)` : ''}.`,
      },
      quickReplies: {
        heading: 'ردود سريعة:',
        items: [
          {
            id: 'docs_needed',
            label: 'طلب إثبات ملكية',
            text: 'يرجى رفع صورة هوية أو إثبات ملكية واضح في تبويب الملفات لنتمكن من إكمال البلاغ.',
          },
          {
            id: 'filed_platform',
            label: 'أُرسل للمنصة',
            text: 'أرسلنا ملف الإزالة الرسمي إلى فريق المنصة ونتابع الرد معهم باستمرار.',
          },
          {
            id: 'verify_removed',
            label: 'تأكيد الإزالة',
            text: 'خبر سار — أكد الفحص المباشر أن المحتوى المبلَّغ عنه لم يعد متاحاً على الإنترنت.',
          },
          {
            id: 'recheck_started',
            label: 'بدء إعادة الفحص',
            text: 'أعدنا فتح حالتك للفحص العاجل وفعّلنا المراقبة الدورية للرابط.',
          },
        ],
      },
      analytics: {
        title: 'تحليلات المنصات والفئات',
        subtitle: 'نسب الإنجاز، الحالات النشطة، الالتزام بالوقت، ومتوسط المدة لكل منصة.',
        slaCompliance: 'الالتزام بالوقت',
        watchedLinks: 'روابط مراقبة',
        overdueCases: 'حالات متأخرة',
        resolutionRate: 'نسبة الإنجاز',
        byPlatform: 'الحالات حسب المنصة',
        byCategory: 'الحالات حسب النوع',
        platformCol: 'المنصة',
        totalCol: 'الإجمالي',
        resolvedCol: 'مكتمل',
        rateCol: 'نسبة الحل %',
        avgTurnaroundCol: 'متوسط المدة',
        exportPlatformCsv: 'تصدير CSV للمنصات',
        emptyText: 'لا توجد حالات ضمن هذه الفترة.',
      },
      verifyPage: {
        backHome: 'العودة للرئيسية',
        eyebrow: 'التحقق العام',
        title: 'التحقق من شهادة Full Remove',
        subtitle: 'أدخل رمز الختم (مثل FR-SEAL-1022A4) أو رقم الحالة للتحقق من حالة الإزالة دون كشف أي بيانات خاصة.',
        placeholder: 'أدخل رمز التحقق (مثال: FR-SEAL-1022A4)',
        verifyBtn: 'تحقق الآن',
        verifyingBtn: 'جارٍ التحقق...',
        privacyNote: 'تبقى أسماء العملاء والبريد والأدلة الخاصة مخفية بالكامل.',
        validBadge: 'سجل رسمي موثق لدى Full Remove',
        caseNumber: 'رقم الحالة',
        platform: 'المنصة',
        status: 'حالة الطلب',
        submittedAt: 'تاريخ الفتح',
        latestCheck: 'آخر فحص مباشر',
        mirrorsLabel: 'الروابط المزالة',
        mirrorsCount: (removed, total) => `تمت إزالة ${removed} من ${total}`,
        notFoundTitle: 'لم يتم العثور على سجل مطابق',
        notFoundBody: 'تأكد من صحة رمز التحقق في شهادة الـ PDF أو تواصل مع صاحب الحالة.',
        openLogin: 'فتح بوابة العملاء',
      },
      caseActivityLog: {
        title: 'سجل نشاط الحالات',
        subtitle: 'تحديثات الحالة التاريخية والإجراءات الإدارية المتخذة',
        filters: {
          all: 'الكل',
          status: 'تحديثات الحالة',
          admin: 'إجراءات إدارية',
        },
        allCasesOption: 'جميع الحالات',
        searchPlaceholder: 'ابحث في السجل أو المرجع',
        sortNewest: 'الأحدث أولاً',
        sortOldest: 'الأقدم أولاً',
        summaryCounts: (total, statusUpdates, adminActions) =>
          `${total} سجل · ${statusUpdates} حالة · ${adminActions} إجراء إداري`,
        kinds: {
          status_update: 'تحديث حالة',
          admin_action: 'إجراء إداري',
        },
        actors: {
          client: 'العميل',
          staff: 'فريق الحالة',
          platform: 'المنصة',
          system: 'نظام المراقبة',
        },
        eventLabels: {
          submitted: 'تم تقديم الحالة',
          reviewing: 'بدء التحقيق والمراجعة',
          needs_information: 'مطلوب معلومات إضافية',
          approved: 'معتمد للإرسال',
          submitted_to_platform: 'أُرسلت للمنصة',
          action_taken: 'اتخذت المنصة إجراءً',
          resolved: 'تمت الإزالة والحل',
          rejected: 'مرفوضة',
          disputed: 'إعادة فتح / فحص جديد',
          closed: 'مغلقة',
          watchlist_monitor: 'تحديث مراقبة الرابط',
          platform_submission: 'تقديم بلاغ للمنصة',
          platform_response: 'تسجيل رد المنصة',
          verification_check: 'فحص مباشر للرابط',
          watchlist_sweep: 'فحص مراقبة تلقائي',
          staff_evidence: 'إثبات موثق من الفريق',
          staff_message: 'تحديث من الفريق المختص',
          evidence_added: 'أرشفة دليل',
        },
        empty: 'لا توجد سجلات نشاط مطابقة لهذا الفلتر.',
        openCaseLabel: 'فتح الحالة',
        visualStatuses: {
          pending: 'قيد الانتظار',
          in_progress: 'قيد التنفيذ',
          resolved: 'تم الحل',
          attention: 'يحتاج مراجعة',
        },
      },
      evidenceDropZone: {
        overviewTitle: 'إرفاق مستندات ومقاطع الأدلة الداعمة',
        overviewSubtitle:
          'اسحب وأفلت ملفات PDF أو صور أو مقاطع فيديو مباشرة إلى حالة نشطة عبر النقل متعدد الأجزاء. يتم تشفير الملفات بـ AES-256-GCM وتوثيقها ببصمة SHA-256.',
        activeCaseLabel: 'الحالة النشطة',
        categoryLabel: 'تصنيف الدليل',
        titleLabel: 'عنوان المستند',
        titlePlaceholder: 'مثال: مقطع فيديو تزييف أو لقطة شاشة للبلاغ',
        notesPlaceholder: 'ملاحظات اختيارية لمحلل الحالة',
        noActiveCases: 'جميع الحالات مغلقة أو تم حلها حالياً.',
        dropPrompt: 'اسحب وأفلت ملف PDF أو صورة أو فيديو (MP4, WebM, MOV) هنا',
        browseBtn: 'اختيار ملف',
        acceptedFormatsHint: 'PDF أو JPEG أو PNG أو فيديو (MP4, WebM, MOV) · الحد الأقصى 25 ميجابايت',
        draggingHint: 'أفلت الملف لتجهيزه للرفع المشفّر',
        unsupportedTypeError: 'يُسمح فقط بملفات PDF و JPEG و PNG ومقاطع فيديو MP4 و WebM و MOV.',
        fileTooLargeError: 'حجم الملف يتجاوز الحد الأقصى المسموح به (25 ميجابايت).',
        attachBtn: 'إرفاق بالحالة النشطة',
        attachingBtn: 'جارٍ الرفع والتشفير...',
        stagedReady: 'جاهز للرفع المشفّر',
      },
    },
    paymentsModule: {
      paymentHistory: {
        title: 'سجل المعاملات والمدفوعات',
        subtitle:
          'السجل الكامل لإيصالات زين كاش وكي كارد و FIB و Gammal Tech والبطاقة والتحويلات المعتمدة.',
        refreshBtn: 'تحديث',
        searchPlaceholder: 'ابحث برقم الفاتورة أو المرجع أو الملاحظة...',
        allMethods: 'كل الوسائل',
        allStatuses: 'كل الحالات',
        totalApproved: 'المدفوعات المعتمدة',
        totalPending: 'قيد المراجعة',
        countLabel: 'المعاملات',
        emptyTitle: 'لا توجد معاملات مسجلة بعد',
        emptySubtitle:
          'ستظهر العربون والأقساط وسداد الفواتير المكتملة هنا مع الإيصالات الفورية.',
        loadingError: 'تعذر تحميل سجل المدفوعات.',
        cols: {
          date: 'التاريخ',
          invoice: 'الفاتورة',
          method: 'الوسيلة',
          type: 'النوع',
          reference: 'المرجع',
          amount: 'المبلغ',
          status: 'الحالة',
        },
        methodLabels: {
          zaincash: 'زين كاش (ZainCash)',
          qicard: 'كي كارد (QiCard)',
          fib: 'مصرف العراق الأول (FIB)',
          gammal_pay: 'Gammal Tech',
          gammal_tech: 'بوابة Gammal Tech',
          card_gateway: 'دفع فوري بالبطاقة',
          card_transfer: 'إثبات دفع بالبطاقة',
          bank_transfer: 'حوالة بنكية',
          cash: 'نقداً في المكتب',
          manual: 'إيصال يدوي',
        },
        typeLabels: {
          full: 'فاتورة كاملة',
          deposit: 'عربون حجز',
          installment: 'قسط',
        },
        viewReceiptBtn: 'الإيصال',
      },
      payLinks: {
        titleCustomer: 'فواتير الدفع QR عبر زين كاش وكي كارد و FIB',
        titleStaff: 'روابط الفواتير QR وتذكيرات واتساب للعملاء',
        subtitleCustomer:
          'امسح رمز QR الصادر لك لإرسال مبلغ العربون أو القسط عبر زين كاش أو كي كارد أو FIB، ثم أدخل مرجع التحويل لتأكيد السداد.',
        subtitleStaff:
          'أنشئ روابط دفع QR للعربون والأقساط عبر زين كاش أو كي كارد أو FIB وأرسل الفاتورة مع رسائل وتذكيرات واتساب جاهزة.',
        activeWalletsLabel: 'محافظ التحصيل المعتمدة',
        zaincashTitle: 'زين كاش (ZainCash)',
        qicardTitle: 'كي كارد (QiCard)',
        fibTitle: 'FIB (First Iraqi Bank)',
        copyWalletBtn: 'نسخ المحفظة',
        copiedBtn: 'تم النسخ',
        createTitle: 'إنشاء رابط دفع ورمز QR',
        invoiceLabel: 'الفاتورة',
        noUnpaidInvoices: 'جميع الفواتير مسددة بالكامل',
        providerLabel: 'شبكة المحفظة',
        typeLabel: 'نوع الدفعة',
        typeFull: 'الرصيد الكامل',
        typeDeposit: 'عربون حجز',
        typeInstallment: 'قسط دوري',
        depositPercentLabel: 'نسبة العربون %',
        installmentNumberLabel: 'رقم القسط',
        installmentTotalLabel: 'إجمالي الأقساط',
        amountLabel: 'المبلغ (USD)',
        remainingLabel: (amt) => `المتبقي: ${amt}`,
        whatsappPhoneLabel: 'رقم واتساب',
        whatsappPhonePlaceholder: '+964 780 ...',
        noteLabel: 'ملاحظة الدفع (اختياري)',
        notePlaceholder: 'مثال: عربون المرحلة الأولى',
        generateBtn: 'إنشاء رابط دفع QR',
        generatingBtn: 'جارٍ الإنشاء...',
        generatedSuccess: (invNum) => `تم تجهيز رابط الدفع ورمز QR للفاتورة ${invNum}.`,
        activeLinksTitle: 'فواتير QR وروابط الدفع الصادرة',
        emptyLinks:
          'لا توجد فواتير QR صادرة لحسابك حالياً. يقوم فريق الفوترة أو الإدارة المركزية بإصدار رمز QR عند جدولة العربون أو الأقساط.',
        statusLabels: {
          pending: 'بانتظار الدفع',
          paid: 'مدفوع · تم ترحيل الإيصال',
          cancelled: 'ملغي',
          expired: 'منتهي الصلاحية',
        },
        copyPayLinkBtn: 'نسخ الرابط',
        openPayPageBtn: 'فتح صفحة الدفع',
        sendWhatsAppBtn: 'إرسال الفاتورة واتساب',
        sendReminderBtn: 'تذكير واتساب',
        remindedCount: (n) => `أُرسل ${n}`,
        cancelLinkBtn: 'إلغاء',
        settledRefLabel: 'مرجع السداد',
        cancelledToast: 'تم إلغاء رابط الدفع.',
        missingWalletHint: 'لم يتم ضبط عنوان المحفظة بعد من قبل المشرف الأساسي.',
        customerNotice:
          'يقتصر إنشاء رموز QR الرسمية على الإدارة المركزية وفريق الفوترة فقط. امسح رمز QR وأرسل المبلغ إلى محفظة زين كاش أو كي كارد أو FIB الموضحة ثم أرسل رقم المرجع أدناه.',
        submitTransferTitle: 'إرسال وتأكيد الدفع عبر رمز QR',
        txRefPlaceholder: 'رقم المرجع (مثال: ZC-884210)',
        payerNamePlaceholder: 'اسم المرسل (اختياري)',
        submitTransferBtn: 'إرسال وتأكيد الدفع',
        submittingTransferBtn: 'جارٍ التأكيد...',
        settledSuccess: (invNum) =>
          `تم تأكيد التحويل وترحيل الإيصال تلقائياً للفاتورة ${invNum}.`,
      },
      walletSettings: {
        title: 'محافظ زين كاش وكي كارد و FIB للمؤسسة',
        subtitle:
          'إدارة عناوين محافظ زين كاش وكي كارد و FIB الرسمية الظاهرة للعملاء في روابط الدفع وصفحات QR.',
        roleBadgeAdmin: 'مشرف أساسي · قابل للتعديل',
        roleBadgeLocked: 'للمشرفين الأساسيين فقط',
        lockedNotice:
          'فقط المشرفون الأساسيون (Owner أو Admin) لديهم صلاحية تعديل وتحديث عناوين محافظ زين كاش وكي كارد و FIB.',
        zaincashWalletLabel: 'رقم محفظة زين كاش / معرّف التاجر',
        zaincashWalletPlaceholder: '0780 558 6584',
        zaincashTitleLabel: 'اسم العرض لزين كاش',
        qicardWalletLabel: 'رقم بطاقة / حساب كي كارد',
        qicardWalletPlaceholder: '6218 0041 9204 8812',
        qicardTitleLabel: 'اسم العرض لكي كارد',
        fibWalletLabel: 'رقم حساب / بطاقة / IBAN لـ FIB',
        fibWalletPlaceholder: '4490 1280 0031 7742',
        fibTitleLabel: 'اسم العرض لـ FIB',
        currencyLabel: 'العملة',
        instructionsLabel: 'تعليمات التحويل للعملاء',
        instructionsPlaceholder: 'التعليمات الظاهرة في صفحة الدفع عن بُعد...',
        lastUpdatedLabel: (by) => `آخر تحديث بواسطة ${by}`,
        saveBtn: 'حفظ إعدادات المحافظ',
        savingBtn: 'جارٍ الحفظ...',
        savedSuccess: 'تم تحديث عناوين محافظ زين كاش وكي كارد و FIB بنجاح.',
      },
      publicPayPage: {
        eyebrow: 'بوابة السداد عن بُعد · Full Remove',
        loadingText: 'جارٍ تحميل تفاصيل الفاتورة...',
        notFoundTitle: 'رابط الدفع غير متاح',
        notFoundSubtitle:
          'هذا الرابط غير موجود أو تم إلغاؤه. يرجى طلب رابط QR جديد من فريق الفوترة.',
        backHomeBtn: 'العودة للرئيسية',
        portalBtn: 'بوابة العميل',
        billSummaryTitle: 'ملخص الفاتورة والرصيد',
        invoiceLabel: 'الفاتورة',
        caseLabel: 'الحالة',
        serviceLabel: 'الخدمة',
        clientLabel: 'الحساب',
        totalBillLabel: 'إجمالي الفاتورة',
        alreadyPaidLabel: 'المدفوع مسبقاً',
        remainingLabel: 'المتبقي للسداد',
        amountDueNowLabel: 'المطلوب بهذا الرابط',
        destinationTitle: 'عنوان التحويل ورمز QR',
        scanQrHint: 'امسح رمز QR أو انسخ رقم المحفظة أدناه لتحويل المبلغ المطلوب بالدولار.',
        copyWalletBtn: 'نسخ المحفظة',
        confirmTitle: 'تأكيد التحويل وترحيل الإيصال تلقائياً',
        confirmSubtitle:
          'بعد إتمام التحويل عبر زين كاش أو كي كارد أو FIB، أدخل رقم مرجع العملية ليتم اعتماد الإيصال وتحديث رصيدك فوراً.',
        txRefLabel: 'رقم مرجع عملية زين كاش / كي كارد / FIB',
        txRefPlaceholder: 'مثال: ZC-984122 أو QI-774011 أو FIB-440291',
        payerNameLabel: 'اسم المُحوّل (اختياري)',
        payerNamePlaceholder: 'الاسم على المحفظة',
        submitBtn: 'تأكيد الدفع وترحيل الإيصال',
        submittingBtn: 'جارٍ ترحيل الإيصال...',
        settledTitle: 'تم تأكيد الدفع وترحيل الإيصال تلقائياً',
        settledSubtitle: 'تم اعتماد الإيصال تلقائياً وخصم المبلغ من رصيد الفاتورة.',
        alreadySettledNote: 'تم سداد هذا الرابط وتوثيق إيصاله مسبقاً.',
        receiptIdLabel: 'رقم الإيصال',
        postedStatusLabel: 'حالة الإيصال',
        autoApprovedTag: 'اعتماد تلقائي',
        cancelledBanner: 'تم إلغاء رابط الدفع هذا ولا يمكن استخدامه بعد الآن.',
        expiredBanner: 'انتهت صلاحية رابط الدفع. يرجى طلب رابط واتساب محدث.',
      },
      systemControls: {
        heading: 'إعدادات المشرف الأساسي · وسائل الدفع واستقبال الحالات',
        subtitle:
          'تفعيل أو إيقاف زين كاش وكي كارد و FIB وبوابة Gammal Tech بشكل فردي أمام العملاء، أو إيقاف استقبال الحالات الجديدة مؤقتاً.',
        roleLockedNotice:
          'فقط المشرفون الأساسيون (Owner أو Admin) يمكنهم تفعيل أو إيقاف وسائل الدفع أو إيقاف استقبال الحالات الجديدة.',
        paymentMethodsTitle: 'وسائل الدفع المعروضة للعملاء',
        paymentMethodsHint:
          'تحكم بكل وسيلة دفع بشكل منفصل. الوسائل المعطّلة تختفي فوراً عن العملاء وتُمنع عبر الخادم.',
        otherMethodsTitle: 'خيارات التحويل الإضافية',
        methodActiveBadge: 'مفعّل · ظاهر للعملاء',
        methodPausedBadge: 'معطّل · مخفي عن العملاء',
        activateBtn: 'تفعيل',
        deactivateBtn: 'إيقاف',
        gammalReadyBadge: 'البوابة مهيأة',
        gammalNeedsConfigBadge: 'يتطلب GAMMAL_PROJECT_ID',
        caseIntakeTitle: 'استقبال الحالات الجديدة',
        caseIntakeHint:
          'إيقاف استقبال الحالات الجديدة مؤقتاً مع استمرار متابعة الحالات القائمة وسداد فواتيرها بشكل طبيعي.',
        intakeOpenBadge: 'يستقبل حالات جديدة',
        intakePausedBadge: 'متوقف مؤقتاً',
        pauseIntakeBtn: 'إيقاف استقبال الحالات',
        resumeIntakeBtn: 'استئناف استقبال الحالات',
        pauseMessageLabel: 'رسالة الإيقاف المؤقت الظاهرة للعملاء (اختياري)',
        pauseMessagePlaceholder:
          'مثال: تم إيقاف تقديم الحالات الجديدة مؤقتاً للمراجعة التشغيلية، الحالات الحالية مستمرة كالمعتاد.',
        savePauseNoteBtn: 'حفظ الرسالة',
        savedMethodToast: (label, enabled) =>
          `تم ${enabled ? 'تفعيل' : 'إيقاف'} ${label} ${enabled ? 'وإظهاره للعملاء' : 'وإخفاؤه عن العملاء'}.`,
        savedIntakeToast: (paused) =>
          paused
            ? 'تم إيقاف استقبال الحالات الجديدة مؤقتاً.'
            : 'تم إعادة تفعيل استقبال الحالات الجديدة.',
        clientNoMethodsTitle: 'وسائل الدفع غير متاحة مؤقتاً',
        clientNoMethodsBody:
          'قامت الإدارة بإيقاف قنوات الدفع مؤقتاً. يرجى التواصل مع الدعم للمساعدة.',
        clientPausedTitle: 'تقديم الحالات الجديدة متوقف مؤقتاً',
        clientPausedDefaultBody:
          'تم إيقاف استقبال الحالات الجديدة مؤقتاً من قبل الإدارة. يمكنك الاستمرار في متابعة حالاتك الحالية وسداد الفواتير القائمة.',
        clientPausedBadge: 'الاستقبال متوقف',
      },
    },
    workflowPipeline: {
      heading: 'مسار معالجة الحالة (4 مراحل)',
      stages: {
        submitted: '1. تقديم الحالة',
        payment: '2. دفع الفاتورة',
        processing: '3. معالجة الفريق',
        finished: '4. إنهاء المعالجة',
      },
      stageStates: {
        submittedDone: 'تم الإرسال من العميل',
        paymentPaid: 'تم سداد الفاتورة',
        paymentDue: (amount) => `مطلوب دفع ${amount}`,
        paymentPendingReview: 'بانتظار مراجعة الدفع',
        processingLocked: 'مقفل لحين السداد',
        processingReady: 'مفتوح · جاهز للفريق',
        processingActive: 'قيد المعالجة لدى الفريق',
        processingDone: 'تمت المعالجة',
        processingRejected: 'مغلق بدون اعتماد',
        finishedDone: 'تم إنهاء المعالجة',
        finishedUpcoming: 'بانتظار الإكمال',
        finishedRejected: 'مغلق',
      },
      packageFieldLabel: 'باقة الخدمة ومبلغ الفاتورة',
      packageFieldHint: 'يتم إصدار فاتورة لهذه الخدمة تلقائياً عند التقديم للانتقال مباشرة إلى خطوة الدفع.',
      submitNextStepNote: 'الخطوة التالية بعد الإرسال: سداد الفاتورة الصادرة لبدء معالجة الفريق.',
      createdPayRedirect: (caseNum, invNum, amount) =>
        `تم تقديم الحالة ${caseNum}. الفاتورة ${invNum} (${amount}) جاهزة — يرجى السداد أدناه لبدء معالجة الفريق.`,
      payInvoiceCta: (amount) => `ادفع الفاتورة (${amount})`,
      payStepBannerTitle: (caseNum, invNum) => `المرحلة 2 من 4 · دفع الفاتورة ${invNum} للحالة ${caseNum}`,
      payStepBannerBody: 'أكمل الدفع أدناه بالبطاقة أو Gammal Tech أو زين كاش / كي كارد / FIB لبدء معالجة فريقنا للحالة.',
      staffPaymentCol: 'الدفع',
      staffPaymentPaid: 'مدفوعة',
      staffPaymentDue: 'بانتظار الدفع',
      staffPaymentReview: 'قيد المراجعة',
      staffGateBlockedTitle: 'بانتظار المرحلة 2 (سداد الفاتورة من العميل)',
      staffGateBlockedPending: 'أرسل العميل إثبات الدفع وبانتظار اعتماد الإدارة المركزية قبل بدء المعالجة.',
      staffGateBlockedUnpaid: (invNum) =>
        `تظل معالجة الحالة مقفلة حتى يسدد العميل الفاتورة ${invNum}.`,
      finishProcessBtn: 'إنهاء المعالجة',
      finishProcessHint: 'يُكمل المرحلة 4 ويُغلق المعالجة بتأكيد الحل النهائي.',
      adminStatusLockedNote: 'حالات المعالجة مقفلة لحين سداد أو اعتماد فاتورة العميل.',
    },
    guidedFlow: {
      stageBadge: (step, total) => `المرحلة 0${step} من 0${total}`,
      timelineAriaLabel: 'مراحل تسجيل العميل وتفعيل مساحة العمل',
      steps: [
        { step: 1, id: 'portal', title: 'بوابة العميل', desc: 'تسجيل ودخول آمن' },
        { step: 2, id: 'new_request', title: 'طلب جديد', desc: 'إدخال تفاصيل الحالة' },
        { step: 3, id: 'payment', title: 'الدفع', desc: 'اختيار الطريقة والإثبات' },
        { step: 4, id: 'approval', title: 'اعتماد الدفع', desc: 'قفل لحين التأكيد' },
        { step: 5, id: 'workspace', title: 'المساحة والمراقبة', desc: 'متابعة حية للحالة' },
      ],
      stepStates: {
        done: 'مكتمل',
        active: 'المرحلة الحالية',
        pendingApproval: 'قيد المراجعة',
        locked: 'مقفل',
        upcoming: 'التالي',
      },
      requestStage: {
        eyebrow: 'المرحلة 02 · تقديم الطلب',
        title: 'قدّم طلب الإزالة الجديد',
        subtitle: 'أدخل رابط المحتوى المخالف واختر باقة الخدمة المناسبة. سينتقل النظام مباشرة إلى خطوة الدفع بعد الإرسال.',
        isolatedNotice: 'المسار الموجّه مفعّل: أكمل تقديم الطلب واعتماد الدفع قبل فتح أدوات المساحة والمراقبة.',
        submitCta: 'إرسال الطلب والمتابعة للدفع',
        submittingCta: 'جارٍ إرسال الطلب...',
        proofUploadLabel: 'إرفاق لقطة شاشة أو دليل أولي (اختياري)',
        proofUploadHint: 'PNG أو JPG أو PDF أو MP4 بحد أقصى ٢٥ ميجابايت — يُشفّر فوراً في خزنة الحالة.',
        proofAttachBtn: 'إرفاق ملف الإثبات',
        proofPreviewBtn: 'معاينة',
        proofClearBtn: 'إزالة',
        proofErrorUnsupported: 'يرجى إرفاق ملف بصيغة PNG أو JPG أو PDF أو MP4 أو WebM أو MOV.',
        proofErrorSize: 'يتجاوز حجم ملف الإثبات الحد الأقصى ٢٥ ميجابايت.',
        authTitle: 'تفويض التصرف وإزالة المحتوى (Authority to Act)',
        authCheckboxLabel: 'أقرّ بأنني الشخص المتضرر أو المفوض القانوني، وأفوض Full Remove بإعداد وتقديم بلاغات الإزالة وحماية الخصوصية أو حقوق النشر نيابةً عني، وأؤكد صحة البيانات أعلاه.',
        authSignerLabel: 'الاسم القانوني الكامل للتفويض',
        authSignerPlaceholder: 'اكتب اسمك الكامل كتوقيع للتفويض',
        authRequiredError: 'يرجى الموافقة على مربع تفويض الإزالة قبل إرسال الطلب.',
        authBadgeDone: 'تم توقيع تفويض الإزالة',
      },
      paymentStage: {
        eyebrow: 'المرحلة 03 · دفع الفاتورة',
        title: 'أكمل دفع الفاتورة',
        subtitle: 'اختر الدفع الكامل أو خطة الدفعة المقدمة/التقسيط، ثم حدد وسيلة الدفع وأرفق مرجع التحويل وصورة أو ملف الإيصال.',
        invoiceSummaryLabel: 'الفاتورة الصادرة',
        caseRefLabel: 'مرجع الحالة',
        servicePlanLabel: 'باقة الخدمة',
        totalDueLabel: 'إجمالي الفاتورة',
        payingNowLabel: 'المستحق الآن',
        remainingAfterLabel: 'المتبقي لاحقاً',
        planTitle: '١. اختر خطة السداد',
        planHint: 'ادفع المبلغ كاملاً أو ابدأ تنفيذ الحالة فوراً بدفعة مقدمة أو قسط.',
        planFull: 'سداد كامل',
        planFullSub: '١٠٠٪ دفعة واحدة',
        planDeposit50: 'دفعة مقدمة ٥٠٪',
        planDeposit50Sub: 'تفعيل الحالة والباقي لاحقاً',
        planDeposit30: 'دفعة أولية ٣٠٪',
        planDeposit30Sub: 'أقل دفعة لبدء العمل',
        planInstallment3: '٣ أقساط شهرية',
        planInstallment3Sub: 'القسط الأول من ٣ دفعات',
        planPayLinkLabel: 'رابط دفع من الفريق',
        selectMethodTitle: '٢. اختر وسيلة الدفع',
        selectMethodHint: 'اختر قناة الدفع لعرض بيانات التحويل الدقيقة وإدخال مرجع الإثبات.',
        methods: {
          zaincash: { label: 'محفظة زين كاش', sub: 'تحويل فوري ومرجع' },
          qicard: { label: 'كي كارد (QiCard)', sub: 'تحويل محفظة/بطاقة' },
          fib: { label: 'مصرف FIB', sub: 'تحويل بنكي / QR' },
          bank_transfer: { label: 'حوالة بنكية', sub: 'IBAN / تحويل مصرفي' },
          card_transfer: { label: 'تفاصيل بطاقة الدفع', sub: 'اسم الحامل ورمز التفويض' },
          cash: { label: 'دفع نقدي', sub: 'رقم وصل المكتب' },
          gammal_tech: { label: 'Gammal Tech', sub: 'بوابة دفع إلكترونية' },
        },
        walletDestinationLabel: 'حساب / رقم الاستلام الرسمي',
        copyWalletBtn: 'نسخ الحساب',
        copiedWalletBtn: 'تم النسخ',
        txRefLabel: 'رقم العملية أو مرجع الإيصال',
        txRefPlaceholder: 'أدخل رقم التحويل أو رمز العملية أو رقم الوصل',
        cardAuthPlaceholder: 'رمز تفويض البطاقة أو آخر ٤ أرقام (مثال: AUTH-4242)',
        payerNameLabel: 'اسم المرسل / صاحب الحساب',
        payerNamePlaceholder: 'الاسم الظاهر في التحويل أو المحفظة أو البطاقة',
        receiptUploadLabel: 'رفع صورة إيصال الدفع أو PDF (موصى به)',
        receiptUploadHint: 'PNG أو JPG أو WebP أو PDF بحد أقصى ١٥ ميجابايت — يُحفظ مشفراً لمطابقة أسرع.',
        receiptSelectBtn: 'إرفاق صورة الإيصال / PDF',
        receiptPreviewBtn: 'معاينة الإيصال',
        receiptClearBtn: 'إزالة',
        receiptErrorType: 'يجب أن يكون الإيصال بصيغة PNG أو JPG أو WebP أو PDF.',
        receiptErrorSize: 'يتجاوز حجم ملف الإيصال الحد الأقصى ١٥ ميجابايت.',
        notesLabel: 'تفاصيل إضافية (اختياري)',
        notesPlaceholder: 'وقت التحويل أو أي ملاحظة تساعد في المطابقة السريعة...',
        submitProofBtn: 'إرسال تفاصيل الدفع للاعتماد',
        submittingProofBtn: 'جارٍ إرسال الإثبات...',
        rejectedTitle: 'تعذر تأكيد إثبات الدفع السابق',
        rejectedFallback: 'يرجى التحقق من مرجع العملية وإعادة إرسال تفاصيل الدفع.',
        submittedSuccess: (ref) => `تم إرسال إثبات الدفع (${ref}). مساحة العمل بانتظار اعتماد الإدارة.`,
        viewStatementBtn: 'عرض / طباعة الفاتورة',
      },
      approvalStage: {
        eyebrow: 'المرحلة 04 · قفل انتظار اعتماد الدفع',
        lockTitle: 'مساحة العمل مقفلة لحين اعتماد الدفع بالكامل',
        lockSubtitle: 'تم استلام تفاصيل الدفع بنجاح. تبقى لوحة العمل ومراقبة الحالات مقفلة لحين مراجعة الإدارة المركزية واعتماد الدفعة بشكل كامل.',
        statusLabel: 'حالة التحقق',
        statusPending: 'بانتظار اعتماد الإدارة المركزية',
        autoCheckingNote: 'يتم فحص الحالة تلقائياً كل ٨ ثوانٍ',
        checkNowBtn: 'فحص حالة الاعتماد الآن',
        checkingBtn: 'جارٍ الفحص...',
        receiptSummaryTitle: 'ملخص طلب الدفع المُرسل',
        invoiceCol: 'الفاتورة',
        caseCol: 'الحالة',
        methodCol: 'الوسيلة',
        refCol: 'المرجع',
        amountCol: 'المبلغ',
        submittedAtCol: 'تاريخ الإرسال',
        receiptFileCol: 'الإيصال المرفق',
        previewReceiptBtn: 'معاينة الإيصال المشفّر',
        lockedModulesTitle: 'ما يفتح لك فور اعتماد الدفع',
        lockedModulesDesc: 'مراقبة الحالة المباشرة، خزنة الأدلة المشفرة، المراسلة الفورية مع الفريق، وتقارير التحقق من الإزالة.',
        viewStatementBtn: 'عرض / طباعة البيان',
        contactSupportBtn: 'مراسلة قسم المدفوعات',
        stillPendingToast: 'الدفع لا يزال قيد مراجعة الإدارة المركزية. يرجى المحاولة بعد قليل.',
      },
      unlockedStage: {
        bannerTitle: 'تم اعتماد الدفع · تم فتح مساحة العمل والمراقبة المباشرة',
        bannerSubtitle: (approvedCount) =>
          `لديك ${approvedCount} ${approvedCount === 1 ? 'حالة مفعّلة' : 'حالات مفعّلة'} الآن قيد المعالجة والمتابعة المستمرة حتى الإغلاق النهائي.`,
      },
    },
  },

  ku: {
    common: {
      brand: 'Full Remove',
      languageLabel: 'گۆڕینی زمان',
      signOut: 'چوونەدەرەوە',
      refresh: 'نوێکردنەوە',
      close: 'داخستن',
      cancel: 'پاشگەزبوونەوە',
      save: 'پاشەکەوت',
      send: 'ناردن',
      search: 'گەڕان',
      clear: 'سڕینەوە',
      resetFilters: 'پاککردنەوەی فلتەر',
      viewAll: 'بینینی هەمووی',
      exportCsv: 'داگرتنی CSV',
      exportPdf: 'داگرتنی PDF',
      download: 'داگرتن',
      loading: 'چاوەڕوان بە...',
      noResults: 'هیچ ئەنجامێک نەدۆزرایەوە.',
      unassigned: 'دیاری نەکراوە',
      none: 'نییە',
      optional: 'ئارەزوومەندانە',
      usd: 'دۆلار',
      filesCount: (n) => `${n} فایل`,
    },
    routes: {
      login: 'چوونەژوورەوە · Full Remove',
      workspace: 'شوێنکاری من · Full Remove',
      staff: 'پانێڵی تیم · Full Remove',
      platformOps: 'بەڕێوەبردنی ناوەندی · Full Remove',
      verify: 'پشتڕاستکردنەوەی بڕوانامە · Full Remove',
    },
    statuses: {
      submitted: 'نێردرا',
      reviewing: 'لە پێداچوونەوەدایە',
      needs_information: 'چاوەڕوانی وەڵامی تۆیە',
      approved: 'پەسەندکرا',
      submitted_to_platform: 'نێردرا بۆ پلاتفۆرم',
      action_taken: 'ڕێکار گیرایەبەر',
      resolved: 'تەواوبوو',
      rejected: 'داخراو (پەسەندنەکرا)',
      disputed: 'پێداچوونەوەی دووبارە',
      closed: 'داخراو',
      paid: 'پارەدراو',
      unpaid: 'نەدراو',
      pending_review: 'چاوەڕوانی پشکنینە',
      new: 'نوێ',
      reviewed: 'پشکنرا',
      archived: 'ئەرشیفکراو',
      converted: 'کرایە کەیس',
      open: 'کراوە',
      in_progress: 'لە کارکردندایە',
      waiting_customer: 'چاوەڕوانی بەکارهێنەرە',
      completed: 'تەواوبوو',
      confirmed_removed: 'لابراوە',
      still_accessible: 'هێشتا ماوە',
      redirected: 'ئاراستەکراوەتەوە',
      login_required: 'چوونەژوورەوە پێویستە',
      active: 'چالاک',
      suspended: 'ڕاگیراو',
      under_review: 'لەژێر پێداچوونەوەدایە',
      acknowledged: 'وەرگیراوە',
      prepared: 'ئامادەکراو',
      withdrawn: 'کێشراوەتەوە',
    },
    actions: {
      start_review: 'دەستپێکردنی پێداچوونەوە',
      request_info: 'داوای زانیاری لە بەکارهێنەر',
      request_information: 'داوای زانیاری لە بەکارهێنەر',
      approve: 'پەسەندکردنی کەیس',
      mark_submitted: 'نیشانکردن وەک نێردراو',
      mark_action: 'پلاتفۆرم هەنگاوی نا',
      mark_action_taken: 'پلاتفۆرم هەنگاوی نا',
      resolve: 'تەواوکردنی کەیس',
      finish_process: 'تەواوکردنی پڕۆسە',
      reject: 'داخستن بەبێ پەسەندکردن',
      reopen: 'کردنەوەی دووبارە',
      reopen_dispute: 'کردنەوەی دووبارە',
      close: 'داخستنی کەیس',
    },
    roles: {
      operations_admin: 'بەڕێوەبەری ناوەندی',
      case_manager: 'بەڕێوەبەری کەیس',
      support_agent: 'کارمەندی هاوکاری',
      privacy_officer: 'بەرپرسی نهێنی',
      auditor: 'چاودێر',
      owner: 'خاوەن',
      admin: 'سەرپەرشتیاری تیم',
      analyst: 'پێداچوونەوەر',
      viewer: 'تەنها خوێندنەوە',
      customer: 'بەکارهێنەر',
      staff: 'ستاف',
    },
    sla: {
      completed: 'تەواوبوو',
      on_track: 'لە کاتی خۆیدایە',
      due_soon: 'پێویستی بە وەڵامە',
      overdue: 'پێویستی بە سەرنجە',
    },
    priorityBadges: {
      high_priority: 'گرنگی بەرز',
      urgent: 'بەپەلە',
    },
    thresholdPresets: {
      strict: 'ئاگادارکردنەوەی دواکەوتن: ١٢ / ٢٤ کاتژمێر',
      standard: 'ئاگادارکردنەوەی دواکەوتن: ٢٤ / ٤٨ کاتژمێر',
      relaxed: 'ئاگادارکردنەوەی دواکەوتن: ٤٨ / ٧٢ کاتژمێر',
    },
    phases: {
      investigation: {
        label: 'پشکنینی بەڵگە',
        desc: 'ئێمە لینک و وێنە و بەڵگەکانی خاوەندارێتی دەپشکنین.',
      },
      submission: {
        label: 'ناردنی سکاڵا',
        desc: 'داواکاریی فەرمی بۆ پلاتفۆرمەکە دەنێرین.',
      },
      pending_verification: {
        label: 'چاوەڕوانی پلاتفۆرم',
        desc: 'بەدواداچوون دەکەین و دەپشکنین ئایا ناوەڕۆکەکە لابراوە.',
      },
      resolved: {
        label: 'تەواوبوو',
        desc: 'ئەنجامەکە پشکنرا و کۆتا ڕاپۆرت بۆ تۆ پاشەکەوت کرا.',
      },
    },
    journeyMilestones: {
      submission: { label: 'نێردرا', shortLabel: 'نێردرا' },
      investigation: { label: 'پشکنینی تیم', shortLabel: 'پشکنین' },
      platform_action: { label: 'ڕاگەیەندرا', shortLabel: 'ناردن' },
      verification: { label: 'پشتڕاستکرایەوە', shortLabel: 'تەواو' },
      completed: 'تەواوبوو',
      actionNeeded: 'وەڵام پێویستە',
      inProgress: 'لە کارکردندایە',
      pending: 'هەنگاوی دواتر',
    },
    activityCategories: {
      all: 'هەمووی',
      case_workflow: 'کەیس و فایل',
      payment_billing: 'پارەدان',
      security_role: 'تیم و دەسەڵات',
      support_privacy: 'هاوکاری و نهێنی',
      system_modification: 'سیستەم',
    },
    activityShortTone: {
      case_workflow: 'کەیس',
      payment_billing: 'پارەدان',
      security_role: 'دەسەڵات',
      support_privacy: 'هاوکاری',
      system_modification: 'سیستەم',
    },
    login: {
      backHome: 'گەڕانەوە بۆ سەرەکی',
      portalTag: 'پۆرتاڵی تایبەتی بەکارهێنەر',
      eyebrow: 'چوونەژوورەوەی پۆرتاڵی کڕیار',
      signInMode: 'چوونەژوورەوە',
      registerMode: 'دروستکردنی هەژمار',
      title: 'بەخێربێیتەوە بۆ Full Remove',
      registerTitle: 'هەژماری تایبەتی کڕیار دروست بکە',
      subtitle:
        'بە ئیمەیڵ و کۆدی یەکجارەکی بچۆرەژوورەوە بۆ بەردەوامبوون لە ڕێڕەوی پاراستن.',
      registerSubtitle:
        'بە کۆدی پشتڕاستکردنەوەی ئیمەیڵ هەژماری خۆت تۆمار بکە و پاشان داواکاری لابردن بنێرە.',
      fullNameLabel: 'ناوی تەواو',
      fullNamePlaceholder: 'ناوی تەواو یان نووسینگە',
      phoneLabel: 'تەلەفۆن / واتساپ',
      phonePlaceholder: '+964 7xx xxx xxxx',
      emailLabel: 'ئیمەیڵەکەت',
      emailPlaceholder: 'you@example.com',
      sendCode: 'ناردنی کۆدی پشتڕاستکردنەوە',
      sendingCode: 'دەنێردرێت...',
      codeSentToast: (email) => `کۆدێکی یەکجارەکی بۆ ${email} دروستکرا.`,
      devCodePrefix: 'کۆدی چوونەژوورەوەت:',
      codeLabel: 'کۆدی ٦ ژمارەیی',
      signInBtn: 'بەردەوامبوون بۆ پۆرتاڵ',
      signingInBtn: 'دەپشکنرێت...',
      changeEmail: 'گۆڕینی ئیمەیڵ',
      networkErrorStart: 'پەیوەندی بە سێرڤەرەوە نەکرا. تکایە دووبارە هەوڵبدە.',
      networkErrorVerify: 'پشکنینی کۆد سەرکەوتوو نەبوو. دووبارە هەوڵبدە.',
      codeSendFailed: 'ناردنی کۆد سەرکەوتوو نەبوو.',
      codeInvalid: 'ئەم کۆدە هەڵەیە یان بەسەرچووە.',
      securityNote: 'چوونەژوورەوەکەت بە تۆکنی واژۆکراو و کوکی پارێزراو پارێزگاری لێدەکرێت.',
    },
    workspace: {
      roleLabel: 'شوێنکاری بەکارهێنەر',
      breadcrumbRoot: 'شوێنکار',
      switchToStaff: 'کردنەوەی پانێڵی تیم',
      openMenu: 'کردنەوەی لیست',
      newCaseBtn: '+ کەیسی نوێ',
      loadingText: 'شوێنکارەکەت دەکرێتەوە...',
      loadError: 'کردنەوەی شوێنکار سەرکەوتوو نەبوو.',
      nav: {
        overview: 'پوختە',
        cases: 'کەیسەکانم',
        submit: 'داواکاری نوێ',
        packages: 'خزمەتگوزارییەکان',
        billing: 'پارەدان',
        support: 'یارمەتی و هاوکاری',
        notifications: 'ئاگادارکردنەوە',
        account: 'هەژمار و نهێنی',
      },
      summary: {
        title: 'پوختەی کەیسەکان',
        subtitle: 'کەیسە کراوەکانت و تێکڕای کاتی وەڵامدانەوە بە خێرایی.',
        resolutionRate: 'تەواوبوو:',
        ofTotal: (resolved, total) => `${resolved} لە ${total}`,
        activeCasesLabel: 'کەیسە کراوەکان',
        outOfTotal: (total) => `لە کۆی ${total} کەیس`,
        awaitingReply: (n) => `${n} چاوەڕوانی وەڵامی تۆن`,
        avgTimeLabel: 'تێکڕای کات',
        acrossSubmissions: (total) => `تێکڕای کات لە ${total} کەیسدا`,
        resolvedAvg: (val) => `تێکڕای تەواوبووەکان: ${val}`,
      },
      kpis: {
        total: { label: 'هەموو کەیسەکان', note: 'کۆی داواکارییەکانت' },
        inProgress: { label: 'لە کارکردندایە', note: 'لای تیم یان پلاتفۆرم' },
        needsAttention: { label: 'وەڵامی تۆی دەوێت', note: 'پێویستی بە زانیاری زیادەیە' },
        resolved: { label: 'تەواوبوو', note: 'پشکنراو و داخراو' },
      },
      search: {
        globalPlaceholder: 'گەڕان لە کەیسەکان بە کۆد، ناونیشان، یان دۆخ...',
        globalAriaLabel: 'گەڕانی گشتی لە کەیسەکان بە کۆد، ناونیشان، یان دۆخ',
        viewMatchesBtn: (count) => `بینین (${count})`,
        overviewPlaceholder: 'فلتەرکردن بە کۆد، ناونیشان، یان دۆخ (نموونە: FR-2026-1038)...',
        casesPlaceholder: 'گەڕان بە کۆد، ناونیشان، یان دۆخ...',
        activeOnly: 'تەنها کەیسە کراوەکان',
        allCases: 'هەموو کەیسەکان',
        allStatuses: 'هەموو دۆخەکان',
        shownCount: (shown, total) => `پیشاندانی ${shown} لە ${total}`,
        noMatch: (q) => `هیچ کەیسێک لەگەڵ "${q}" نەگونجا.`,
        sortNewest: 'نوێترین یەکەم',
        sortOldest: 'کۆنترین یەکەم',
        sortCaseAz: 'ژمارەی کەیس A–Z',
        sortStatus: 'بەپێی دۆخ',
      },
      overview: {
        activeCasesTitle: 'کەیسەکانت',
        recentUpdatesTitle: 'دوایین نوێکارییەکان',
        noActivityYet: 'هێشتا هیچ نوێکارییەک نییە.',
      },
      tracker: {
        detailEyebrow: 'قۆناغی ئێستا',
        overviewTitle: 'پێشکەوتنی کەیس و تۆماری کاتی',
        overviewSubtitle: 'هەموو هەنگاوەکان لە پشکنینی بەڵگەوە تا پشتڕاستکردنەوەی کۆتایی ببینە.',
        liveActive: 'نوێکاری ڕاستەوخۆ چالاکە',
        reconnecting: 'پەیوەندیکردنەوە...',
        connecting: 'پەیوەندی دەبەسترێت...',
        syncedAt: (t) => `نوێکرایەوە ${t} UTC`,
        oldestFirst: 'کۆنترین ← نوێترین',
        newestFirst: 'نوێترین یەکەم',
        emptyText: 'داواکارییەکی نوێ بنێرە بۆ شوێنکەوتنی هەموو هەنگاوەکان لێرە.',
        activityLogTitle: 'تۆماری هەنگاوەکان',
        eventsCount: (n) => `${n} نوێکاری`,
        showFewer: 'کەمتر پیشان بدە',
        showAllEvents: (n) => `بینینی هەموو ${n} نوێکارییەکە`,
        noEvents: 'هێشتا هیچ نوێکارییەک تۆمار نەکراوە.',
        pendingOver: (duration, hours) => `چاوەڕوانە ${duration} (زیاتر لە ${hours} کاتژمێر)`,
        journeyHeading: 'ڕێڕەوی کەیس لە سەرەتاوە تا کۆتایی',
      },
      alerts: {
        ariaLabel: 'ئاگادارکردنەوەی کەیس',
        urgentInput: 'وەڵام پێویستە',
        resolved: 'تەواوبوو',
        statusAlerts: 'ئاگادارییەکان',
        popoverTitle: 'نوێکاری کەیسەکان',
        popoverSummary: (u, r) => `${u} چاوەڕوانی تۆیە · ${r} تەواوبوو`,
        resolvedNote: 'پشکنرا و تەواوکرا',
        emptyAlerts: 'هەموو شتێک ڕێکە — هیچ ئاگادارییەکی بەپەلە نییە.',
        unreadCount: (n) => `${n} ئاگاداری نەخوێندراوە`,
        viewAllAlerts: 'بینینی هەموو ئاگادارییەکان',
        viewResolution: 'بینینی ئەنجام',
        replyNow: 'ئێستا وەڵام بدەرەوە',
        dismiss: 'لابردن',
        removedBadge: 'سڕینەوە پشتڕاستکرایەوە',
        removedTitle: 'ناوەڕۆک بە سەرکەوتوویی لابرا',
        removedBannerDesc: 'لابردنی ناوەڕۆک پشتڕاستکرایەوە. بڕوانامەی داخستنەکەت ئامادەیە بۆ داگرتن.',
      },
      casesTable: {
        caseNum: 'کەیس #',
        subject: 'ناونیشان',
        platform: 'پلاتفۆرم',
        files: 'فایلەکان',
        journey: 'پێشکەوتن',
        status: 'دۆخ',
        response: 'کات',
      },
      submitForm: {
        title: 'دەستپێکردنی کەیسی نوێ',
        subtitle:
          'لینکەکە بنێرە و پێمان بڵێ چی ڕوویداوە. دەتوانیت ڕاستەوخۆ دوای دروستکردن وێنە و بەڵگە باربکەیت.',
        caseTitleLabel: 'ناونیشانی کورت',
        caseTitlePlaceholder: 'نموونە: هەژماری ساختە بە ناوی من لە ئینستاگرام',
        platformLabel: 'ئەپ یان ماڵپەڕ',
        platformPlaceholder: 'Instagram، TikTok، ماڵپەڕ...',
        urlLabel: 'لینکی ناوەڕۆکەکە',
        categoryLabel: 'جۆری کێشەکە چییە؟',
        categories: {
          impersonation: 'هەژماری ساختە یان بەکارهێنانی ناو',
          deepfake: 'دیپفەیک یان دەستکاری زیرەکی دەستکرد',
          extortion: 'هەڕەشە و ڕەشبگیری',
          copyright: 'وێنە یان کاری دزراو',
          privacy: 'بڵاوکردنەوەی زانیاری یان وێنەی تایبەت',
          harassment: 'گێچەڵ یان پۆستی زیانبەخش',
          other: 'کێشەی تری ناوەڕۆک',
        },
        detailsLabel: 'ڕوونکردنەوەی ڕووداوەکە',
        detailsPlaceholder: 'وردەکاری پێویست بنووسە تا تیمەکەمان خێراتر پشکنینی بۆ بکات...',
        submitBtn: 'ناردنی داواکاری',
        readinessEyebrow: 'پشکنینی ئامادەیی',
        targetSla: 'یەکەم پێداچوونەوە',
        whereWeReport: 'شوێنی سکاڵا',
        suggestedService: 'خزمەتگوزاری گونجاو',
        checklistTitle: 'چی زیاتر یارمەتیدەرە',
        createdBanner: (caseNum) => `کەیسی ${caseNum} دروستکرا. ئێستا دەتوانیت وێنە و بەڵگە باربکەیت.`,
        createFailed: 'دروستکردنی کەیس سەرکەوتوو نەبوو. تکایە ناونیشان و لینک بپشکنە.',
      },
      packagesTab: {
        formTitle: 'دیاریکردنی خزمەتگوزاری بۆ کەیسێک',
        attachBtn: 'دروستکردنی پسوڵە',
        firstReview: (h) => `یەکەم پشکنین لە ماوەی ${h} کاتژمێردا`,
        selectBtn: 'هەڵبژاردن',
        invoiceGenerated: (invNum, amt) => `پسوڵەی ${invNum} بە بڕی ${amt} ئامادەکرا.`,
      },
      billingTab: {
        cardTitle: 'پارەدان بە کارت',
        autoVerified: 'پشتڕاستکردنەوەی خێرا',
        selectUnpaidInvoice: 'پسوڵەیەکی نەدراو هەڵبژێرە',
        cardHolderPlaceholder: 'ناوی سەر کارت',
        cardLast4Placeholder: '٤ ژمارەی کۆتایی (نموونە: 4242)',
        payNowBtn: 'ئێستا پارە بدە',
        payingBtn: 'جێبەجێ دەکرێت...',
        manualTitle: 'حەواڵەی بانکی یان پارەدانی دەستی',
        selectInvoice: 'پسوڵە هەڵبژێرە',
        methods: {
          bank_transfer: 'حەواڵەی بانکی',
          cash: 'پسوڵەی کاش لە نووسینگە',
          manual: 'کۆدی پسوڵەی تر',
        },
        receiptCodePlaceholder: 'کۆدی پسوڵە یان ژمارەی حەواڵە',
        submitProofBtn: 'ناردنی بەڵگەی پارەدان',
        searchPlaceholder: 'گەڕان لە پسوڵەکان...',
        sortNewest: 'نوێترین یەکەم',
        sortAmountHigh: 'بەرزترین بڕ',
        sortAmountLow: 'نزمترین بڕ',
        sortStatus: 'دۆخ',
        summaryTotalBilled: 'کۆی گشتی پسوڵەکان',
        summaryPaid: 'دراوی پەسەندکراو',
        summaryRemaining: 'ماوەی باڵانس',
        summaryPending: 'لە پێداچوونەوەدایە',
        cols: {
          invoice: 'پسوڵە',
          caseNum: 'کەیس #',
          service: 'خزمەتگوزاری',
          amount: 'بڕ',
          balance: 'ماوە',
          status: 'دۆخ',
          receipt: 'پسوڵە',
        },
        viewPrint: 'بینین / چاپ',
        statementEyebrow: 'پسوڵەی Full Remove',
        billedAccount: 'هەژماری بەکارهێنەر',
        statusDate: 'دۆخ و بەروار',
        printBtn: 'چاپکردنی پسوڵە',
        cardSuccess: (ref, invNum) => `پارەدان پەسەندکرا (${ref}) — ${invNum} ئێستا دراوە.`,
        manualSuccess: (ref) => `پسوڵەی ${ref} بۆ تیمی پێداچوونەوە نێردرا.`,
        gammalTitle: 'پارەدان بە Gammal Tech Pay',
        gammalBadge: 'پشتڕاستکراوەی RS256 · USD / کارت / جزدان',
        gammalDesc:
          'پارەدان بە شێوەیەکی پارێزراو لە دەروازەی Gammal Tech تەواو بکە و بە شێوەی خۆکار پسوڵەکەت پشتڕاست دەکرێتەوە.',
        gammalPayBtn: 'پارەدانی ئۆنلاین بە Gammal Tech',
        gammalRedirecting: 'دەروازەی Gammal Tech دەکرێتەوە...',
        gammalNotConfiguredNote:
          'دەروازە چاوەڕوانی زیادکردنی GAMMAL_PROJECT_ID دەکات لە پەڕگەی config.local.php.',
        gammalProjectLabel: 'ناسنامەی پڕۆژە',
        gammalCurrencyLabel: 'دراو',
        gammalPublicKeyLabel: 'کلیلی گشتی',
        gammalKeyReady: 'کلیلی RS256 ئامادەیە',
        gammalKeyViaUrl: 'پشتڕاستکردنەوە لە ڕێگەی بەستەر',
        gammalNotSet: 'دانەنراوە',
        gammalAmountLabel: 'بڕی پسوڵە',
        gammalViewKeyBtn: 'پیشاندانی کلیلی گشتی',
        gammalHideKeyBtn: 'شاردنەوەی کلیلی گشتی',
      },
      paymentSuccessPage: {
        verifyingTitle: 'پارەدانی Gammal Tech پشتڕاست دەکرێتەوە',
        verifyingSubtitle: 'پشکنینی واژۆی نهێنی کۆدی پارەدان لەگەڵ سێرڤەرەکانی Gammal Tech...',
        verifiedTitle: 'پارەدان پشتڕاستکرایەوە و پسوڵە درا',
        verifiedSubtitle: 'پسوڵەکەت وەک دراو تۆمارکرا و کەیسەکەت لە پێشینە دانرا.',
        alreadyProcessedNote: 'ئەم مامەڵەیە پێشتر پشتڕاست کراوەتەوە و جێگیر کراوە.',
        failedTitle: 'پشتڕاستکردنەوەی پارەدان تەواو نەبوو',
        missingTokenNote:
          'هیچ payment_token لە لینکەکەدا نەدۆزرایەوە. تکایە لە بەشی پارەدانەوە دەستپێبکەرەوە.',
        authRequiredTitle: 'چوونەژوورەوە بکە بۆ تۆمارکردنی ئەم پارەدانە',
        authRequiredBody:
          'کۆدی پارەدانەکەت پارێزراوە. تکایە بچۆ ژوورەوە بۆ پشتڕاستکردنەوەی خاوەندارێتی پسوڵە.',
        signInBtn: 'چوونەژوورەوە و پشتڕاستکردنەوە',
        retryVerifyBtn: 'دووبارە پشکنینەوە',
        returnWorkspaceBtn: 'گەڕانەوە بۆ بەشی پارەدان',
        invoiceLabel: 'پسوڵە',
        txnLabel: 'ژمارەی مامەڵە',
        amountLabel: 'بڕی دراو',
        statusLabel: 'دۆخی دەروازە',
      },
      supportTab: {
        formTitle: 'پرسیار لە تیمەکەمان بکە',
        subjectPlaceholder: 'چۆن دەتوانین یارمەتیت بدەین؟',
        categories: {
          takedown: 'پرسیار لەسەر کەیس',
          billing: 'پارەدان و پسوڵەکان',
          general: 'پرسیاری گشتی',
        },
        priorities: {
          normal: 'ئاسایی',
          high: 'بەپەلە',
        },
        msgPlaceholder: 'نامەکەت لێرە بنووسە...',
        createBtn: 'ناردنی نامە',
        replyPlaceholder: 'وەڵام بنووسە...',
        replyBtn: 'ناردن',
        emptyTickets: 'هێشتا هیچ داواکاری هاوکاری نییە.',
        createdBanner: (tNum) => `داواکاری هاوکاری ${tNum} نێردرا.`,
        replyPosted: 'وەڵامەکەت نێردرا.',
      },
      notificationsTab: {
        title: (unread) => `ئاگادارکردنەوەکان (${unread} نەخوێندراوە)`,
        markAllRead: 'هەمووی وەک خوێندراو دیاری بکە',
        markRead: 'وەک خوێندراو',
        empty: 'هیچ ئاگادارکردنەوەیەک نییە.',
      },
      accountTab: {
        profileTitle: 'زانیاری پەیوەندی و خەزنەی ناسنامە (KYC)',
        fullNamePlaceholder: 'ناوی تەواو',
        phonePlaceholder: 'ژمارەی مۆبایل یان واتساپ',
        idDocPlaceholder: 'بەڵگەنامەی ناسنامە / پاسپۆرت (PDF, JPG, PNG)',
        photoPlaceholder: 'وێنەی ڕووخسار بۆ دڵنیاکردنەوە (JPG, PNG, WebP)',
        idDocUploadLabel: 'ناسنامە یان پاسپۆرت (کۆدکراو بە AES-256-GCM)',
        facePhotoUploadLabel: 'وێنەی ڕووخسار (کۆدکراو بە AES-256-GCM)',
        kycHint: 'فایلەکان بە شێوەی کۆدکراو لە خەزنەی پارێزراودا هەڵدەگیرێن. بارکردنی فایلی نوێ دۆخەکە دەگەڕێنێتەوە بۆ چاوەڕوانی پشکنین.',
        kycFileLimitError: 'قەبارەی فایلی ناسنامە لە سنووری 10 مێگابایت زیاترە.',
        kycFileTypeError: 'فۆرماتی فایل پشتگیری ناکرێت. PDF/JPEG/PNG بۆ ناسنامە یان JPEG/PNG/WebP بۆ وێنە بەکاربهێنە.',
        kycEncryptedBadge: 'خەزنەی AES-256-GCM',
        kycDownloadBtn: 'داگرتنی کۆپی کۆدکراو',
        kycClearBtn: 'لابردن',
        kycStatusLabel: 'دۆخی پشتڕاستکردنەوەی ناسنامە (KYC)',
        kycReviewedNoteLabel: 'تێبینی پێداچوونەوە',
        kycStatuses: {
          pending: 'چاوەڕوانی پشکنین',
          verified: 'پشتڕاستکرایەوە',
          rejected: 'ڕەتکرایەوە',
        },
        saveProfileBtn: 'پاشەکەوتکردنی زانیاری و خەزنەی KYC',
        privacyTitle: 'زانیاری و نهێنیپارێزی تۆ',
        exportJson: 'داگرتنی زانیارییەکانم (JSON)',
        requestExport: 'داوای کۆپی هەموو زانیارییەکانم',
        requestDeletion: 'داوای سڕینەوەی زانیاری هەژمارەکەم',
        notesPlaceholder: 'تێبینی بۆ تیمی نهێنی...',
        submitRequestBtn: 'ناردنی داواکاری',
        submittedTitle: 'داواکارییە نێردراوەکانی نهێنی',
        profileSaved: 'زانیارییەکان و خەزنەی KYC بە سەرکەوتوویی پاشەکەوت کران.',
        requestSaved: 'داواکاری نهێنیت بۆ پێداچوونەوە نێردرا.',
      },
      caseModal: {
        tabs: {
          timeline: 'نوێکارییەکان',
          evidence: (n) => `فایلەکان (${n})`,
          messages: (n) => `نامەکان (${n})`,
        },
        timelineTitle: 'کاتبەندی کەیس',
        submissionsTitle: 'سکاڵا نێردراوەکان بۆ پلاتفۆرم',
        verificationsTitle: 'پشکنینی ئەنجام',
        uploadTitle: 'بارکردنی ڤیدیۆ، وێنەی شاشە یان بەڵگە',
        evTitlePlaceholder: 'ناونیشانی فایل (نموونە: ڤیدیۆی ساختە یان وێنەی سکرین)',
        evCategories: {
          screenshot: 'وێنەی شاشە',
          ownership_proof: 'بەڵگەی خاوەندارێتی',
          identity: 'پشتڕاستکردنەوەی ناسنامە',
          correspondence: 'ئیمەیڵ و نامەکان',
          threat_log: 'بەڵگەی هەڕەشە و ڕەشبگیری',
        },
        attachFileLabel: 'فایلێک هەڵبژێرە (PDF, JPG, PNG, MP4, WebM, MOV · تا ٢٥ مێگابایت)',
        stagedLabel: (name, size) => `ئامادەیە: ${name} (${size})`,
        previewFile: 'پێشبینینی فایل',
        fileNamePlaceholder: 'ناوی فایل (ئارەزوومەندانە)',
        refUrlPlaceholder: 'لینکی پەیوەندیدار (ئارەزوومەندانە)',
        notePlaceholder: 'تێبینییەکی کورت بۆ تیمەکە...',
        saveEvidenceBtn: 'پاشەکەوتکردنی فایل بە پارێزراوی',
        decryptDownload: 'داگرتنی فایل',
        noEvidence: 'هێشتا هیچ فایلێک بارنەکراوە.',
        replyPlaceholder: 'نامەیەک بۆ تیمی کەیسەکەت بنووسە...',
        sendReplyBtn: 'ناردن',
        noMessages: 'هێشتا هیچ نامەیەک نییە.',
        evidenceSaved: (hash) => `فایلەکە بە پارێزراوی پاشەکەوت کرا (ناسەرەوە ${hash}).`,
        messageSent: 'نامەکەت بۆ تیمەکە نێردرا.',
      },
      previewModal: {
        eyebrow: 'پێشبینینی فایل',
        fitView: 'گونجاندن لەگەڵ شاشە',
        fullSize: 'قەبارەی تەواو',
        textContentLabel: 'ناوەڕۆکی بەڵگەنامە',
        truncatedNotice: 'پیشاندانی یەکەم ١٢٬٠٠٠ پیت',
        emptyText: '(فایلی بەتاڵ)',
        unsupportedTitle: 'پێشبینینی ڕاستەوخۆ بۆ ئەم جۆرە فایلە بەردەست نییە',
        unsupportedBody: (fileName, mime) =>
          `فایلی "${fileName}" (${mime}) ئامادەیە و بە شێوەی کۆدکراو پاشەکەوت دەکرێت کاتێک دەینێریت.`,
        securityNote: 'بە شێوەی پارێزراو و کۆدکراو هەڵدەگیرێت',
        removeFile: 'لابردنی فایل',
        closePreview: 'داخستن',
        confirmSave: 'پاشەکەوتکردن لە کەیسدا',
      },
    },
    staff: {
      brandTitle: 'Full Remove',
      consoleLabel: 'پانێڵی تیم',
      breadcrumbRoot: 'تیم',
      openCentralAdmin: 'بەڕێوەبردنی ناوەندی',
      backToWorkspace: 'دیمەنی بەکارهێنەر',
      loadingText: 'لیستی کارەکان دەکرێتەوە...',
      loadError: 'کردنەوەی پانێڵی تیم سەرکەوتوو نەبوو.',
      nav: {
        cases: 'لیستی کەیسەکان',
        inquiries: 'نامەکانی ماڵپەڕ',
        billing: 'لینکی پارەدان و QR',
        team: 'ئەندامانی تیم',
      },
      kpis: {
        total: 'هەموو کەیسەکان',
        open: 'کەیسە کراوەکان',
        waitingClient: 'چاوەڕوانی بەکارهێنەر',
        resolved: 'تەواوبوو',
      },
      billingSummary: {
        unpaidInvoices: 'پسوڵە نەدراوەکان',
        pendingQr: 'لینکی QR چاوەڕوان',
        settledQr: 'لینکی QR دراو',
        configuredWallets: 'جزدانە چالاکەکان',
      },
      filters: {
        searchPlaceholder: 'گەڕان بە ژمارەی کەیس، بەکارهێنەر، یان پلاتفۆرم...',
        assignedToMe: 'تەنها کەیسەکانم',
        sortNewest: 'نوێترین یەکەم',
        sortOldest: 'کۆنترین یەکەم',
        sortCaseAz: 'کەیس A–Z',
        sortStatus: 'دۆخ',
      },
      casesTable: {
        caseNum: 'کەیس #',
        client: 'بەکارهێنەر',
        title: 'ناونیشان',
        platform: 'پلاتفۆرم',
        owner: 'بەرپرس',
        status: 'دۆخ',
        response: 'کات',
      },
      inquiriesTable: {
        sender: 'نێردەر',
        topic: 'بابەت',
        message: 'نامە',
        status: 'دۆخ',
        actions: 'کردارەکان',
        convertBtn: 'کردنەوەی کەیس',
        caseOpened: 'کەیس کرایەوە',
        markReviewed: 'نیشانکردن وەک پشکنراو',
        convertedToast: (c) => `نامەکە بوو بە کەیسی ${c}.`,
        updatedToast: 'نامەکە نوێکرایەوە.',
      },
      teamTab: {
        inviteTitle: 'بانگهێشتکردنی هاوکار',
        emailPlaceholder: 'teammate@fremove.com',
        sendInviteBtn: 'ناردنی بانگهێشت',
        member: 'ئەندام',
        role: 'ڕۆڵ',
        status: 'دۆخ',
        manage: 'کردار',
        makeAdmin: 'بکەرە سەرپەرشتیار',
        pauseAccess: 'ڕاگرتن',
        invitedToast: (email) => `بانگهێشت نێردرا بۆ ${email}.`,
      },
      caseModal: {
        actionsTitle: 'هەنگاوەکان و بەرپرس',
        assignedTo: 'سپێردراوە بە:',
        unassignedPool: 'هێشتا نەسپێردراوە',
        draftNoticeBtn: 'ئامادەکردنی نامەی لابردن',
        actionNotePlaceholder: 'تێبینی ئارەزوومەندانە بۆ ئەم گۆڕانکارییە...',
        logSubmissionTitle: 'تۆمارکردنی زانیاری ناردن بۆ پلاتفۆرم',
        channels: {
          platform_portal: 'فۆڕمی ناو پلاتفۆرم',
          web_form: 'فۆڕمی فەرمی وێب',
          email: 'ئیمەیڵی یاسایی / سکاڵا',
        },
        extRefPlaceholder: 'ژمارەی تیکێتی پلاتفۆرم (وەک IG-99104)',
        subSummaryPlaceholder: 'پوختەی ئەوەی نێردراوە...',
        saveSubmissionBtn: 'پاشەکەوتکردن',
        submissionSaved: 'تۆماری سکاڵا پاشەکەوت کرا.',
        verifyTitle: 'پشکنینی دۆخی لینک',
        runUrlCheck: 'ئێستا لینکەکە بپشکنە',
        checkingUrl: 'دەپشکنرێت...',
        verNotesPlaceholder: 'تێبینی پشکنین...',
        saveVerifyBtn: 'پاشەکەوتی پشکنین',
        verifySaved: 'ئەنجامی پشکنین تۆمارکرا.',
        evidenceTitle: (n) => `فایلەکانی بەکارهێنەر (${n})`,
        noEvidence: 'هێشتا هیچ فایلێک نییە.',
        replyClientTitle: 'نامە بۆ بەکارهێنەر',
        replyClientPlaceholder: 'وەڵامێک کە بەکارهێنەر دەیبینێت...',
        teamNoteTitle: 'تێبینی تایبەتی تیم',
        teamNotePlaceholder: 'تەنها بۆ ستاف دیارە...',
        saveNoteBtn: 'پاشەکەوتکردن',
        noticeRecorded: (c) => `سکاڵاکە بۆ ${c} تۆمارکرا.`,
        kycSectionTitle: 'پشتڕاستکردنەوەی ناسنامەی بەکارهێنەر (KYC)',
        kycIdDocLabel: 'ناسنامەی فەرمی',
        kycFacePhotoLabel: 'وێنەی ڕووخسار',
        kycNoFile: 'هیچ فایلێک لە خەزنەدا نییە',
        kycNotePlaceholder: 'تێبینی بڕیاری پشکنین (ئارەزوومەندانە)...',
        kycVerifyBtn: 'پشتڕاستکردنەوەی KYC',
        kycRejectBtn: 'ڕەتکردنەوە',
        kycResetPendingBtn: 'گەڕاندنەوە بۆ چاوەڕوان',
        kycUpdatedToast: (status) => `دۆخی KYC نوێکرایەوە: ${status}.`,
      },
      noticeModal: {
        eyebrow: 'ئامادەکاری نامەی لابردن',
        recipientDesk: 'دەنێردرێت بۆ:',
        channels: {
          platform_rights: 'بەشی سەلامەتی پلاتفۆرم',
          registrar_whois: 'هۆست یان تۆمارکەری دۆمەین',
          search_deindex: 'لابردن لە گەڕان',
          publisher_legal: 'بڵاوکەرەوەی ماڵپەڕ',
        },
        packetLabel: 'دەقی نامەکە (دەستکاریدەکرێت، لەگەڵ لیستی بەڵگەکان)',
        copyBtn: 'کۆپیکردن',
        copiedBtn: 'کۆپی کرا',
        downloadTxt: 'داگرتنی .txt',
        refPlaceholder: 'ژمارەی سەرچاوە',
        recordBtn: 'تۆمارکردن وەک نێردراو',
        recordingBtn: 'تۆمار دەکرێت...',
        domainIntel: {
          heading: 'پشکنینی RDAP / DNS و ئیمەیڵی سکاڵای هۆست',
          lookupPlaceholder: 'دۆمەین یان لینک (وەک: fake-brand.com)',
          lookupBtn: 'پشکنینی دۆمەین',
          lookingUpBtn: 'دەپشکنرێت...',
          registrarLabel: 'تۆمارکەر و IANA',
          registrarAbuseLabel: 'ئیمەیڵی سکاڵای تۆمارکەر',
          hostingLabel: 'تۆڕی هۆست / ASN',
          hostingAbuseLabel: 'ئیمەیڵی سکاڵای هۆست',
          nameserversLabel: 'ناوسێرڤەرەکان (NS)',
          ipsLabel: 'ناونیشانی IP',
          unavailable: 'بڵاونەکراوەتەوە',
          emptyNotice: 'هیچ تۆمارێکی گشتی DNS یان RDAP بۆ ئەم دۆمەینە نەدۆزرایەوە. دۆمەینێکی کارا بنووسە.',
          applyToNotice: 'ناردنی زانیارییەکان بۆ ناو نامەکە',
          copyEmail: 'کۆپیکردنی ئیمەیڵ',
        },
      },
      auditActivity: {
        title: 'چالاکی تۆماری وردبینی (٣٠ ڕۆژی ڕابردوو)',
        subtitle: 'زۆربوونی ڕۆژانەی چوونەژوورەوە، گۆڕینی دۆخی کەیسەکان و کردارە کارگێڕییەکان لە audit_logs.',
        refreshBtn: 'نوێکردنەوەی هێڵکاری',
        loading: 'چالاکی ٣٠ ڕۆژە باردەکرێت...',
        errorText: 'بارکردنی چالاکی تۆماری وردبینی سەرکەوتوو نەبوو.',
        retryBtn: 'دووبارە هەوڵبدەرەوە',
        emptyText: 'هیچ چالاکییەکی گونجاو لە ٣٠ ڕۆژی ڕابردوودا تۆمار نەکراوە.',
        modeStacked: 'ئاستی مەترسی',
        modeTotal: 'کۆی گشتی',
        modeAlerts: 'ئاگادارکردنەوەکان',
        categoryAll: 'هەموو جۆرەکان',
        categories: {
          auth: 'چوونەژوورەوە و سێشن',
          case_workflow: 'ڕەوتی کەیسەکان',
          payment_billing: 'پارەدان و پسوڵە',
          security_role: 'ڕۆڵ و ئاسایش',
          support_privacy: 'پشتگیری و نهێنی',
          deletion: 'سڕینەوە و هەڵوەشاندنەوە',
          system_modification: 'گۆڕانکاری سیستەم',
        },
        stats: {
          totalEvents: 'کۆی ٣٠ ڕۆژ',
          dailyAverage: 'تێکڕای ڕۆژانە',
          peakDay: 'بەرزترین ڕۆژ',
          alertsCount: 'ئاگاداری و هەستیار',
          activeDays: (active, windowDays) => `${active}/${windowDays} ڕۆژی چالاک`,
        },
        legend: {
          info: 'ئاسایی (زانیاری)',
          warning: 'ئاگاداری / سەرنەکەوتوو',
          critical: 'کرداری هەستیار',
          totalLine: 'ڕەوتی ٧ ڕۆژە',
        },
        tooltip: {
          eventsLabel: 'چالاکی',
          info: 'ئاسایی',
          warning: 'ئاگاداری',
          critical: 'هەستیار',
          deniedOrFailed: 'ڕەتکراوە / شکستهێناو',
        },
        svgAriaLabel: 'هێڵکاری D3 بۆ فرێکوێنسی چالاکی audit_logs لە ٣٠ ڕۆژی ڕابردوودا',
        searchPlaceholder: 'فلتەر بەپێی ناوی بەکارهێنەر یان جۆری کردار...',
        clearSearch: 'سڕینەوە',
        entriesHeading: 'تۆمارەکانی وردبینی',
        matchingCount: (shown, total) => `پیشاندانی ${shown} لە کۆی ${total} تۆماری گونجاو`,
        emptySearchText: 'هیچ تۆمارێکی وردبینی لەگەڵ ئەو ناوی بەکارهێنەرە یان جۆری کردارە ناگونجێت.',
        showAllBtn: (total) => `پیشاندانی هەموو (${total})`,
        showFewerBtn: 'پیشاندانی کەمتر',
        columns: {
          time: 'کات (UTC)',
          user: 'بەکارهێنەر',
          action: 'جۆری کردار',
          target: 'ئامانج',
          severity: 'ئاستی مەترسی',
        },
      },
    },
    admin: {
      brandTitle: 'بەڕێوەبردنی ناوەندی',
      breadcrumbRoot: 'ئادمین',
      openStaffConsole: 'پانێڵی تیم',
      openClientWorkspace: 'دیمەنی بەکارهێنەر',
      loadingText: 'بەڕێوەبردنی ناوەندی دەکرێتەوە...',
      loadError: 'کردنەوەی بەڕێوەبردنی ناوەندی سەرکەوتوو نەبوو.',
      nav: {
        overview: 'پوختە',
        customers: 'بەکارهێنەران',
        payments: 'پارەدانەکان',
        cases: 'کەیسەکان',
        support: 'هاوکاری',
        requests: 'داواکاری نهێنی',
        audit: 'چالاکی ڕاستەوخۆ',
        reports: 'ڕاپۆرتەکان',
        visitors: 'سەردانکەران',
        roles: 'ڕۆڵەکانی تیم',
      },
      overviewKpis: {
        customers: { label: 'بەکارهێنەران', sub: 'هەژمارە چالاکەکان' },
        cases: { label: 'هەموو کەیسەکان', sub: (att) => `${att} پێویستی بە سەرنجە · کراوە / کۆی گشتی` },
        payments: { label: 'پارەدان بۆ پشکنین', sub: 'حەواڵە چاوەڕوانکراوەکان' },
        support: { label: 'لیستی هاوکاری', sub: 'کراوە / کۆی داواکارییەکان' },
        requests: { label: 'داواکاری نهێنی', sub: 'داواکاری داگرتن یان سڕینەوە' },
        inquiries: { label: 'نامەکانی ماڵپەڕ', sub: 'نامە نوێیەکانی سەرەکی' },
      },
      securityPosture: {
        criticalBadge: 'کرداری خێرا پێویستە · ژینگەی فەرمی',
        advisoryBadge: 'پشکنینی ئاسایشی پێش بڵاوکردنەوە',
        criticalTitle: 'کۆدی پێشبینین هێشتا لە ژینگەی فەرمیدا چالاکە',
        advisoryTitle: 'پێش بڵاوکردنەوە لە Hostinger ڕێکخستنەکانی ئاسایش توند بکە',
        criticalSubtitle:
          'دەستبەجێ ALLOW_DEV_LOGIN_CODE = false لە config.local.php ناچالاک بکە بۆ دڵنیابوون لە ناردنی کۆد تەنها بە ئیمەیڵ.',
        advisorySubtitle:
          'پێشبینینی کۆد تەنها بۆ پەرەپێدانە، و پێش بڵاوکردنەوە لە Hostinger دەبێت لەگەڵ SMTP و CRON_SECRET ناچالاک بکرێت.',
        configHint:
          'پەڕگەی php-backend/config.local.php.example کۆپی بکە بۆ config.local.php لە Hostinger بە ALLOW_DEV_LOGIN_CODE = false و smtp.hostinger.com:465 و CRON_SECRET.',
        alerts: {
          dev_login_code_active: 'پیشاندانی کۆدی پشکنین لە وەڵامدا (ALLOW_DEV_LOGIN_CODE) ئێستا چالاکە.',
          smtp_unconfigured: 'ڕێکخستنی ئیمەیڵی SMTP هێشتا دانەنراوە.',
          cron_secret_missing: 'کلیلی CRON_SECRET بەتاڵە — کارپێکردنی خۆکاری چاودێری ڕاگیراوە.',
        },
        chips: {
          devCodeActive: 'کۆدی پێشبینین: چالاکە',
          smtpMissing: 'SMTP: دانەنراوە',
          cronMissing: 'CRON_SECRET: نییە',
        },
      },
      gammalSetup: {
        title: 'زانیارییەکانی ڕێکخستنی Gammal Tech Payment',
        subtitle:
          'ئەم نرخانە ڕێک لە پنێڵی my.gammal.tech -> Edit Project -> Payments دابنێ.',
        configuredBadge: 'دەروازە ئامادەیە',
        pendingBadge: 'Project ID پێویستە',
        projectNameLabel: 'ناوی پڕۆژە / ناوی گشتی',
        publicNameLabel: 'ناوی گشتی پڕۆژە',
        domainsLabel: 'دۆمەینە ڕێگەپێدراوەکان (Allowed Domains)',
        verificationFileLabel: 'شوێنی پەڕگەی پشتڕاستکردنەوە',
        loginCallbackLabel: 'Login Callback URL',
        paymentCallbackLabel: 'Payment Callback URL *',
        webhookLabel: 'Webhook URL (واژۆی RS256)',
        copyBtn: 'کۆپی',
        copiedBtn: 'کۆپی کرا',
        showDetailsBtn: 'پیشاندانی زانیاری بەستنەوە',
        hideDetailsBtn: 'شاردنەوەی زانیاری بەستنەوە',
        uploadHint:
          'پەڕگەی gammal-tech.html ڕاستەوخۆ باربکە ناو public_html پێش ئەوەی کلیک لە "Save & Verify" بکەیت.',
        envHint:
          'ناسنامەی پڕۆژەکەت وەک GAMMAL_PROJECT_ID لە config.local.php زیاد بکە.',
      },
      broadcast: {
        title: 'ناردنی ئاگاداری بۆ بەکارهێنەران',
        allClients: 'هەموو هەژمارەکان',
        subjectPlaceholder: 'ناونیشانی ئاگاداری...',
        bodyPlaceholder: 'پەیامێکی کورت بنووسە بۆ زەنگی ئاگادارکردنەوەی بەکارهێنەر...',
        sendBtn: 'ناردنی ئاگاداری',
        sentToast: 'ئاگادارکردنەوەکە بۆ بەکارهێنەر نێردرا.',
      },
      intake: {
        title: 'دوایین نامەکانی ماڵپەڕ',
        converted: 'کەیس کرایەوە',
        convertBtn: 'کردنەوەی کەیس',
        convertedToast: 'نامەکە گۆڕدرا بۆ کەیسی چالاک.',
      },
      customersView: {
        registered: 'هەژمارە تۆمارکراوەکان',
        activeBilling: 'پسوڵە و پلانە چالاکەکان',
        needingAttention: 'کەیسە چاوەڕوانکراوەکان',
        cols: {
          organization: 'بەکارهێنەر / شوێنکار',
          contact: 'ئیمەیڵ',
          cases: 'کەیس',
          invoices: 'پسوڵە',
          kyc: 'ناسنامە',
          access: 'دۆخ',
          actions: 'کردارەکان',
        },
        profileBtn: 'وردەکاری',
        viewCasesBtn: 'کەیسەکان',
        restoreBtn: 'چالاککردنەوە',
        suspendBtn: 'ڕاگرتن',
      },
      paymentsView: {
        summaryCollected: 'کۆکراوەی پەسەندکراو',
        summaryPending: 'چاوەڕوانی پشکنین',
        summaryApprovedCount: 'پسوڵەی پەسەندکراو',
        ledgerTitle: 'تۆماری پشکنینی پارەدانەکان',
        searchPlaceholder: 'گەڕان بە پسوڵە، بەکارهێنەر، ژمارەی مامەڵە...',
        allStatuses: 'هەموو دۆخەکان',
        allMethods: 'هەموو شێوازەکان',
        reviewedByPrefix: 'پشکنرا لەلایەن',
        cols: {
          invoiceRef: 'پسوڵە و ژمارە',
          client: 'بەکارهێنەر',
          amount: 'بڕ',
          status: 'دۆخ',
          decision: 'پشکنین و بڕیار',
        },
        notePlaceholder: 'تێبینی کورت...',
        approveBtn: 'پەسەندکردن',
        rejectBtn: 'ڕەتکردنەوە',
        previewReceiptBtn: 'بینینی پسوڵە',
        downloadReceiptBtn: 'داگرتنی پسوڵە',
        noReceiptFile: 'تەنها ژمارەی مامەڵە',
      },
      casesView: {
        searchPlaceholder: 'گەڕان بە ژمارەی کەیس، بەکارهێنەر، پلاتفۆرم...',
        clearOrgFilter: (org) => `سڕینەوەی فلتەر (${org})`,
        cols: {
          caseNum: 'کەیس #',
          client: 'بەکارهێنەر',
          subject: 'ناونیشان',
          platform: 'پلاتفۆرم',
          owner: 'بەرپرس',
          status: 'دۆخ',
          response: 'کات',
        },
      },
      supportView: {
        cols: {
          ticket: 'تیکێت #',
          client: 'بەکارهێنەر',
          subject: 'بابەت',
          priority: 'گرنگی',
          status: 'دۆخ',
        },
      },
      requestsView: {
        cols: {
          client: 'بەکارهێنەر',
          type: 'جۆر',
          notes: 'تێبینی',
          status: 'دۆخ',
          action: 'کردار',
        },
        notePlaceholder: 'تێبینی...',
        completeBtn: 'تەواوکرا',
      },
      reportsView: {
        startDate: 'لە بەرواری',
        endDate: 'تا بەرواری',
        approvedRevenue: 'کۆی گشتی پەسەندکراو',
        exportCsv: 'داگرتنی CSV',
      },
      visitorsView: {
        liveSummary: (online, rpm, country) =>
          `${online} ئێستا سەرهێڵن · ${rpm} بینین/خولەک · زۆرترین وڵات: ${country}`,
        last7Days: '٧ ڕۆژی ڕابردوو',
        last30Days: '٣٠ ڕۆژی ڕابردوو',
        sessions: 'سەردانەکان',
        uniqueVisitors: 'سەردانکەران',
        pageViews: 'بینینی پەڕەکان',
        conversions: 'نامەی نێردراو',
        trafficTitle: 'هاتوچۆ لە کاتژمێری ڕابردوودا',
        cols: {
          session: 'کۆدی سەردان',
          location: 'شوێن',
          device: 'ئامێر و وێبگەڕ',
          pages: 'یەکەم ← کۆتا پەڕە',
          views: 'بینین',
          inquiry: 'نامە',
        },
        convertedTag: 'نێردرا',
      },
      rolesView: {
        formTitle: 'زیادکردن یان نوێکردنەوەی ڕۆڵ',
        emailPlaceholder: 'team@fremove.com',
        assignBtn: 'پاشەکەوتکردنی ڕۆڵ',
        cols: {
          email: 'ئیمەیڵ',
          role: 'ڕۆڵ',
          status: 'دۆخ',
          manage: 'کردار',
        },
        activate: 'چالاککردن',
        suspend: 'ڕاگرتن',
      },
      profileModal: {
        eyebrow: 'وردەکاری بەکارهێنەر',
        email: 'ئیمەیڵ',
        phone: 'مۆبایل',
        workspace: 'شوێنکار',
        idDoc: 'فایلی ناسنامە',
        facePhoto: 'وێنەی ڕووخسار',
        kycTitle: 'خەزنەی KYC و دۆخی پشکنین',
      },
      caseModal: {
        statusControl: 'گۆڕینی دۆخ',
        updateStatusBtn: 'نوێکردنەوەی دۆخ',
        ownerTitle: 'بەرپرسی کەیس',
        assignBtn: 'پاشەکەوتی بەرپرس',
        replyTitle: 'وەڵام بۆ بەکارهێنەر',
        replyPlaceholder: 'پەیامێکی دیار بۆ بەکارهێنەر...',
        sendBtn: 'ناردنی وەڵام',
        privateNoteTitle: 'تێبینی ناوخۆیی',
        privateNotePlaceholder: 'تێبینی تایبەتی تیم...',
        saveNoteBtn: 'پاشەکەوت',
        filingTitle: 'تۆمارکردنی سکاڵای پلاتفۆرم',
        refPlaceholder: 'ژمارە (وەک META-9421)',
        filingNotePlaceholder: 'چی نێردرا...',
        saveFilingBtn: 'پاشەکەوتی سکاڵا',
        verifyTitle: 'پشتڕاستکردنەوەی ئەنجام',
        verifyNotePlaceholder: 'تێبینی پشکنین...',
        saveVerifyBtn: 'پاشەکەوتی پشکنین',
        evidenceTitle: (n) => `فایلە بارکراوەکان (${n})`,
      },
      ticketModal: {
        replyPlaceholder: 'وەڵام بۆ بەکارهێنەر...',
        sendReply: 'ناردنی وەڵام',
        notePlaceholder: 'تێبینی تایبەتی تیم...',
        saveNote: 'پاشەکەوت',
        saveStatus: 'نوێکردنەوەی دۆخ',
      },
      activityLog: {
        title: 'تۆماری چالاکی ڕاستەوخۆ',
        connected: 'پەیوەندی ڕاستەوخۆ چالاکە',
        reconnecting: 'پەیوەندیکردنەوە...',
        connecting: 'پەیوەندی دەبەسترێت...',
        disconnected: 'پەیوەندی پچڕا',
        operatorsOnline: (n) => `${n} کەس سەرهێڵە`,
        pause: 'وەستان',
        resume: 'بەردەوامبوون',
        resumeQueued: (n) => `بەردەوامبوون (${n} نوێ)`,
        fullLog: 'تۆماری تەواو',
        searchPlaceholder: 'گەڕان بە ناو، کردار، یان بابەت...',
        emptyText: 'هیچ چالاکییەک لەگەڵ فلتەرەکە ناگونجێت.',
        cols: {
          time: 'کات',
          area: 'بەش',
          summary: 'چی ڕوویدا',
          by: 'لەلایەن',
          item: 'بابەت',
          client: 'بەکارهێنەر',
        },
        details: {
          eventId: 'کۆدی ڕووداو',
          timestamp: 'کات (UTC)',
          actor: 'ئەنجامدەر',
          target: 'ئامانج',
        },
      },
    },
    enhancements: {
      quickJump: {
        buttonLabel: 'بازدانی خێرا',
        title: 'بازدانی خێرا لە پۆرتاڵدا',
        placeholder: 'ناوی بەش، کۆدی کەیس (وەک FR-2026-1041)، یان پلاتفۆرم بنووسە...',
        empty: 'هیچ بەش یان کەیسێکی گونجاو نەدۆزرایەوە.',
        sectionsLabel: 'بەشەکان',
        casesLabel: 'کەیسەکان',
        hint: 'تیرەکان و Enter بەکاربهێنە · Esc بۆ داخستن',
      },
      templates: {
        heading: 'قاڵبی خێرا',
        subtitle: 'جۆرێک هەڵبژێرە بۆ پڕکردنەوەی خێرای جۆری سکاڵا و وردەکارییەکان.',
        checklistTitle: 'پشکنینی ئامادەیی داواکاری',
        checkUrlOk: 'شێوازی بەستەری ڕاستەوخۆ دروستە',
        checkUrlTodo: 'بەستەرێکی تەواو بنووسە کە بە https:// دەست پێبکات',
        checkDescOk: 'ڕوونکردنەوەکە وردەکاری پێویستی تێدایە',
        checkDescTodo: 'لانی کەم ١٥ پیت دەربارەی کێشەکە بنووسە',
        checkProofTip: 'دوای ناردن، وێنەی شاشە یان بەڵگەی خاوەندارێتی باربکە بۆ پشکنینی خێراتر.',
        items: {
          impostor: {
            label: 'هەژماری ساختە / خۆناساندن',
            sampleTitle: 'هەژماری ساختە ناو و وێنەکانم بەکاردەهێنێت',
            sampleDesc:
              'ئەم هەژمارە وێنەکانمی کۆپی کردووە و بە ناوی منەوە پەیام بۆ خەڵک دەنێرێت.',
          },
          private_media: {
            label: 'وێنە یان ڤیدیۆی تایبەت',
            sampleTitle: 'بڵاوکردنەوەی وێنە یان ڤیدیۆی تایبەت بێ ڕەزامەندی',
            sampleDesc:
              'میدیای کەسیی تایبەتم لەم کەناڵە یان پەڕەیە بێ ڕەزامەندیی خۆم بڵاوکراوەتەوە.',
          },
          deepfake: {
            label: 'ناوەڕۆکی زیرەکی دەستکرد',
            sampleTitle: 'ڤیدیۆ یان وێنەی دەستکاریکراوی AI بە ڕوخسارم',
            sampleDesc:
              'ئەم پۆستە دەستکاری زیرەکی دەستکرد بۆ ڕوخسار یان دەنگم بەکاردەهێنێت بێ مۆڵەت.',
          },
          brand_clone: {
            label: 'ماڵپەڕی ساختە / لاساییکردنەوە',
            sampleTitle: 'ماڵپەڕی ساختە ناو و براندی کارەکەمان بەکاردەهێنێت',
            sampleDesc:
              'ئەم ماڵپەڕە لۆگۆ و شێوازی فرۆشگاکەمانی کۆپی کردووە بۆ هەڵخەڵەتاندنی سەردانکەران.',
          },
          copyright: {
            label: 'مافی لەبەرگرتنەوە / کاری دزراو',
            sampleTitle: 'دووبارە بڵاوکردنەوەی وێنە یان بەرهەمی ڕەسەن بێ مۆڵەت',
            sampleDesc:
              'کاری داهێنەرانەی خۆم لێرە بێ ڕەزامەندی کۆپی کراوە و بڵاوکراوەتەوە.',
          },
        },
      },
      certificate: {
        downloadBtn: 'بڕوانامەی داخستن (PDF)',
        issueEmailBtn: 'دەرکردن و ناردنی بڕوانامە بە ئیمەیڵ',
        issueEmailSent: (caseNumber) => `بڕوانامەی فەرمی لابردن بۆ ${caseNumber} دەرکرا و بە ئیمەیڵ نێردرا.`,
        printableBtn: 'بڕوانامەی فەرمی پشتڕاستکردنەوە',
        copySealBtn: 'کۆپیکردنی کۆدی مۆر',
        sealCopied: 'کۆپی کرا',
        printNowBtn: 'چاپکردنی بڕوانامە',
        sealCodeLabel: 'کۆدی پشتڕاستکردنەوەی گشتی',
        mirrorSummaryLabel: 'بەستەرە لابراوەکان',
        verifyOnlineHint: 'لە هەر کاتێکدا لە /verify دڵنیاببەوە',
        title: 'پوختەی فەرمی لابردن و پشتڕاستکردنەوە',
        subtitle: 'دەرچوو لە تۆمارەکانی پشتڕاستکردنەوەی Full Remove',
        caseNumber: 'کۆدی کەیس',
        client: 'کڕیار',
        platform: 'پلاتفۆرم',
        targetUrl: 'بەستەری ئامانج',
        status: 'دۆخی ئێستا',
        submitted: 'نێردراوە لە',
        updated: 'دوایین نوێکردنەوە',
        filingHeader: 'تۆماری ناردن بۆ پلاتفۆرم',
        verificationHeader: 'دوایین پشکنینی بەستەر',
        evidenceHeader: 'بەڵگە ئەرشیفکراوەکان (SHA-256)',
        noFiling: 'هێشتا هیچ ناردنێکی دەرەکی تۆمار نەکراوە.',
        noVerification: 'هێشتا پشکنینی ڕاستەوخۆی بەستەر ئەنجام نەدراوە.',
        noEvidence: 'هیچ فایلێکی بەڵگە هاوپێچ نەکراوە.',
        toastDownloaded: (caseNumber) => `بڕوانامەی PDF بۆ ${caseNumber} پاشەکەوت کرا.`,
        downloadReportBtn: 'داگرتنی ڕاپۆرت',
        evidenceReportTitle: 'ڕاپۆرتی بەڵگەکانی کەیس و پشتڕاستکردنەوەی فەرمی',
        workspaceReportTitle: 'دۆسیەی گشتی بەڵگە و کەیسەکان',
        generatedAt: 'دەرچوو لە',
        caseDescription: 'پوختەی کەیس',
        evidenceCountLabel: (n) => `${n} بەڵگەی تۆمارکراو`,
        evidenceColItem: 'بەڵگە و تێبینی',
        evidenceColCategory: 'جۆر',
        evidenceColIntegrity: 'دڵنیایی و شفرەکردن',
        evidenceColRecorded: 'کاتی تۆمارکردن',
        encryptedVaultLabel: 'قاسەی AES-256-GCM',
        metadataOnlyLabel: 'تۆماری داتا',
        casesCountLabel: (n) => `${n} دۆسیە`,
      },
      watchlist: {
        label: 'چاودێری بەستەر',
        active: 'لەژێر چاودێریدایە',
        paused: 'چاودێری وەستاوە',
        enableBtn: 'چالاککردنی چاودێری بەستەر',
        pauseBtn: 'وەستاندنی چاودێری',
        activeNote: 'تیمەکە بەردەوام چاودێری ئەم بەستەرە دەکات بۆ دڵنیابوون لە مانەوەی لابردنەکە.',
      },
      queueFilters: {
        all: 'هەموو',
        open: 'کراوەکان',
        submitted: 'نوێ',
        reviewing: 'لە پشکنیندایە',
        needs_information: 'زانیاری پێویستە',
        submitted_to_platform: 'لای پلاتفۆرم',
        resolved: 'تەواوبوو',
        watched: 'لیستی چاودێری',
        sortUrgentSla: 'بەپەلەترین SLA یەکەم',
        exportCsv: 'هەناردەی CSV',
        selectedCount: (n) => `${n} هەڵبژێردراوە`,
        assignMe: 'بیدە بە خۆم',
        startReview: 'دەستپێکردنی پشکنین',
        toggleWatch: 'گۆڕینی چاودێری',
        clearSelection: 'پاککردنەوە',
        bulkUpdated: (n) => `${n} کەیس نوێکرایەوە.`,
        selectAll: 'هەڵبژاردنی هەموو کەیسە پیشاندراوەکان',
      },
      recheck: {
        toggleBtn: 'گەڕانەوەی ناوەڕۆک ڕابگەیەنە / داوای پشکنینەوەی دووبارە',
        title: 'داواکردنی پشکنینی دووبارە',
        subtitle: 'ئەگەر لینکەکە دووبارە کارا بووەوە یان کۆپی هاوشێوە بڵاوکرایەوە، تیمەکەمان بەخێرایی دەیپشکنێتەوە.',
        reasonLabel: 'چی ڕوویداوە؟',
        reasonPlaceholder: 'ڕوونیکەرەوە بۆچی ئەم کەیسە پێویستی بە پشکنینی دووبارەیە (لانی کەم ٨ پیت)...',
        urlLabel: 'لینکی نوێ یان گەڕاوە (ئارەزوومەندانە)',
        urlPlaceholder: 'https://...',
        submitBtn: 'ناردنی داواکاری پشکنینی دووبارە',
        submittingBtn: 'دەنێردرێت...',
        successBanner: (caseNumber) => `پشکنینی دووبارە بۆ ${caseNumber} کرایەوە و چاودێری چالاککرا.`,
      },
      watchlistSweep: {
        runBtn: 'پشکنینی گشتیی لیستی چاودێری',
        runningBtn: 'لینکەکان دەپشکنرێن...',
        monitoredCount: (n) => `${n} چاودێریکراو`,
        summaryBanner: (checked, removed, online, flagged) =>
          `${checked} لینکی چاودێریکراو پشکنرا: ${removed} لابراوە، ${online} هێشتا ماوە${flagged > 0 ? ` (${flagged} ئاگاداری گەڕانەوە)` : ''}.`,
      },
      quickReplies: {
        heading: 'وەڵامە خێراکان:',
        items: [
          {
            id: 'docs_needed',
            label: 'بەڵگەی خاوەندارێتی',
            text: 'تکایە ناسنامە یان بەڵگەی ڕوونی خاوەندارێتی لە بەشی فایلەکان باربکە بۆ تەواوکردنی سکاڵاکە.',
          },
          {
            id: 'filed_platform',
            label: 'نێردرا بۆ پلاتفۆرم',
            text: 'ڕاپۆرتی فەرمیی لابردنمان بۆ تیمی پلاتفۆرمەکە نارد و بەدواداچوون بۆ وەڵامەکە دەکەین.',
          },
          {
            id: 'verify_removed',
            label: 'لابردن پشتڕاستکرایەوە',
            text: 'هەواڵێکی خۆش — پشکنینی ڕاستەوخۆ پشتڕاستی کردەوە کە ناوەڕۆکەکە چیتر لەسەر هێڵ نەماوە.',
          },
          {
            id: 'recheck_started',
            label: 'پشکنینی دووبارە دەستیپێکرد',
            text: 'کەیسەکەتمان بۆ پشکنینی بەپەلەی دووبارە کردەوە و چاودێری بەردەوامی لینکمان چالاک کرد.',
          },
        ],
      },
      analytics: {
        title: 'شیکاری پلاتفۆرم و جۆرەکان',
        subtitle: 'ڕێژەی تەواوبوون، کەیسە چالاکەکان، پابەندبوون بە کات، و تێکڕای ماوە بۆ هەر پلاتفۆرمێک.',
        slaCompliance: 'پابەندبوون بە SLA',
        watchedLinks: 'لینکی چاودێریکراو',
        overdueCases: 'کەیسە دواکەوتووەکان',
        resolutionRate: 'ڕێژەی چارەسەر',
        byPlatform: 'کەیسەکان بەپێی پلاتفۆرم',
        byCategory: 'کەیسەکان بەپێی جۆر',
        platformCol: 'پلاتفۆرم',
        totalCol: 'کۆ',
        resolvedCol: 'تەواوبوو',
        rateCol: 'ڕێژە %',
        avgTurnaroundCol: 'تێکڕای کات',
        exportPlatformCsv: 'هەناردەی CSV پلاتفۆرمەکان',
        emptyText: 'لەم ماوەیەدا هیچ کەیسێک نییە.',
      },
      verifyPage: {
        backHome: 'گەڕانەوە بۆ سەرەتا',
        eyebrow: 'پشکنینی گشتی تۆمار',
        title: 'پشتڕاستکردنەوەی مۆری بڕوانامەی Full Remove',
        subtitle: 'کۆدی مۆرەکە (وەک FR-SEAL-1022A4) یان کۆدی کەیس بنووسە بۆ بینینی دۆخی لابردن بێ ئاشکراکردنی زانیاری کەسی.',
        placeholder: 'کۆدی مۆر بنووسە (نموونە: FR-SEAL-1022A4)',
        verifyBtn: 'پشتڕاستکردنەوە',
        verifyingBtn: 'دەپشکنرێت...',
        privacyNote: 'ناوی کڕیار، ئیمەیڵ و بەڵگە تایبەتەکان بە نهێنی دەپارێزرێن.',
        validBadge: 'تۆماری فەرمی و پشتڕاستکراوی Full Remove',
        caseNumber: 'کۆدی کەیس',
        platform: 'پلاتفۆرم',
        status: 'دۆخی کەیس',
        submittedAt: 'کرایەوە لە',
        latestCheck: 'دوایین پشکنین',
        mirrorsLabel: 'بەستەرە لابراوەکان',
        mirrorsCount: (removed, total) => `${removed} لە ${total} لابراون`,
        notFoundTitle: 'هیچ تۆمارێکی هاوتا نەدۆزرایەوە',
        notFoundBody: 'دڵنیاببەوە لە کۆدی مۆرەکە لەسەر بڕوانامەی PDF یان پەیوەندی بە خاوەنی کەیسەکەوە بکە.',
        openLogin: 'کردنەوەی پانێڵی کڕیار',
      },
      caseActivityLog: {
        title: 'تۆماری چالاکی کەیسەکان',
        subtitle: 'نوێکارییەکانی دۆخ و ڕێکارە کارگێڕییەکان',
        filters: {
          all: 'هەموو',
          status: 'نوێکاری دۆخ',
          admin: 'ڕێکاری کارگێڕی',
        },
        allCasesOption: 'هەموو کەیسەکان',
        searchPlaceholder: 'گەڕان لە تۆمار یان کۆد',
        sortNewest: 'نوێترین سەرەتا',
        sortOldest: 'کۆنترین سەرەتا',
        summaryCounts: (total, statusUpdates, adminActions) =>
          `${total} تۆمار · ${statusUpdates} دۆخ · ${adminActions} کارگێڕی`,
        kinds: {
          status_update: 'نوێکاری دۆخ',
          admin_action: 'ڕێکاری کارگێڕی',
        },
        actors: {
          client: 'کڕیار',
          staff: 'تیمی کەیس',
          platform: 'پلاتفۆرم',
          system: 'چاودێری خۆکار',
        },
        eventLabels: {
          submitted: 'کەیس نێردرا',
          reviewing: 'لێکۆڵینەوە دەستیپێکرد',
          needs_information: 'زانیاری زیاتر داواکرا',
          approved: 'پەسەندکرا بۆ ناردن',
          submitted_to_platform: 'نێردرا بۆ پلاتفۆرم',
          action_taken: 'پلاتفۆرم هەنگاوی نا',
          resolved: 'لابرا و چارەسەرکرا',
          rejected: 'ڕەتکرایەوە',
          disputed: 'دووبارە پشکنین کرایەوە',
          closed: 'داخرا',
          watchlist_monitor: 'چاودێری بەستەر نوێکرایەوە',
          platform_submission: 'سکاڵا بۆ پلاتفۆرم نێردرا',
          platform_response: 'وەڵامی پلاتفۆرم تۆمارکرا',
          verification_check: 'پشکنینی ڕاستەوخۆی بەستەر',
          watchlist_sweep: 'پشکنینی خۆکاری چاودێری',
          staff_evidence: 'بەڵگەی پشتڕاستکراوی ستاف',
          staff_message: 'ئاگاداری تیمی پسپۆڕ',
          evidence_added: 'بەڵگە ئەرشیفکرا',
        },
        empty: 'هیچ تۆمارێکی چالاکی لەگەڵ ئەم فلتەرەدا ناگونجێت.',
        openCaseLabel: 'کردنەوەی کەیس',
        visualStatuses: {
          pending: 'چاوەڕوانە',
          in_progress: 'لە کارکردندایە',
          resolved: 'چارەسەرکرا',
          attention: 'پێداچوونەوە پێویستە',
        },
      },
      evidenceDropZone: {
        overviewTitle: 'هاوپێچکردنی بەڵگە و ڤیدیۆی پاڵپشت',
        overviewSubtitle:
          'وێنە، PDF یان ڤیدیۆی دیپفەیک و هەڕەشە ڕاستەوخۆ ڕابکێشە بۆ کەیسێکی چالاک. فایلەکان بە شێوەی multipart باردەکرێن و بە AES-256-GCM کۆد دەکرێن.',
        activeCaseLabel: 'کەیسی چالاک',
        categoryLabel: 'جۆری بەڵگە',
        titleLabel: 'ناونیشانی بەڵگەنامە',
        titlePlaceholder: 'نموونە: کلیپی ڤیدیۆی ساختە یان وێنەی سکرین',
        notesPlaceholder: 'تێبینی دڵخوازانە بۆ تیمی کەیس',
        noActiveCases: 'هەموو کەیسەکان لە ئێستادا داخراون یان چارەسەرکراون.',
        dropPrompt: 'فایلێکی PDF، وێنە یان ڤیدیۆ (MP4, WebM, MOV) ڕابکێشە بۆ ئێرە',
        browseBtn: 'هەڵبژاردنی فایل',
        acceptedFormatsHint: 'PDF، وێنە (JPEG/PNG) یان ڤیدیۆ (MP4/WebM/MOV) · زۆرترین قەبارە 25 MB',
        draggingHint: 'فایلەکە دابنێ بۆ بارکردنی کۆدکراو',
        unsupportedTypeError: 'تەنها فایلەکانی PDF و JPEG و PNG و ڤیدیۆی MP4 و WebM و MOV پەسەندکراون.',
        fileTooLargeError: 'قەبارەی فایلەکە لە سنووری 25 مێگابایت زیاترە.',
        attachBtn: 'هاوپێچکردن بۆ کەیسی چالاک',
        attachingBtn: 'بارکردن و کۆدکردن...',
        stagedReady: 'ئامادەیە بۆ بارکردنی کۆدکراو',
      },
    },
    paymentsModule: {
      paymentHistory: {
        title: 'مێژووی مامەڵە و پارەدانەکان',
        subtitle:
          'تۆماری تەواوی پسوڵەکانی ZainCash، QiCard، FIB، Gammal Tech، کارت و حەواڵە پەسەندکراوەکان.',
        refreshBtn: 'نوێکردنەوە',
        searchPlaceholder: 'گەڕان بە ژمارەی پسوڵە، سەرچاوە یان تێبینی...',
        allMethods: 'هەموو شێوازەکان',
        allStatuses: 'هەموو دۆخەکان',
        totalApproved: 'پەسەندکراو',
        totalPending: 'چاوەڕوانی پێداچوونەوە',
        countLabel: 'مامەڵەکان',
        emptyTitle: 'هێشتا هیچ مامەڵەیەک تۆمار نەکراوە',
        emptySubtitle:
          'پێشەکی، قیست و پارەدانی پسوڵەکان لێرەدا لەگەڵ پسوڵەی خۆکار پیشان دەدرێن.',
        loadingError: 'کردنەوەی مێژووی پارەدان سەرکەوتوو نەبوو.',
        cols: {
          date: 'بەروار',
          invoice: 'پسوڵە',
          method: 'شێواز',
          type: 'جۆر',
          reference: 'سەرچاوە',
          amount: 'بڕ',
          status: 'دۆخ',
        },
        methodLabels: {
          zaincash: 'ZainCash',
          qicard: 'QiCard',
          fib: 'بانکی عێراقی یەکەم (FIB)',
          gammal_pay: 'Gammal Tech',
          gammal_tech: 'دەروازەی Gammal Tech',
          card_gateway: 'کارتی خێرا',
          card_transfer: 'بەڵگەی پارەدان بە کارت',
          bank_transfer: 'حەواڵەی بانکی',
          cash: 'کاش لە نووسینگە',
          manual: 'پسوڵەی دەستی',
        },
        typeLabels: {
          full: 'تەواوی پسوڵە',
          deposit: 'پێشەکی',
          installment: 'قیست',
        },
        viewReceiptBtn: 'پسوڵە',
      },
      payLinks: {
        titleCustomer: 'پسوولەی پارەدانی QRـی ZainCash و QiCard و FIB',
        titleStaff: 'لینکی QRـی پسوڵە و بیرهێنانەوەی واتساپ',
        subtitleCustomer:
          'کۆدی QRـی نێردراو سکان بکە بۆ ناردنی پێشەکی یان قیست لە ڕێگەی ZainCash، QiCard یان FIB، پاشان ژمارەی مامەڵەکە بنێرە.',
        subtitleStaff:
          'لینکی QR بۆ پێشەکی و قیست دروست بکە لە ڕێگەی ZainCash، QiCard یان FIB و پسوڵە بە واتساپ بنێرە.',
        activeWalletsLabel: 'جزدانە چالاکەکانی وەرگرتن',
        zaincashTitle: 'ZainCash',
        qicardTitle: 'QiCard',
        fibTitle: 'FIB',
        copyWalletBtn: 'کۆپی جزدان',
        copiedBtn: 'کۆپی کرا',
        createTitle: 'دروستکردنی لینکی QRـی پارەدان',
        invoiceLabel: 'پسوڵە',
        noUnpaidInvoices: 'هەموو پسوڵەکان دراون',
        providerLabel: 'تۆڕی جزدان',
        typeLabel: 'جۆری پارەدان',
        typeFull: 'تەواوی باڵانس',
        typeDeposit: 'پێشەکی حجز',
        typeInstallment: 'قیست',
        depositPercentLabel: 'ڕێژەی پێشەکی %',
        installmentNumberLabel: 'ژمارەی قیست',
        installmentTotalLabel: 'کۆی قیستەکان',
        amountLabel: 'بڕ (USD)',
        remainingLabel: (amt) => `ماوە: ${amt}`,
        whatsappPhoneLabel: 'ژمارەی واتساپ',
        whatsappPhonePlaceholder: '+964 780 ...',
        noteLabel: 'تێبینی پارەدان (دڵخوازانە)',
        notePlaceholder: 'نموونە: پێشەکی قۆناغی یەکەم',
        generateBtn: 'دروستکردنی لینکی QR',
        generatingBtn: 'لینک دروست دەکرێت...',
        generatedSuccess: (invNum) => `لینکی پارەدان و QR بۆ ${invNum} ئامادەیە.`,
        activeLinksTitle: 'پسوولە QRـە نێردراوەکان',
        emptyLinks:
          'هێشتا هیچ پسوولەیەکی QRـی ZainCash، QiCard یان FIB بۆ هەژمارەکەت دەرنەکراوە. لەلایەن تیمی دارایی یان بەڕێوەبەری ناوەندی دروست دەکرێت.',
        statusLabels: {
          pending: 'چاوەڕوانی پارەدان',
          paid: 'درا · پسوڵە تۆمارکرا',
          cancelled: 'هەڵوەشاوەتەوە',
          expired: 'بەسەرچووە',
        },
        copyPayLinkBtn: 'کۆپی لینک',
        openPayPageBtn: 'کردنەوەی پەڕەی پارەدان',
        sendWhatsAppBtn: 'ناردن بە واتساپ',
        sendReminderBtn: 'بیرهێنانەوەی واتساپ',
        remindedCount: (n) => `${n} نێردرا`,
        cancelLinkBtn: 'هەڵوەشاندنەوە',
        settledRefLabel: 'ژمارەی مامەڵە',
        cancelledToast: 'لینکی پارەدان هەڵوەشێنرایەوە.',
        missingWalletHint: 'جزدان هێشتا لەلایەن بەڕێوەبەری سەرەکییەوە دانەنراوە.',
        customerNotice:
          'تەنها بەڕێوەبەری ناوەندی و ستافی دارایی دەتوانن کۆدی QRـی فەرمی ZainCash و QiCard و FIB دروست بکەن. کۆدی QR سکان بکە و پارە بنێرە، پاشان ژمارەی مامەڵەکە لە خوارەوە بنێرە.',
        submitTransferTitle: 'ناردن و پشتڕاستکردنەوەی پارەدان لە ڕێگەی QR',
        txRefPlaceholder: 'ژمارەی مامەڵە (ZC-884210)',
        payerNamePlaceholder: 'ناوی نێرەر (دڵخوازانە)',
        submitTransferBtn: 'ناردن و پشتڕاستکردنەوەی پارەدان',
        submittingTransferBtn: 'پشتڕاست دەکرێتەوە...',
        settledSuccess: (invNum) =>
          `پارەدان پشتڕاستکرایەوە و پسوڵە بۆ ${invNum} تۆمارکرا.`,
      },
      walletSettings: {
        title: 'جزدانەکانی ZainCash و QiCard و FIBـی ناوەند',
        subtitle:
          'بەڕێوەبردنی ناونیشانی فەرمی جزدانەکانی ZainCash و QiCard و FIB کە لە لینک و پەڕەکانی QRـدا پیشان دەدرێن.',
        roleBadgeAdmin: 'بەڕێوەبەری سەرەکی · دەستکاری دەکرێت',
        roleBadgeLocked: 'تەنها بەڕێوەبەرە سەرەکییەکان',
        lockedNotice:
          'تەنها بەڕێوەبەرە سەرەکییەکان (Owner یان Admin) دەتوانن ناونیشانی جزدانەکانی ZainCash و QiCard و FIB بگۆڕن.',
        zaincashWalletLabel: 'ژمارەی جزدان / ناسنامەی بازرگانی ZainCash',
        zaincashWalletPlaceholder: '0780 558 6584',
        zaincashTitleLabel: 'ناوی پیشاندانی ZainCash',
        qicardWalletLabel: 'هەژمار / کارتی QiCard',
        qicardWalletPlaceholder: '6218 0041 9204 8812',
        qicardTitleLabel: 'ناوی پیشاندانی QiCard',
        fibWalletLabel: 'هەژمار / کارتی / IBANـی FIB',
        fibWalletPlaceholder: '4490 1280 0031 7742',
        fibTitleLabel: 'ناوی پیشاندانی FIB',
        currencyLabel: 'دراو',
        instructionsLabel: 'ڕێنمایی پارەدان بۆ کڕیار',
        instructionsPlaceholder: 'ڕێنماییەکان لەسەر پەڕەی پارەدانی ئۆنلاین...',
        lastUpdatedLabel: (by) => `دوایین نوێکردنەوە لەلایەن ${by}`,
        saveBtn: 'پاشەکەوتکردنی جزدانەکان',
        savingBtn: 'پاشەکەوت دەکرێت...',
        savedSuccess: 'ناونیشانی جزدانەکانی ZainCash و QiCard و FIB نوێکرانەوە.',
      },
      publicPayPage: {
        eyebrow: 'دەروازەی پارەدانی دوور · Full Remove',
        loadingText: 'زانیاری پارەدان دەکرێتەوە...',
        notFoundTitle: 'لینکی پارەدان بەردەست نییە',
        notFoundSubtitle:
          'ئەم لینکە بوونی نییە یان هەڵوەشێنراوەتەوە. تکایە داوای لینکی نوێ بکە.',
        backHomeBtn: 'گەڕانەوە بۆ سەرەتا',
        portalBtn: 'پۆرتاڵی بەکارهێنەر',
        billSummaryTitle: 'پوختەی پسوڵە و باڵانس',
        invoiceLabel: 'پسوڵە',
        caseLabel: 'کەیس',
        serviceLabel: 'خزمەتگوزاری',
        clientLabel: 'هەژمار',
        totalBillLabel: 'کۆی پسوڵە',
        alreadyPaidLabel: 'پێشتر دراوە',
        remainingLabel: 'ماوەی باڵانس',
        amountDueNowLabel: 'بڕی ئەم لینکە',
        destinationTitle: 'ناونیشانی ناردن و کۆدی QR',
        scanQrHint: 'کۆدی QR سکان بکە یان ژمارەی جزدانەکە کۆپی بکە بۆ ناردنی بڕی دیاریکراو.',
        copyWalletBtn: 'کۆپی جزدان',
        confirmTitle: 'پشتڕاستکردنەوەی ناردن و تۆمارکردنی خۆکاری پسوڵە',
        confirmSubtitle:
          'دوای تەواوکردنی حەواڵەکە لە ZainCash، QiCard، یان FIB، ژمارەی مامەڵە بنووسە بۆ تۆمارکردنی پسوڵە بە شێوەی خۆکار.',
        txRefLabel: 'ژمارەی مامەڵەی ZainCash / QiCard / FIB',
        txRefPlaceholder: 'نموونە: ZC-984122، QI-774011، یان FIB-440291',
        payerNameLabel: 'ناوی نێردەر (دڵخوازانە)',
        payerNamePlaceholder: 'ناوی سەر جزدان',
        submitBtn: 'پشتڕاستکردنەوە و تۆمارکردنی پسوڵە',
        submittingBtn: 'تۆمار دەکرێت...',
        settledTitle: 'پارەدان پشتڕاستکرایەوە و پسوڵە تۆمارکرا',
        settledSubtitle: 'پسوڵەکەت بە شێوەی خۆکار پەسەندکرا و لە باڵانسی پسوڵە کەم کرایەوە.',
        alreadySettledNote: 'ئەم لینکە پێشتر دراوە و پسوڵەی بۆ کراوە.',
        receiptIdLabel: 'ژمارەی پسوڵەی تۆمارکراو',
        postedStatusLabel: 'دۆخی پسوڵە',
        autoApprovedTag: 'پەسەندکراوی خۆکار',
        cancelledBanner: 'ئەم لینکە هەڵوەشێنراوەتەوە و چیتر پارەدانی پێ ناکرێت.',
        expiredBanner: 'ئەم لینکە بەسەرچووە. تکایە داوای لینکی نوێی واتساپ بکە.',
      },
      systemControls: {
        heading: 'بەڕێوەبەری سەرەکی · ڕێگاکانی پارەدان و وەرگرتنی کەیس',
        subtitle:
          'چالاککردن یان ناچالاککردنی ZainCash، QiCard، FIB و Gammal Tech یەک بە یەک بۆ کڕیاران، یان وەستاندنی ناردنی کەیسی نوێ بە کاتی.',
        roleLockedNotice:
          'تەنها بەڕێوەبەرە سەرەکییەکان دەتوانن ڕێگاکانی پارەدان بگۆڕن یان ناردنی کەیسی نوێ بوەستێنن.',
        paymentMethodsTitle: 'ڕێگا چالاکەکانی پارەدان لەبەردەم کڕیاراندا',
        paymentMethodsHint:
          'هەر ڕێگایەک بە جیا کۆنتڕۆڵ بکە. ڕێگا ناچالاککراوەکان یەکسەر لە لای کڕیاران دەشاردرێنەوە.',
        otherMethodsTitle: 'بژاردە دەستییە زیاترەکان',
        methodActiveBadge: 'چالاکە · پیشان دەدرێت',
        methodPausedBadge: 'ناچالاکە · شاردراوەتەوە',
        activateBtn: 'چالاککردن',
        deactivateBtn: 'ناچالاککردن',
        gammalReadyBadge: 'دەروازە ئامادەیە',
        gammalNeedsConfigBadge: 'پێویستی بە GAMMAL_PROJECT_ID هەیە',
        caseIntakeTitle: 'وەرگرتنی کەیسی نوێ',
        caseIntakeHint:
          'وەستاندنی ناردنی کەیسی نوێ بە شێوەیەکی کاتی بێ ئەوەی کاربکاتە سەر کەیسە چالاکەکان یان پارەدانی پسوولەکان.',
        intakeOpenBadge: 'کەیسی نوێ وەردەگیرێت',
        intakePausedBadge: 'بە کاتی وەستێنراوە',
        pauseIntakeBtn: 'وەستاندنی کەیسی نوێ',
        resumeIntakeBtn: 'دەستپێکردنەوەی کەیسی نوێ',
        pauseMessageLabel: 'ئاگاداری وەستاندنی کاتی بۆ کڕیاران (دڵخوازانە)',
        pauseMessagePlaceholder:
          'نموونە: ناردنی کەیسی نوێ بە کاتی وەستێنراوە؛ کەیسە بەردەوامەکان وەک خۆیان دەڕۆن.',
        savePauseNoteBtn: 'پاشەکەوتکردنی ئاگاداری',
        savedMethodToast: (label, enabled) =>
          `${label} ${enabled ? 'چالاککرا و پیشان دەدرێت' : 'ناچالاککرا و شاردرایەوە'}.`,
        savedIntakeToast: (paused) =>
          paused
            ? 'ناردنی کەیسی نوێ بە کاتی وەستێنرا.'
            : 'ناردنی کەیسی نوێ دەستی پێکردەوە.',
        clientNoMethodsTitle: 'ڕێگاکانی پارەدان بە کاتی بەردەست نین',
        clientNoMethodsBody:
          'بەڕێوەبەر بە کاتی کەناڵەکانی پارەدانی وەستاندووە. تکایە پەیوەندی بە پاڵپشتییەوە بکە.',
        clientPausedTitle: 'ناردنی کەیسی نوێ بە کاتی وەستێنراوە',
        clientPausedDefaultBody:
          'وەرگرتنی کەیسی نوێ بە کاتی لەلایەن بەڕێوەبەرایەتی سەرەکییەوە وەستێنراوە. کەیسە چالاکەکان و پسوولەکان وەک خۆیان بەردەوامن.',
        clientPausedBadge: 'وەستێنراوە',
      },
    },
    workflowPipeline: {
      heading: 'ڕێڕەوی کارکردنی کەیس (٤ قۆناغ)',
      stages: {
        submitted: '١. ناردنی کەیس',
        payment: '٢. پارەدانی پسوڵە',
        processing: '٣. چارەسەری تیم',
        finished: '٤. تەواوکردنی پڕۆسە',
      },
      stageStates: {
        submittedDone: 'لەلایەن کڕیارەوە نێردرا',
        paymentPaid: 'پسوڵە دراوە',
        paymentDue: (amount) => `پارەدان ${amount}`,
        paymentPendingReview: 'چاوەڕوانی پەسەندکردنی پارەدانە',
        processingLocked: 'قفڵە تا پارە دەدرێت',
        processingReady: 'کرایەوە · ئامادەیە بۆ تیم',
        processingActive: 'لەلایەن تیمەوە کاری لەسەر دەکرێت',
        processingDone: 'تەواوبووە لەلایەن تیمەوە',
        processingRejected: 'داخراوە بەبێ پەسەندکردن',
        finishedDone: 'پڕۆسە تەواوبوو',
        finishedUpcoming: 'چاوەڕوانی تەواوبوونە',
        finishedRejected: 'داخراو',
      },
      packageFieldLabel: 'پاکێجی خزمەتگوزاری و بڕی پسوڵە',
      packageFieldHint: 'دوای ناردن پسوڵە بۆ ئەم خزمەتگوزارییە بە خۆکار دروست دەکرێت بۆ ئەوەی ڕاستەوخۆ بچیتە قۆناغی پارەدان.',
      submitNextStepNote: 'هەنگاوی داهاتوو دوای ناردن: پارەدانی پسوڵەکە بۆ کردنەوەی چارەسەری تیم.',
      createdPayRedirect: (caseNum, invNum, amount) =>
        `کەیسی ${caseNum} نێردرا. پسوڵەی ${invNum} (${amount}) ئامادەیە — تکایە لێرە پارە بدە بۆ دەستپێکردنی تیم.`,
      payInvoiceCta: (amount) => `پارەدانی پسوڵە (${amount})`,
      payStepBannerTitle: (caseNum, invNum) => `قۆناغی ٢ لە ٤ · پارەدانی ${invNum} بۆ ${caseNum}`,
      payStepBannerBody: 'پارەدان لێرە تەواوبکە بە کارت، Gammal Tech، یان ZainCash / QiCard / FIB بۆ دەستپێکردنی تیم.',
      staffPaymentCol: 'پارەدان',
      staffPaymentPaid: 'دراوە',
      staffPaymentDue: 'چاوەڕوانی پارەدانە',
      staffPaymentReview: 'لە پشکنیندایە',
      staffGateBlockedTitle: 'چاوەڕوانی قۆناغی ٢ (پارەدانی پسوڵەی کڕیار)',
      staffGateBlockedPending: 'کڕیار بەڵگەی پارەدانی ناردووە و چاوەڕوانی پەسەندکردنی بەڕێوەبەرایەتی ناوەندییە.',
      staffGateBlockedUnpaid: (invNum) =>
        `چارەسەری تیم قفڵ کراوە تا کڕیار پسوڵەی ${invNum} نەدات.`,
      finishProcessBtn: 'تەواوکردنی پڕۆسە',
      finishProcessHint: 'قۆناغی ٤ تەواو دەکات و کەیسەکە بە چارەسەرکراو دادەنێت.',
      adminStatusLockedNote: 'دۆخەکانی چارەسەرکردن قفڵن تا پسوڵەی کڕیار دەدرێت یان پەسەند دەکرێت.',
    },
    guidedFlow: {
      stageBadge: (step, total) => `قۆناغی 0${step} لە 0${total}`,
      timelineAriaLabel: 'ڕێڕەوی قۆناغەکانی کڕیار و چالاککردنی شوێنکار',
      steps: [
        { step: 1, id: 'portal', title: 'پۆرتاڵی کڕیار', desc: 'چوونەژوورەوەی پارێزراو' },
        { step: 2, id: 'new_request', title: 'داواکاری نوێ', desc: 'ناردنی زانیاری کەیس' },
        { step: 3, id: 'payment', title: 'پارەدان', desc: 'هەڵبژاردنی شێواز و بەڵگە' },
        { step: 4, id: 'approval', title: 'پەسەندکردنی پارەدان', desc: 'قفڵ تا پەسەندکردن' },
        { step: 5, id: 'workspace', title: 'شوێنکار و چاودێری', desc: 'بەدواداچوونی ڕاستەوخۆ' },
      ],
      stepStates: {
        done: 'تەواوبوو',
        active: 'قۆناغی ئێستا',
        pendingApproval: 'لە پشکنیندایە',
        locked: 'قفڵکراوە',
        upcoming: 'داهاتوو',
      },
      requestStage: {
        eyebrow: 'قۆناغی 02 · ناردنی داواکاری',
        title: 'داواکاری لابردنی نوێ بنێرە',
        subtitle: 'بەستەری ناوەڕۆکە نایاساییەکە و پاکێجی خزمەتگوزاری هەڵبژێرە. پاش ناردن ڕاستەوخۆ دەچیتە قۆناغی پارەدان.',
        isolatedNotice: 'ڕێڕەوی قۆناغەکان چالاکە: پێش کرانەوەی شوێنکار و چاودێری، داواکاری و پەسەندکردنی پارەدان تەواو بکە.',
        submitCta: 'ناردنی داواکاری و چوونە قۆناغی پارەدان',
        submittingCta: 'داواکاری دەنێردرێت...',
        proofUploadLabel: 'هاوپێچکردنی وێنە یان بەڵگەی سەرەتایی (ئارەزوومەندانە)',
        proofUploadHint: 'PNG، JPG، PDF یان MP4 تا ٢٥ مێگابایت — ڕاستەوخۆ بە پارێزراوی هەڵدەگیرێت.',
        proofAttachBtn: 'هاوپێچکردنی فایلی بەڵگە',
        proofPreviewBtn: 'پیشاندان',
        proofClearBtn: 'لابردن',
        proofErrorUnsupported: 'تکایە فایلی PNG، JPG، PDF، MP4، WebM، یان MOV هاوپێچ بکە.',
        proofErrorSize: 'قەبارەی فایلی بەڵگە لە سنووری ٢٥ مێگابایت زیاترە.',
        authTitle: 'ڕێگەپێدانی یاسایی و مۆڵەتی لابردن (Authority to Act)',
        authCheckboxLabel: 'دڵنیای دەدەم کە کەسی زیانلێکەوتووم یان نوێنەری ڕێگەپێدراوم، و ڕێگە بە Full Remove دەدەم ئاگاداری لابردن (DMCA / پاراستنی تایبەتمەندی) بەناوی من بنێرێت.',
        authSignerLabel: 'ناوی تەواوی یاسایی بۆ ڕێگەپێدان',
        authSignerPlaceholder: 'ناوی تەواوت بنووسە وەک واژۆی ڕێگەپێدان',
        authRequiredError: 'تکایە سەرەتا خانەی ڕەزامەندی مۆڵەتی لابردن پڕبکەرەوە.',
        authBadgeDone: 'مۆڵەتی لابردن واژۆ کرا',
      },
      paymentStage: {
        eyebrow: 'قۆناغی 03 · ناردنی پارەدان',
        title: 'پارەدانی پسوڵەکەت تەواو بکە',
        subtitle: 'پارەدانی تەواو یان پێشەکی/قیست هەڵبژێرە، شێوازەکە دیاری بکە و ژمارەی حەواڵە لەگەڵ وێنەی پسوڵە بنێرە.',
        invoiceSummaryLabel: 'پسوڵەی دەرچوو',
        caseRefLabel: 'ژمارەی کەیس',
        servicePlanLabel: 'پاکێجی خزمەتگوزاری',
        totalDueLabel: 'کۆی پسوڵە',
        payingNowLabel: 'ئێستا دەدرێت',
        remainingAfterLabel: 'ماوە بۆ دواتر',
        planTitle: '١. هەڵبژاردنی شێوازی بڕی پارەدان',
        planHint: 'دەتوانیت تەواوی پارە بدەیت یان بە پێشەکی و قیست کەیسەکەت چالاک بکەیت.',
        planFull: 'پارەدانی تەواو',
        planFullSub: '١٠٠٪ بە یەک جار',
        planDeposit50: 'پێشەکی ٥٠٪',
        planDeposit50Sub: 'چالاککردن و ماوەکە دواتر',
        planDeposit30: 'پێشەکی سەرەتایی ٣٠٪',
        planDeposit30Sub: 'کەمترین بڕ بۆ دەستپێکردن',
        planInstallment3: '٣ قیست',
        planInstallment3Sub: 'قیستی ١ لە ٣ بەش',
        planPayLinkLabel: 'بەستەری پارەدانی تیم',
        selectMethodTitle: '٢. شێوازی پارەدان هەڵبژێرە',
        selectMethodHint: 'کەناڵێک هەڵبژێرە بۆ بینینی زانیاری و ناردنی بەڵگەی پارەدان.',
        methods: {
          zaincash: { label: 'جزدانى ZainCash', sub: 'ناردنی حەواڵە و کۆد' },
          qicard: { label: 'QiCard', sub: 'گواستنەوەی کارت/جزدان' },
          fib: { label: 'بانکی FIB', sub: 'گواستنەوەی بانکی / QR' },
          bank_transfer: { label: 'حەواڵەی بانکی', sub: 'IBAN / گواستنەوەی بانکی' },
          card_transfer: { label: 'زانیاری کارت', sub: 'ناو و کۆدی پشتڕاستکردنەوە' },
          cash: { label: 'کاش لە نووسینگە', sub: 'ژمارەی پسوڵەی کاش' },
          gammal_tech: { label: 'Gammal Tech', sub: 'دەروازەی پارەدانی ئۆنلاین' },
        },
        walletDestinationLabel: 'هەژمار / ژمارەی فەرمی وەرگرتن',
        copyWalletBtn: 'کۆپیکردن',
        copiedWalletBtn: 'کۆپی کرا',
        txRefLabel: 'ژمارەی حەواڵە یان پسوڵە',
        txRefPlaceholder: 'ژمارەی حەواڵە، پسوڵە، یان کۆدی دڵنیاکردنەوە بنووسە',
        cardAuthPlaceholder: 'کۆدی پشتڕاستکردنەوەی کارت یان ٤ ژمارەی کۆتایی (نموونە: AUTH-4242)',
        payerNameLabel: 'ناوی نێرەر / خاوەنی هەژمار',
        payerNamePlaceholder: 'ئەو ناوەی لەسەر جزدان، حەواڵە یان کارتەکەیە',
        receiptUploadLabel: 'بارکردنی وێنەی پسوڵەی پارەدان یان PDF (پێشنیارکراوە)',
        receiptUploadHint: 'PNG، JPG، WebP، یان PDF تا ١٥ مێگابایت — بە پارێزراوی هەڵدەگیرێت بۆ پشکنینی خێرا.',
        receiptSelectBtn: 'هاوپێچکردنی وێنەی پسوڵە / PDF',
        receiptPreviewBtn: 'پیشاندانی پسوڵە',
        receiptClearBtn: 'لابردن',
        receiptErrorType: 'پسوڵە دەبێت PNG، JPG، WebP، یان PDF بێت.',
        receiptErrorSize: 'قەبارەی فایلی پسوڵە لە ١٥ مێگابایت زیاترە.',
        notesLabel: 'تێبینی زیاتر (ئارەزوومەندانە)',
        notesPlaceholder: 'کاتی ناردن یان هەر زانیارییەکی یارمەتیدەر...',
        submitProofBtn: 'ناردنی بەڵگەی پارەدان بۆ پەسەندکردن',
        submittingProofBtn: 'بەڵگە دەنێردرێت...',
        rejectedTitle: 'بەڵگەی پارەدانی پێشوو پشتڕاست نەکرایەوە',
        rejectedFallback: 'تکایە ژمارەی حەواڵەکەت بپشکنەوە و دووبارە بینێرەرەوە.',
        submittedSuccess: (ref) => `بەڵگەی پارەدان (${ref}) نێردرا. شوێنکار چاوەڕوانی پەسەندکردنی بەڕێوەبەرە.`,
        viewStatementBtn: 'بینین / چاپکردنی پسوڵە',
      },
      approvalStage: {
        eyebrow: 'قۆناغی 04 · قفڵی پەسەندکردنی پارەدان',
        lockTitle: 'شوێنکار قفڵکراوە تا پەسەندکردنی تەواوی پارەدان',
        lockSubtitle: 'زانیاری پارەدانەکەت وەرگیرا. بۆ دڵنیایی و پاراستن، شوێنکار و چاودێری کەیس بە قفڵکراوی دەمێنێتەوە تا بەڕێوەبەری سەرەکی پارەدانەکە بە تەواوی پەسەند دەکات.',
        statusLabel: 'دۆخی پشتڕاستکردنەوە',
        statusPending: 'چاوەڕوانی پەسەندکردنی بەڕێوەبەری سەرەکی',
        autoCheckingNote: 'دۆخەکە هەموو ٨ چرکەیەک بە خۆکار نوێدەکرێتەوە',
        checkNowBtn: 'پشکنینی دۆخی پەسەندکردن',
        checkingBtn: 'دەپشکنرێت...',
        receiptSummaryTitle: 'دۆسیەی پارەدانی نێردراو',
        invoiceCol: 'پسوڵە',
        caseCol: 'کەیس',
        methodCol: 'شێوازی پارەدان',
        refCol: 'ژمارەی بەڵگە',
        amountCol: 'بڕی پارە',
        submittedAtCol: 'کاتی ناردن',
        receiptFileCol: 'پسوڵەی هاوپێچ',
        previewReceiptBtn: 'بینینی پسوڵەی پارێزراو',
        lockedModulesTitle: 'چی دەکرێتەوە ڕاستەوخۆ دوای پەسەندکردن',
        lockedModulesDesc: 'چاودێری ڕاستەوخۆی کەیس، خەزێنەی بەڵگە پارێزراوەکان، نامەگۆڕینەوەی ڕاستەوخۆ لەگەڵ تیم و ڕاپۆرتی لابردن.',
        viewStatementBtn: 'بینین / چاپکردنی پسوڵە',
        contactSupportBtn: 'پەیوەندی بە بەشی پارەدان',
        stillPendingToast: 'پارەدان هێشتا لە چاوەڕوانی پەسەندکردنی بەڕێوەبەردایە. تکایە کەمێکی تر دووبارە تاقی بکەرەوە.',
      },
      unlockedStage: {
        bannerTitle: 'پارەدان پەسەندکرا · شوێنکار و چاودێری ڕاستەوخۆ کرایەوە',
        bannerSubtitle: (approvedCount) =>
          `${approvedCount} کەیس ئێستا چالاکە بۆ چارەسەری تیم و چاودێری بەردەوام تا تەواوبوون.`,
      },
    },
  },
};

export function translateStatus(status: string, lang: LangCode): string {
  const mapped = PORTAL_TRANSLATIONS[lang].statuses[status];
  if (mapped) return mapped;
  return status.replaceAll('_', ' ');
}

export function translateActionLabel(action: string, fallback: string, lang: LangCode): string {
  return PORTAL_TRANSLATIONS[lang].actions[action] || fallback;
}

export function translateRole(role: string, lang: LangCode): string {
  return PORTAL_TRANSLATIONS[lang].roles[role] || role.replaceAll('_', ' ');
}

export function translateSlaLabel(
  sla: { health: SlaHealth; label: string },
  lang: LangCode
): string {
  if (lang === 'en') {
    if (sla.label === 'With platform queue') return 'With platform';
    return PORTAL_TRANSLATIONS.en.sla[sla.health] || sla.label;
  }
  if (sla.label === 'With platform queue') {
    return PORTAL_TRANSLATIONS[lang].statuses.submitted_to_platform;
  }
  return PORTAL_TRANSLATIONS[lang].sla[sla.health] || sla.label;
}

export function translateTimelineLabel(
  category: string,
  fallbackLabel: string,
  lang: LangCode
): string {
  if (lang === 'en') {
    switch (category) {
      case 'submitted':
        return 'Case opened';
      case 'evidence':
        return 'Evidence uploaded';
      case 'submission':
        return 'Sent to platform';
      case 'platform_response':
        return 'Platform responded';
      case 'verification':
        return 'Result checked';
      case 'message':
        return 'Message';
      default:
        return PORTAL_TRANSLATIONS.en.statuses[category] || fallbackLabel;
    }
  }
  if (lang === 'ar') {
    switch (category) {
      case 'submitted':
        return 'تم فتح الحالة';
      case 'evidence':
        return 'تم رفع إثبات';
      case 'submission':
        return 'أُرسل للمنصة';
      case 'platform_response':
        return 'ردّت المنصة';
      case 'verification':
        return 'تم فحص النتيجة';
      case 'message':
        return 'رسالة';
      default:
        return PORTAL_TRANSLATIONS.ar.statuses[category] || fallbackLabel;
    }
  }
  switch (category) {
    case 'submitted':
      return 'کەیس کرایەوە';
    case 'evidence':
      return 'بەڵگە بارکرا';
    case 'submission':
      return 'نێردرا بۆ پلاتفۆرم';
    case 'platform_response':
      return 'پلاتفۆرم وەڵامی دایەوە';
    case 'verification':
      return 'ئەنجام پشکنرا';
    case 'message':
      return 'نامە';
    default:
      return PORTAL_TRANSLATIONS.ku.statuses[category] || fallbackLabel;
  }
}

export function translateActivitySummary(action: string, fallback: string, lang: LangCode): string {
  if (lang === 'en') return fallback;
  const mapAr: Record<string, string> = {
    case_created: 'تم إنشاء حالة جديدة',
    invoice_generated: 'تم إصدار فاتورة الحالة',
    payment_confirmed: 'تم تأكيد الدفع وتفعيل المعالجة',
    evidence_uploaded: 'تم رفع ملف إثبات',
    case_status_changed: 'تم تحديث وضع الحالة',
    case_assigned: 'تم تعيين مسؤول للحالة',
    case_reply: 'رد جديد على الحالة',
    case_internal_note: 'ملاحظة داخلية للفريق',
    case_submission_logged: 'تم تسجيل بلاغ منصة',
    case_verification_logged: 'تم تسجيل فحص النتيجة',
    live_url_checked: 'تم فحص الرابط مباشرة',
    payment_submitted: 'تم إرسال إثبات دفع',
    payment_approved: 'تم اعتماد الدفع',
    payment_rejected: 'تم رفض الدفع',
    instant_card_paid: 'تم الدفع الفوري بالبطاقة',
    gammal_checkout_initiated: 'بدء الدفع عبر Gammal Tech',
    payment_gammal_settled: 'تم تأكيد الدفع عبر Gammal Tech',
    payment_gammal_webhook_settled: 'تم تأكيد الدفع تلقائياً (Webhook Gammal)',
    broadcast_notice: 'تم إرسال تنبيه للعملاء',
    inquiry_submitted: 'رسالة جديدة من الموقع',
    inquiry_converted: 'تم تحويل رسالة إلى حالة',
    role_updated: 'تم تحديث صلاحية موظف',
    role_suspended: 'تم تعديل وصول موظف',
    support_ticket_created: 'تم فتح طلب دعم',
    support_reply: 'رد جديد على الدعم',
    data_request_created: 'تم إرسال طلب خصوصية',
    data_request_completed: 'تم تنفيذ طلب الخصوصية',
    customer_recheck_requested: 'طلب العميل إعادة فحص الحالة',
    watchlist_sweep_completed: 'تم فحص قائمة المراقبة الدورية',
  };
  const mapKu: Record<string, string> = {
    case_created: 'کەیسی نوێ دروستکرا',
    invoice_generated: 'پسوڵەی کەیس دروستکرا',
    payment_confirmed: 'پارەدان پشتڕاستکرایەوە و کەیس کرایەوە',
    evidence_uploaded: 'فایلی بەڵگە بارکرا',
    case_status_changed: 'دۆخی کەیس نوێکرایەوە',
    case_assigned: 'بەرپرس بۆ کەیس دیاریکرا',
    case_reply: 'وەڵامی نوێ لەسەر کەیس',
    case_internal_note: 'تێبینی ناوخۆیی تیم',
    case_submission_logged: 'سکاڵای پلاتفۆرم تۆمارکرا',
    case_verification_logged: 'ئەنجامی پشکنین تۆمارکرا',
    live_url_checked: 'لینک ڕاستەوخۆ پشکنرا',
    payment_submitted: 'بەڵگەی پارەدان نێردرا',
    payment_approved: 'پارەدان پەسەندکرا',
    payment_rejected: 'پارەدان ڕەتکرایەوە',
    instant_card_paid: 'پارەدانی خێرا بە کارت',
    gammal_checkout_initiated: 'پارەدانی Gammal Tech دەستیپێکرد',
    payment_gammal_settled: 'پارەدان بە Gammal Tech پشتڕاستکرایەوە',
    payment_gammal_webhook_settled: 'پارەدان بە خۆکار پشتڕاستکرایەوە (Webhook)',
    broadcast_notice: 'ئاگاداری بۆ بەکارهێنەران نێردرا',
    inquiry_submitted: 'نامەی نوێ لە ماڵپەڕەوە',
    inquiry_converted: 'نامە کرایە کەیسی چالاک',
    role_updated: 'ڕۆڵی تیم نوێکرایەوە',
    role_suspended: 'دەسەڵاتی ئەندام گۆڕدرا',
    support_ticket_created: 'داواکاری هاوکاری کرایەوە',
    support_reply: 'وەڵامی نوێ بۆ هاوکاری',
    data_request_created: 'داواکاری نهێنی نێردرا',
    data_request_completed: 'داواکاری نهێنی جێبەجێکرا',
    customer_recheck_requested: 'بەکارهێنەر داوای پشکنینی دووبارەی کرد',
    watchlist_sweep_completed: 'پشکنینی لیستی چاودێری تەواوبوو',
  };
  const table = lang === 'ar' ? mapAr : mapKu;
  return table[action] || fallback;
}
