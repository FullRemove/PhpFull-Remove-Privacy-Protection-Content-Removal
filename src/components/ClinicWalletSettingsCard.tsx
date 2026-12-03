import { useEffect, useState, type FormEvent } from 'react';
import { Lock, Save, ShieldCheck, Wallet } from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch } from '../lib/authClient';
import type { ClinicWalletConfig } from '../lib/paymentLinks';

interface ClinicWalletSettingsCardProps {
  lang?: LangCode;
  initialWallets?: ClinicWalletConfig | null;
  canManage: boolean;
  onUpdated?: (wallets: ClinicWalletConfig) => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

export function ClinicWalletSettingsCard({
  lang = 'en',
  initialWallets,
  canManage,
  onUpdated,
  onNotify,
}: ClinicWalletSettingsCardProps) {
  const t = PORTAL_TRANSLATIONS[lang];
  const copy = t.paymentsModule.walletSettings;

  const [zainWallet, setZainWallet] = useState(initialWallets?.zaincash_wallet || '');
  const [zainLabel, setZainLabel] = useState(initialWallets?.zaincash_label || '');
  const [qiWallet, setQiWallet] = useState(initialWallets?.qicard_wallet || '');
  const [qiLabel, setQiLabel] = useState(initialWallets?.qicard_label || '');
  const [fibWallet, setFibWallet] = useState(initialWallets?.fib_wallet || '');
  const [fibLabel, setFibLabel] = useState(initialWallets?.fib_label || '');
  const [currency, setCurrency] = useState(initialWallets?.default_currency || 'USD');
  const [instructions, setInstructions] = useState(initialWallets?.instructions || '');
  const [updatedBy, setUpdatedBy] = useState(initialWallets?.updated_by || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialWallets) {
      setZainWallet(initialWallets.zaincash_wallet || '');
      setZainLabel(initialWallets.zaincash_label || '');
      setQiWallet(initialWallets.qicard_wallet || '');
      setQiLabel(initialWallets.qicard_label || '');
      setFibWallet(initialWallets.fib_wallet || '');
      setFibLabel(initialWallets.fib_label || '');
      setCurrency(initialWallets.default_currency || 'USD');
      setInstructions(initialWallets.instructions || '');
      setUpdatedBy(initialWallets.updated_by || '');
      return;
    }
    let active = true;
    authFetch('/api/billing-wallets.php')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.wallets) return;
        setZainWallet(json.wallets.zaincash_wallet || '');
        setZainLabel(json.wallets.zaincash_label || '');
        setQiWallet(json.wallets.qicard_wallet || '');
        setQiLabel(json.wallets.qicard_label || '');
        setFibWallet(json.wallets.fib_wallet || '');
        setFibLabel(json.wallets.fib_label || '');
        setCurrency(json.wallets.default_currency || 'USD');
        setInstructions(json.wallets.instructions || '');
        setUpdatedBy(json.wallets.updated_by || '');
      })
      .catch(() => {
        // ignore transient error
      });
    return () => {
      active = false;
    };
  }, [initialWallets]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const res = await authFetch('/api/billing-wallets.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zaincash_wallet: zainWallet,
          zaincash_label: zainLabel,
          qicard_wallet: qiWallet,
          qicard_label: qiLabel,
          fib_wallet: fibWallet,
          fib_label: fibLabel,
          default_currency: currency,
          instructions,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify?.('error', json.error || t.common.noResults);
        return;
      }
      if (json.wallets) {
        setUpdatedBy(json.wallets.updated_by || '');
        onUpdated?.(json.wallets);
      }
      onNotify?.('success', copy.savedSuccess);
    } catch {
      onNotify?.('error', t.common.noResults);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      data-testid="clinic-wallet-settings-card"
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#0E7490]" />
            <h2 className="font-display text-sm font-bold text-[#081121]">{copy.title}</h2>
          </div>
          <p className="text-xs text-slate-600">{copy.subtitle}</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          {canManage ? (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{copy.roleBadgeAdmin}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-800">
              <Lock className="h-3.5 w-3.5" />
              <span>{copy.roleBadgeLocked}</span>
            </span>
          )}
        </div>
      </div>

      {!canManage && (
        <div
          data-testid="clinic-wallet-locked-notice"
          className="border-b border-amber-200/80 bg-amber-50/70 px-5 py-2.5 text-xs text-amber-900 sm:px-6"
        >
          {copy.lockedNotice}
        </div>
      )}

      {/* Hairline-divided 3-network wallet directory */}
      <div className="grid gap-px border-b border-slate-200/80 bg-slate-200/80 md:grid-cols-3">
        {/* ZainCash */}
        <div className="bg-[#F7F9FC] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700">
              ZainCash
            </span>
            <span className="font-mono text-[11px] text-slate-400">01</span>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.zaincashWalletLabel}
            </label>
            <input
              type="text"
              dir="ltr"
              data-testid="wallet-input-zaincash"
              disabled={!canManage}
              value={zainWallet}
              onChange={(e) => setZainWallet(e.target.value)}
              placeholder={copy.zaincashWalletPlaceholder}
              className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] disabled:bg-slate-100 disabled:text-slate-500 text-start"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.zaincashTitleLabel}
            </label>
            <input
              type="text"
              data-testid="wallet-label-zaincash"
              disabled={!canManage}
              value={zainLabel}
              onChange={(e) => setZainLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>
        </div>

        {/* QiCard */}
        <div className="bg-[#F7F9FC] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0B4EA2]">
              QiCard
            </span>
            <span className="font-mono text-[11px] text-slate-400">02</span>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.qicardWalletLabel}
            </label>
            <input
              type="text"
              dir="ltr"
              data-testid="wallet-input-qicard"
              disabled={!canManage}
              value={qiWallet}
              onChange={(e) => setQiWallet(e.target.value)}
              placeholder={copy.qicardWalletPlaceholder}
              className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] disabled:bg-slate-100 disabled:text-slate-500 text-start"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.qicardTitleLabel}
            </label>
            <input
              type="text"
              data-testid="wallet-label-qicard"
              disabled={!canManage}
              value={qiLabel}
              onChange={(e) => setQiLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>
        </div>

        {/* FIB */}
        <div className="bg-[#F7F9FC] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0E7490]">
              FIB
            </span>
            <span className="font-mono text-[11px] text-slate-400">03</span>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.fibWalletLabel}
            </label>
            <input
              type="text"
              dir="ltr"
              data-testid="wallet-input-fib"
              disabled={!canManage}
              value={fibWallet}
              onChange={(e) => setFibWallet(e.target.value)}
              placeholder={copy.fibWalletPlaceholder}
              className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] disabled:bg-slate-100 disabled:text-slate-500 text-start"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.fibTitleLabel}
            </label>
            <input
              type="text"
              data-testid="wallet-label-fib"
              disabled={!canManage}
              value={fibLabel}
              onChange={(e) => setFibLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>
        </div>
      </div>

      <div className="p-5 sm:px-6 space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.currencyLabel}
            </label>
            <select
              disabled={!canManage}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white disabled:opacity-60"
            >
              <option value="USD">USD</option>
              <option value="IQD">IQD</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {copy.instructionsLabel}
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={copy.instructionsPlaceholder}
              className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white disabled:opacity-60"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-slate-500" dir="auto">
            {updatedBy ? copy.lastUpdatedLabel(updatedBy) : ''}
          </span>
          {canManage && (
            <button
              type="submit"
              disabled={saving}
              data-testid="save-clinic-wallets-btn"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#081121] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? copy.savingBtn : copy.saveBtn}</span>
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
