import {
  Activity,
  Check,
  Clock,
  CreditCard,
  FilePlus2,
  Lock,
  UserCheck,
} from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';

interface ClientStageTimelineProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  lang: LangCode;
  variant?: 'default' | 'compact';
}

export function ClientStageTimeline({
  currentStep,
  lang,
  variant = 'default',
}: ClientStageTimelineProps) {
  const gf = PORTAL_TRANSLATIONS[lang].guidedFlow;
  const isCompact = variant === 'compact';

  const getStepIcon = (
    id: (typeof gf.steps)[number]['id'],
    state: 'done' | 'active' | 'pending_approval' | 'locked' | 'upcoming'
  ) => {
    if (state === 'done') {
      return <Check className="h-4 w-4 text-white" />;
    }
    if (state === 'locked') {
      return <Lock className="h-3.5 w-3.5 text-slate-400" />;
    }
    if (state === 'pending_approval') {
      return <Clock className="h-4 w-4 text-amber-700" />;
    }
    switch (id) {
      case 'portal':
        return <UserCheck className="h-4 w-4 text-white" />;
      case 'new_request':
        return <FilePlus2 className="h-4 w-4 text-white" />;
      case 'payment':
        return <CreditCard className="h-4 w-4 text-white" />;
      case 'approval':
        return <Clock className="h-4 w-4 text-white" />;
      case 'workspace':
        return <Activity className="h-4 w-4 text-white" />;
    }
  };

  return (
    <section
      aria-label={gf.timelineAriaLabel}
      data-testid="client-stage-timeline"
      className="w-full rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_14px_38px_-28px_rgba(8,17,33,0.16)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[#F7F9FC] px-4 py-2.5 sm:px-6">
        <span className="font-mono text-xs font-semibold text-[#0B4EA2] tabular-nums">
          {gf.stageBadge(currentStep, 5)}
        </span>
        <div className="h-1.5 w-32 sm:w-44 overflow-hidden rounded-full bg-slate-200/90">
          <div
            className="h-full rounded-full bg-[#0B4EA2] transition-all duration-300"
            style={{ width: `${Math.round((currentStep / 5) * 100)}%` }}
          />
        </div>
      </div>

      <ol className="grid grid-cols-1 divide-y divide-slate-200/80 sm:grid-cols-5 sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse">
        {gf.steps.map((item) => {
          const isDone = item.step < currentStep || (currentStep === 5 && item.step === 5);
          const isCurrent = item.step === currentStep && currentStep < 5;
          const isPendingApproval = isCurrent && item.id === 'approval';
          const isLocked = item.step > currentStep && (item.id === 'approval' || item.id === 'workspace');
          const state: 'done' | 'active' | 'pending_approval' | 'locked' | 'upcoming' = isDone
            ? 'done'
            : isPendingApproval
              ? 'pending_approval'
              : isCurrent
                ? 'active'
                : isLocked
                  ? 'locked'
                  : 'upcoming';

          const stateLabel =
            state === 'done'
              ? gf.stepStates.done
              : state === 'pending_approval'
                ? gf.stepStates.pendingApproval
                : state === 'active'
                  ? gf.stepStates.active
                  : state === 'locked'
                    ? gf.stepStates.locked
                    : gf.stepStates.upcoming;

          const circleClass =
            state === 'done'
              ? 'bg-emerald-600 border-emerald-600'
              : state === 'pending_approval'
                ? 'bg-amber-100 border-amber-400'
                : state === 'active'
                  ? 'bg-[#081121] border-[#081121]'
                  : 'bg-[#F7F9FC] border-slate-200';

          return (
            <li
              key={item.id}
              data-stage-step={item.step}
              data-stage-state={state}
              className={`${isCompact ? 'px-3.5 py-3' : 'px-4 py-4'} flex items-start gap-3 transition-colors ${
                state === 'active'
                  ? 'bg-[#0B4EA2]/[0.04]'
                  : state === 'pending_approval'
                    ? 'bg-amber-50/45'
                    : state === 'done'
                      ? 'bg-emerald-50/25'
                      : 'bg-white'
              }`}
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${circleClass}`}
                aria-hidden="true"
              >
                {getStepIcon(item.id, state)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-400">
                    0{item.step}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      state === 'done'
                        ? 'text-emerald-700'
                        : state === 'pending_approval'
                          ? 'text-amber-700'
                          : state === 'active'
                            ? 'text-[#0B4EA2]'
                            : 'text-slate-400'
                    }`}
                  >
                    {stateLabel}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-bold text-[#081121] leading-snug">
                  {item.title}
                </div>
                {!isCompact && (
                  <div className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {item.desc}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
