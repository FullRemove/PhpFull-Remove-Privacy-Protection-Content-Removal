import { useState } from 'react';
import { Mail, MessageSquare, PhoneCall, Send, X } from 'lucide-react';
import { SITE_TRANSLATIONS, type LangCode } from '../data/translations';

interface ContactWidgetProps {
  lang: LangCode;
  onJumpToInquiry: () => void;
}

export function ContactWidget({ lang, onJumpToInquiry }: ContactWidgetProps) {
  const [open, setOpen] = useState(false);
  const copy = SITE_TRANSLATIONS[lang];

  return (
    <div className="fixed bottom-5 end-5 z-40 no-print">
      {open && (
        <div
          className="mb-3 w-[320px] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-slate-200/90 bg-white p-5 text-[#081121] shadow-[0_24px_48px_-16px_rgba(8,17,33,0.22)] animate-[frFadeUp_160ms_cubic-bezier(0.16,1,0.3,1)]"
          role="dialog"
          aria-label={copy.widget.title}
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="font-display text-sm font-bold text-[#081121]">{copy.widget.title}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{copy.widget.intro}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-[#081121] cursor-pointer"
              aria-label="Close contact menu"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3.5 space-y-2">
            <a
              href="https://wa.me/9647805586584"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] px-3.5 py-2.5 text-[#081121] transition-colors duration-150 hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              <MessageSquare className="h-4 w-4 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{copy.widget.waTitle}</div>
                <div className="truncate text-[11px] text-slate-500">{copy.widget.waSub}</div>
              </div>
            </a>

            <a
              href="tel:+9647805586584"
              className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] px-3.5 py-2.5 text-[#081121] transition-colors duration-150 hover:border-[#0E7490]/40 hover:bg-white"
            >
              <PhoneCall className="h-4 w-4 shrink-0 text-[#0E7490]" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{copy.widget.callTitle}</div>
                <div className="truncate text-[11px] text-slate-500">{copy.widget.callSub}</div>
              </div>
            </a>

            <a
              href="mailto:contact@fremove.com"
              className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] px-3.5 py-2.5 text-[#081121] transition-colors duration-150 hover:border-[#0B4EA2]/35 hover:bg-white"
            >
              <Mail className="h-4 w-4 shrink-0 text-[#0B4EA2]" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{copy.widget.emailTitle}</div>
                <div className="truncate text-[11px] text-slate-500">{copy.widget.emailSub}</div>
              </div>
            </a>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onJumpToInquiry();
              }}
              className="flex w-full items-center gap-3 rounded-xl bg-[#081121] px-3.5 py-2.5 text-start text-white transition-colors duration-150 hover:bg-[#0B4EA2] cursor-pointer"
            >
              <Send className="h-4 w-4 shrink-0 text-[#7DD3FC]" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{copy.widget.inquiryTitle}</div>
                <div className="truncate text-[11px] text-slate-300">{copy.widget.inquirySub}</div>
              </div>
            </button>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{copy.widget.foot}</p>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#081121] px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-semibold text-white shadow-[0_12px_28px_-10px_rgba(8,17,33,0.48)] transition-colors duration-150 hover:bg-[#0B4EA2] cursor-pointer"
      >
        <MessageSquare className="h-4 w-4 text-[#7DD3FC]" />
        <span>{copy.widget.launch}</span>
      </button>
    </div>
  );
}
