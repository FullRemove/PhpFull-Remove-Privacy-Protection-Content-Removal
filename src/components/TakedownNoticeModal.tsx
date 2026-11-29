import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileText, Globe, Loader2, RefreshCw, Send, ShieldAlert, X } from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch } from '../lib/authClient';
import {
  extractLookupHostname,
  generateTakedownNoticePacket,
  type DomainIntelLookupResult,
  type ProtectionCase,
} from '../lib/caseLogic';

interface TakedownNoticeModalProps {
  caseItem: ProtectionCase;
  organizationName?: string;
  onClose: () => void;
  onRecordSubmission?: (payload: {
    platform: string;
    submission_channel: 'platform_portal' | 'web_form' | 'email';
    external_reference: string;
    response_summary: string;
  }) => Promise<void>;
  lang?: LangCode;
}

type TargetChannel = 'platform_rights' | 'registrar_whois' | 'search_deindex' | 'publisher_legal';

export function TakedownNoticeModal({
  caseItem,
  organizationName,
  onClose,
  onRecordSubmission,
  lang = 'en',
}: TakedownNoticeModalProps) {
  const isDomainCase =
    caseItem.service_code === 'fake_website' ||
    caseItem.platform.toLowerCase().includes('website') ||
    caseItem.platform.toLowerCase().includes('domain');

  const [channel, setChannel] = useState<TargetChannel>(
    isDomainCase ? 'registrar_whois' : 'platform_rights'
  );
  const [copied, setCopied] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [externalRef, setExternalRef] = useState(`LEGAL-${caseItem.case_number.replace('FR-', '')}`);

  const initialParsed = useMemo(() => extractLookupHostname(caseItem.source_url), [caseItem.source_url]);
  const [lookupInput, setLookupInput] = useState(
    initialParsed.ok && initialParsed.hostname ? initialParsed.hostname : caseItem.source_url
  );
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelError, setIntelError] = useState<string | null>(null);
  const [domainIntel, setDomainIntel] = useState<DomainIntelLookupResult | null>(null);
  const [hasManualEdit, setHasManualEdit] = useState(false);
  const activeRequestId = useRef(0);

  const t = PORTAL_TRANSLATIONS[lang];
  const intelLabels = t.staff.noticeModal.domainIntel;

  const runDomainLookup = useCallback(
    async (targetValue: string) => {
      const clean = targetValue.trim();
      if (!clean) return;

      const reqId = ++activeRequestId.current;
      setIntelLoading(true);
      setIntelError(null);
      try {
        const res = await authFetch('/api/staff/domain-intel.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: clean, case_id: caseItem.id }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          intel?: DomainIntelLookupResult;
          error?: string;
        };
        if (reqId !== activeRequestId.current) return;
        if (!res.ok || !data.ok || !data.intel) {
          setIntelError(data.error || 'Could not query RDAP / DNS records.');
          return;
        }
        setDomainIntel(data.intel);
      } catch {
        if (reqId !== activeRequestId.current) return;
        setIntelError('Network error querying RDAP / DNS intelligence endpoint.');
      } finally {
        if (reqId === activeRequestId.current) {
          setIntelLoading(false);
        }
      }
    },
    [caseItem.id]
  );

  useEffect(() => {
    const parsed = extractLookupHostname(caseItem.source_url);
    if (
      parsed.ok &&
      parsed.hostname &&
      !caseItem.source_url.includes('intake-pending-url')
    ) {
      void runDomainLookup(parsed.hostname);
    }
  }, [caseItem.source_url, runDomainLookup]);

  const packet = useMemo(
    () =>
      generateTakedownNoticePacket({
        caseItem,
        customerName: caseItem.customer_name,
        customerEmail: caseItem.customer_email,
        organizationName: organizationName || caseItem.customer_name,
        targetChannel: channel,
        domainIntel,
      }),
    [caseItem, organizationName, channel, domainIntel]
  );

  const [draftBody, setDraftBody] = useState(packet.body);

  useEffect(() => {
    if (!hasManualEdit) {
      setDraftBody(packet.body);
    }
  }, [packet.body, hasManualEdit]);

  const handleChannelChange = (nextChannel: TargetChannel) => {
    setChannel(nextChannel);
    setHasManualEdit(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${packet.subject}\n\n${draftBody}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleCopySingleEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      setTimeout(() => setCopiedEmail(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownloadTxt = () => {
    const content = `SUBJECT: ${packet.subject}\nCHANNEL: ${packet.channelHint}\n\n${draftBody}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${caseItem.case_number}-takedown-notice.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRecordSubmission = async () => {
    if (!onRecordSubmission) return;
    setRecording(true);
    try {
      const submissionChannel =
        channel === 'registrar_whois' || channel === 'publisher_legal' ? 'email' : 'platform_portal';
      await onRecordSubmission({
        platform: caseItem.platform,
        submission_channel: submissionChannel,
        external_reference: externalRef.trim() || `LEGAL-${caseItem.case_number}`,
        response_summary: `Prepared and dispatched formal notice (${packet.channelHint}).`,
      });
      onClose();
    } finally {
      setRecording(false);
    }
  };

  const channelTabs: { id: TargetChannel; label: string }[] = [
    { id: 'platform_rights', label: t.staff.noticeModal.channels.platform_rights },
    { id: 'registrar_whois', label: t.staff.noticeModal.channels.registrar_whois },
    { id: 'search_deindex', label: t.staff.noticeModal.channels.search_deindex },
    { id: 'publisher_legal', label: t.staff.noticeModal.channels.publisher_legal },
  ];

  const hasAnyNetworkRecords = Boolean(
    domainIntel &&
      domainIntel.ok &&
      (domainIntel.registrarName ||
        domainIntel.registrarAbuseEmail ||
        domainIntel.ipOrg ||
        domainIntel.hostingAbuseEmail ||
        domainIntel.resolvedIps.length > 0 ||
        domainIntel.nameservers.length > 0)
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#07142B]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.staff.noticeModal.eyebrow}
    >
      <div className="max-h-[92vh] w-full max-w-[820px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-[#07142B]/20 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/90 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B7285]">
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span>{t.staff.noticeModal.eyebrow}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-[#0B4EA2]" dir="ltr">
                {caseItem.case_number}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-[#07142B]" dir="ltr">
              {packet.subject}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {t.staff.noticeModal.recipientDesk}{' '}
              <span className="font-medium text-[#07142B]" dir="ltr">
                {packet.channelHint}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="rounded-lg border border-slate-200/90 p-1.5 text-slate-500 hover:bg-[#F1F5F9] hover:text-[#07142B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {channelTabs.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleChannelChange(ch.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                channel === ch.id
                  ? 'border-[#07142B] bg-[#07142B] text-white'
                  : 'border-slate-200/90 bg-[#F8FAFC] text-slate-600 hover:border-slate-300 hover:text-[#07142B]'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>

        {/* RDAP / DNS & Hosting Abuse Contact Lookup Panel */}
        <section
          aria-label={intelLabels.heading}
          className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#07142B]">
              <Globe className="h-4 w-4 text-[#0B7285]" />
              <span>{intelLabels.heading}</span>
            </div>
            {hasManualEdit && domainIntel?.ok && (
              <button
                type="button"
                onClick={() => {
                  setDraftBody(packet.body);
                  setHasManualEdit(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0B4EA2]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:bg-[#EFF6FF] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{intelLabels.applyToNotice}</span>
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runDomainLookup(lookupInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              dir="ltr"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              aria-label={intelLabels.lookupPlaceholder}
              placeholder={intelLabels.lookupPlaceholder}
              className="min-w-[220px] flex-1 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 font-mono text-xs text-[#07142B] outline-none focus:border-[#0B4EA2]"
            />
            <button
              type="submit"
              disabled={intelLoading || !lookupInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B7285] hover:bg-[#F1F5F9] disabled:opacity-60 cursor-pointer"
            >
              {intelLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{intelLoading ? intelLabels.lookingUpBtn : intelLabels.lookupBtn}</span>
            </button>
          </form>

          {intelError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{intelError}</span>
            </div>
          )}

          {!intelLoading && !intelError && domainIntel && !hasAnyNetworkRecords && (
            <p className="rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-slate-600">
              {intelLabels.emptyNotice}
            </p>
          )}

          {domainIntel && hasAnyNetworkRecords && (
            <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
              <div className="grid grid-cols-1 gap-px bg-slate-200/75 sm:grid-cols-2">
                <div className="bg-white px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    {intelLabels.registrarLabel}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#07142B]" dir="ltr">
                    {domainIntel.registrarName || intelLabels.unavailable}
                    {domainIntel.registrarIanaId ? (
                      <span className="ml-1.5 font-mono font-normal text-slate-500">
                        (IANA #{domainIntel.registrarIanaId})
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="bg-white px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    {intelLabels.registrarAbuseLabel}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-semibold text-[#0B4EA2]" dir="ltr">
                      {domainIntel.registrarAbuseEmail || intelLabels.unavailable}
                    </span>
                    {domainIntel.registrarAbuseEmail && (
                      <button
                        type="button"
                        onClick={() => void handleCopySingleEmail(domainIntel.registrarAbuseEmail!)}
                        aria-label={`${intelLabels.copyEmail}: ${domainIntel.registrarAbuseEmail}`}
                        className="shrink-0 rounded border border-slate-200/90 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        {copiedEmail === domainIntel.registrarAbuseEmail ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-white px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    {intelLabels.hostingLabel}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#07142B]" dir="ltr">
                    {[domainIntel.ipOrg, domainIntel.ipAsn, domainIntel.ipCountry]
                      .filter(Boolean)
                      .join(' · ') || intelLabels.unavailable}
                  </p>
                  {domainIntel.resolvedIps.length > 0 && (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500" dir="ltr">
                      {intelLabels.ipsLabel}: {domainIntel.resolvedIps.slice(0, 3).join(', ')}
                    </p>
                  )}
                </div>

                <div className="bg-white px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    {intelLabels.hostingAbuseLabel}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-semibold text-[#0B4EA2]" dir="ltr">
                      {domainIntel.hostingAbuseEmail || intelLabels.unavailable}
                    </span>
                    {domainIntel.hostingAbuseEmail && (
                      <button
                        type="button"
                        onClick={() => void handleCopySingleEmail(domainIntel.hostingAbuseEmail!)}
                        aria-label={`${intelLabels.copyEmail}: ${domainIntel.hostingAbuseEmail}`}
                        className="shrink-0 rounded border border-slate-200/90 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        {copiedEmail === domainIntel.hostingAbuseEmail ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {domainIntel.nameservers.length > 0 && (
                <div className="border-t border-slate-200/80 bg-white px-3.5 py-2 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-700">{intelLabels.nameserversLabel}: </span>
                  <span className="font-mono text-[#07142B]" dir="ltr">
                    {domainIntel.nameservers.join(', ')}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        <div>
          <label
            htmlFor="takedown-notice-body"
            className="block text-xs font-semibold text-slate-700"
          >
            {t.staff.noticeModal.packetLabel}
          </label>
          <textarea
            id="takedown-notice-body"
            rows={13}
            dir="ltr"
            value={draftBody}
            onChange={(e) => {
              setDraftBody(e.target.value);
              setHasManualEdit(true);
            }}
            className="mt-2 w-full rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3.5 font-mono text-xs leading-relaxed text-[#07142B] outline-none focus:border-[#0B4EA2] focus:bg-white text-start"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/90 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#07142B] hover:bg-[#F1F5F9] cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copied ? t.staff.noticeModal.copiedBtn : t.staff.noticeModal.copyBtn}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#07142B] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.staff.noticeModal.downloadTxt}</span>
            </button>
          </div>

          {onRecordSubmission && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                dir="ltr"
                value={externalRef}
                onChange={(e) => setExternalRef(e.target.value)}
                aria-label={t.staff.noticeModal.refPlaceholder}
                placeholder={t.staff.noticeModal.refPlaceholder}
                className="w-40 rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#07142B] outline-none focus:border-[#0B4EA2] focus:bg-white"
              />
              <button
                type="button"
                disabled={recording}
                onClick={handleRecordSubmission}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {recording
                    ? t.staff.noticeModal.recordingBtn
                    : t.staff.noticeModal.recordBtn}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
