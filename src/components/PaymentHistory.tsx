import { useCallback, useEffect, useMemo, useState } from 'react';
import { Printer, ReceiptText, RefreshCw, Search } from 'lucide-react';
import { PORTAL_TRANSLATIONS, translateStatus } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch } from '../lib/authClient';
import { formatCurrencyUsd, type InvoiceRecord, type PaymentSubmission } from '../lib/caseLogic';
import { filterAndSortPaymentHistory } from '../lib/paymentLinks';

interface PaymentHistoryProps {
  lang?: LangCode;
  refreshSignal?: number;
  invoices?: InvoiceRecord[];
  onViewInvoice?: (invoice: InvoiceRecord) => void;
  onError?: (message: string) => void;
}

function paymentStatusTone(status: string): string {
  if (status === 'approved') return 'text-emerald-700';
  if (status === 'rejected') return 'text-rose-700';
  return 'text-amber-700';
}

export function PaymentHistory({
  lang = 'en',
  refreshSignal = 0,
  invoices = [],
  onViewInvoice,
  onError,
}: PaymentHistoryProps) {
  const t = PORTAL_TRANSLATIONS[lang];
  const copy = t.paymentsModule.paymentHistory;

  const [payments, setPayments] = useState<PaymentSubmission[]>([]);
  const [apiInvoices, setApiInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/billing-payments.php');
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error || copy.loadingError;
        setError(msg);
        onError?.(msg);
        return;
      }
      setPayments(Array.isArray(json.payments) ? json.payments : []);
      if (Array.isArray(json.invoices)) {
        setApiInvoices(json.invoices);
      }
    } catch {
      setError(copy.loadingError);
      onError?.(copy.loadingError);
    } finally {
      setLoading(false);
    }
  }, [copy.loadingError, onError]);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments, refreshSignal]);

  const filtered = useMemo(
    () =>
      filterAndSortPaymentHistory(payments, {
        query,
        method: methodFilter,
        status: statusFilter,
      }),
    [payments, query, methodFilter, statusFilter]
  );

  const invoicePool = apiInvoices.length > 0 ? apiInvoices : invoices;

  return (
    <section
      data-testid="payment-history-section"
      className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 p-5 sm:p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-[#0B4EA2]" />
            <h2 className="font-display text-base font-bold text-[#081121]">{copy.title}</h2>
          </div>
          <p className="text-xs text-slate-600">{copy.subtitle}</p>
        </div>
        <button
          type="button"
          data-testid="payment-history-refresh-btn"
          onClick={() => void fetchPayments()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white hover:text-[#081121] disabled:opacity-50 transition cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{copy.refreshBtn}</span>
        </button>
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-px border-b border-slate-200/80 bg-slate-200/80">
        <div className="bg-[#F7F9FC] px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {copy.totalApproved}
          </div>
          <div
            data-testid="payment-history-approved-total"
            dir="ltr"
            className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700"
          >
            {formatCurrencyUsd(filtered.summary.totalApprovedUsd)}
          </div>
        </div>
        <div className="bg-[#F7F9FC] px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {copy.totalPending}
          </div>
          <div
            data-testid="payment-history-pending-total"
            dir="ltr"
            className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-700"
          >
            {formatCurrencyUsd(filtered.summary.totalPendingUsd)}
          </div>
        </div>
        <div className="bg-[#F7F9FC] px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {copy.countLabel}
          </div>
          <div
            data-testid="payment-history-count"
            dir="ltr"
            className="mt-1 font-mono text-lg font-bold tabular-nums text-[#081121]"
          >
            {filtered.summary.totalCount}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-3.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            data-testid="payment-history-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] ps-8.5 pe-3 py-2 text-xs text-[#081121] placeholder:text-slate-400 outline-none focus:border-[#0B4EA2] focus:bg-white transition"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            data-testid="payment-history-method-filter"
            aria-label={copy.cols.method}
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4EA2] focus:bg-white"
          >
            <option value="all">{copy.allMethods}</option>
            {Object.entries(copy.methodLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select
            data-testid="payment-history-status-filter"
            aria-label={copy.cols.status}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4EA2] focus:bg-white"
          >
            <option value="all">{copy.allStatuses}</option>
            <option value="approved">{translateStatus('approved', lang)}</option>
            <option value="pending_review">{translateStatus('pending_review', lang)}</option>
            <option value="rejected">{translateStatus('rejected', lang)}</option>
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="mx-5 my-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {loading && payments.length === 0 ? (
        <div className="p-6 text-xs text-slate-500">{t.common.loading}</div>
      ) : filtered.items.length === 0 ? (
        <div className="p-8 text-center space-y-1.5">
          <div className="text-sm font-semibold text-[#081121]">{copy.emptyTitle}</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">{copy.emptySubtitle}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                <th className="px-5 py-3 text-start">{copy.cols.date}</th>
                <th className="px-5 py-3 text-start">{copy.cols.invoice}</th>
                <th className="px-5 py-3 text-start">{copy.cols.method}</th>
                <th className="px-5 py-3 text-start">{copy.cols.type}</th>
                <th className="px-5 py-3 text-start">{copy.cols.reference}</th>
                <th className="px-5 py-3 text-end">{copy.cols.amount}</th>
                <th className="px-5 py-3 text-start">{copy.cols.status}</th>
                {onViewInvoice && <th className="px-5 py-3 text-end">{copy.viewReceiptBtn}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.items.map((p) => {
                const matchedInv = invoicePool.find((inv) => inv.id === p.invoice_id);
                const methodLabel = copy.methodLabels[p.method] || p.method;
                const typeLabel = copy.typeLabels[p.payment_type || 'full'] || copy.typeLabels.full;
                return (
                  <tr key={p.id} data-testid={`payment-history-row-${p.id}`} className="hover:bg-[#F7F9FC]">
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap" dir="ltr">
                      {p.submitted_at.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-[#081121] whitespace-nowrap" dir="ltr">
                      {p.invoice_number}
                    </td>
                    <td className="px-5 py-3 font-medium text-[#0B4EA2] whitespace-nowrap">
                      {methodLabel}
                    </td>
                    <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{typeLabel}</td>
                    <td className="px-5 py-3 font-mono text-slate-700" dir="ltr">
                      <div>{p.reference}</div>
                      {p.admin_note && (
                        <div className="font-sans text-[11px] text-slate-500 mt-0.5 max-w-xs truncate">
                          {p.admin_note}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-end font-mono font-bold tabular-nums text-[#081121] whitespace-nowrap" dir="ltr">
                      {formatCurrencyUsd(p.amount_usd)}
                    </td>
                    <td className={`px-5 py-3 font-semibold whitespace-nowrap ${paymentStatusTone(p.status)}`}>
                      {translateStatus(p.status, lang)}
                    </td>
                    {onViewInvoice && (
                      <td className="px-5 py-3 text-end whitespace-nowrap">
                        {matchedInv && (
                          <button
                            type="button"
                            onClick={() => onViewInvoice(matchedInv)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4EA2] hover:text-[#081121] hover:underline cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>{copy.viewReceiptBtn}</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
