import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  PauseCircle,
  PlayCircle,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch } from '../lib/authClient';
import {
  CORE_PAYMENT_METHOD_KEYS,
  SECONDARY_PAYMENT_METHOD_KEYS,
  normalizeSystemControls,
  type PaymentMethodControlKey,
  type SystemControlsConfig,
} from '../lib/paymentLinks';

interface SystemControlsCardProps {
  lang?: LangCode;
  controls: SystemControlsConfig;
  canManage: boolean;
  gammalConfigured?: boolean;
  mode?: 'full' | 'payments' | 'intake';
  onUpdated?: (next: SystemControlsConfig) => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

export function SystemControlsCard({
  lang = 'en',
  controls,
  canManage,
  gammalConfigured,
  mode = 'full',
  onUpdated,
  onNotify,
}: SystemControlsCardProps) {
  const t = PORTAL_TRANSLATIONS[lang];
  const copy = t.paymentsModule.systemControls;
  const methodLabels = t.paymentsModule.paymentHistory.methodLabels;
  const getMethodLabel = (key: PaymentMethodControlKey) => {
    if (methodLabels[key]) return methodLabels[key];
    if (key === 'gammal_tech') return methodLabels.gammal_pay || 'Gammal Tech';
    return key.replace(/_/g, ' ');
  };

  const [localControls, setLocalControls] = useState<SystemControlsConfig>(() =>
    normalizeSystemControls(controls)
  );
  const [pauseMsgDraft, setPauseMsgDraft] = useState(controls.case_pause_message || '');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    const normalized = normalizeSystemControls(controls);
    setLocalControls(normalized);
    setPauseMsgDraft(normalized.case_pause_message || '');
  }, [controls]);

  const methodIcon = (key: PaymentMethodControlKey) => {
    if (key === 'zaincash') return Smartphone;
    if (key === 'qicard') return Wallet;
    if (key === 'fib') return Building2;
    if (key === 'gammal_tech' || key === 'card_transfer') return CreditCard;
    return Building2;
  };

  const commitControls = async (
    patch: {
      payment_methods?: Partial<SystemControlsConfig['payment_methods']>;
      case_submissions_paused?: boolean;
      case_pause_message?: string;
    },
    pendingKey: string,
    toastText: string
  ) => {
    if (!canManage || busyKey) return;
    setBusyKey(pendingKey);
    try {
      const nextPayload = {
        action: 'system_controls_update',
        payment_methods: {
          ...localControls.payment_methods,
          ...(patch.payment_methods || {}),
        },
        case_submissions_paused:
          patch.case_submissions_paused !== undefined
            ? patch.case_submissions_paused
            : localControls.case_submissions_paused,
        case_pause_message:
          patch.case_pause_message !== undefined ? patch.case_pause_message : pauseMsgDraft.trim(),
      };
      const res = await authFetch('/api/platform/operations.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextPayload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.('error', String(json.error || t.admin.loadError));
        return;
      }
      const nextNormalized = normalizeSystemControls(json.system_controls || nextPayload);
      setLocalControls(nextNormalized);
      setPauseMsgDraft(nextNormalized.case_pause_message || '');
      onUpdated?.(nextNormalized);
      onNotify?.('success', toastText);
    } catch {
      onNotify?.('error', t.admin.loadError);
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleMethod = (key: PaymentMethodControlKey) => {
    const nextEnabled = !localControls.payment_methods[key];
    const label = getMethodLabel(key);
    void commitControls(
      { payment_methods: { [key]: nextEnabled } },
      `method:${key}`,
      copy.savedMethodToast(label, nextEnabled)
    );
  };

  const handleToggleCasePause = () => {
    const nextPaused = !localControls.case_submissions_paused;
    void commitControls(
      {
        case_submissions_paused: nextPaused,
        case_pause_message: pauseMsgDraft.trim(),
      },
      'intake:toggle',
      copy.savedIntakeToast(nextPaused)
    );
  };

  const handleSavePauseNote = () => {
    void commitControls(
      {
        case_submissions_paused: localControls.case_submissions_paused,
        case_pause_message: pauseMsgDraft.trim(),
      },
      'intake:note',
      copy.savedIntakeToast(localControls.case_submissions_paused)
    );
  };

  const showPayments = mode === 'full' || mode === 'payments';
  const showIntake = mode === 'full' || mode === 'intake';

  return (
    <section
      data-testid="system-controls-card"
      className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#0B4EA2]" />
            <h2 className="font-display text-sm font-bold text-[#081121]">{copy.heading}</h2>
          </div>
          <p className="text-xs text-slate-600">{copy.subtitle}</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          {canManage ? (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.paymentsModule.walletSettings.roleBadgeAdmin}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-800">
              <Lock className="h-3.5 w-3.5" />
              <span>{t.paymentsModule.walletSettings.roleBadgeLocked}</span>
            </span>
          )}
        </div>
      </div>

      {!canManage && (
        <div
          data-testid="system-controls-locked-notice"
          className="border-b border-amber-200/80 bg-amber-50/75 px-5 py-2.5 text-xs text-amber-900 sm:px-6"
        >
          {copy.roleLockedNotice}
        </div>
      )}

      {showPayments && (
        <div className="border-b border-slate-200/80 p-5 sm:px-6 space-y-4">
          <div>
            <h3 className="text-xs font-bold text-[#081121]">{copy.paymentMethodsTitle}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">{copy.paymentMethodsHint}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PAYMENT_METHOD_KEYS.map((key) => {
              const enabled = Boolean(localControls.payment_methods[key]);
              const Icon = methodIcon(key);
              const label = getMethodLabel(key);
              const isBusy = busyKey === `method:${key}`;
              return (
                <div
                  key={key}
                  data-testid={`control-card-method-${key}`}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                    enabled
                      ? 'border-emerald-200/90 bg-[#F7F9FC]'
                      : 'border-slate-200/90 bg-slate-50/80 opacity-85'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            enabled
                              ? 'border-emerald-200 bg-white text-[#0B4EA2]'
                              : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-bold text-[#081121] truncate">{label}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span
                        data-testid={`method-status-${key}`}
                        className={`inline-flex items-center gap-1 ${
                          enabled ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            enabled ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        <span>{enabled ? copy.methodActiveBadge : copy.methodPausedBadge}</span>
                      </span>

                      {key === 'gammal_tech' && typeof gammalConfigured === 'boolean' && (
                        <span
                          className={`text-[10px] font-medium ${
                            gammalConfigured ? 'text-slate-500' : 'text-amber-800'
                          }`}
                        >
                          · {gammalConfigured ? copy.gammalReadyBadge : copy.gammalNeedsConfigBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`toggle-method-${key}`}
                    aria-pressed={enabled}
                    disabled={!canManage || Boolean(busyKey)}
                    onClick={() => handleToggleMethod(key)}
                    className={`w-full rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      enabled
                        ? 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                        : 'border-[#081121] bg-[#081121] text-white hover:bg-[#0B4EA2]'
                    }`}
                  >
                    {isBusy
                      ? t.common.loading
                      : enabled
                        ? copy.deactivateBtn
                        : copy.activateBtn}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#F7F9FC] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-semibold text-slate-600">{copy.otherMethodsTitle}</span>
            <div className="flex flex-wrap items-center gap-2">
              {SECONDARY_PAYMENT_METHOD_KEYS.map((key) => {
                const enabled = Boolean(localControls.payment_methods[key]);
                const label = getMethodLabel(key);
                const isBusy = busyKey === `method:${key}`;
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`toggle-method-${key}`}
                    aria-pressed={enabled}
                    disabled={!canManage || Boolean(busyKey)}
                    onClick={() => handleToggleMethod(key)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      enabled
                        ? 'border-emerald-200 bg-white text-[#081121] hover:border-rose-200'
                        : 'border-slate-200 bg-slate-100 text-slate-500 hover:border-[#081121] hover:text-[#081121]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        enabled ? 'bg-emerald-600' : 'bg-rose-500'
                      }`}
                    />
                    <span>{label}</span>
                    <span className="text-[10px] opacity-75">
                      ({isBusy ? '…' : enabled ? copy.methodActiveBadge : copy.methodPausedBadge})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showIntake && (
        <div className="p-5 sm:px-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-xs font-bold text-[#081121]">{copy.caseIntakeTitle}</h3>
                <span
                  data-testid="case-intake-status-badge"
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    localControls.case_submissions_paused ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {localControls.case_submissions_paused ? (
                    <PauseCircle className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {localControls.case_submissions_paused
                      ? copy.intakePausedBadge
                      : copy.intakeOpenBadge}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-600 max-w-2xl">{copy.caseIntakeHint}</p>
            </div>

            <button
              type="button"
              data-testid="toggle-case-pause-btn"
              aria-pressed={localControls.case_submissions_paused}
              disabled={!canManage || Boolean(busyKey)}
              onClick={handleToggleCasePause}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                localControls.case_submissions_paused
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              {localControls.case_submissions_paused ? (
                <PlayCircle className="h-3.5 w-3.5" />
              ) : (
                <PauseCircle className="h-3.5 w-3.5" />
              )}
              <span>
                {busyKey === 'intake:toggle'
                  ? t.common.loading
                  : localControls.case_submissions_paused
                    ? copy.resumeIntakeBtn
                    : copy.pauseIntakeBtn}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1 min-w-0">
              <label
                htmlFor={`case-pause-msg-${mode}`}
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                {copy.pauseMessageLabel}
              </label>
              <input
                id={`case-pause-msg-${mode}`}
                data-testid="case-pause-message-input"
                type="text"
                maxLength={400}
                disabled={!canManage || Boolean(busyKey)}
                value={pauseMsgDraft}
                onChange={(e) => setPauseMsgDraft(e.target.value)}
                placeholder={copy.pauseMessagePlaceholder}
                className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white disabled:opacity-60 transition"
              />
            </div>
            {canManage && (
              <button
                type="button"
                data-testid="save-case-pause-note-btn"
                disabled={Boolean(busyKey)}
                onClick={handleSavePauseNote}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2 text-xs font-semibold text-[#081121] hover:border-[#081121] hover:bg-white disabled:opacity-50 transition cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{busyKey === 'intake:note' ? t.common.loading : copy.savePauseNoteBtn}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
