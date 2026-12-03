import React from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import {
  formatCurrencyUsd,
  type CaseWorkflowSummary,
  type WorkflowStageState,
} from '../lib/caseLogic';

interface CaseWorkflowPipelineProps {
  summary: CaseWorkflowSummary;
  lang: LangCode;
  variant?: 'compact' | 'detail';
  onPayNowClick?: (summary: CaseWorkflowSummary) => void;
}

export const CaseWorkflowPipeline: React.FC<CaseWorkflowPipelineProps> = ({
  summary,
  lang,
  variant = 'detail',
  onPayNowClick,
}) => {
  const t = PORTAL_TRANSLATIONS[lang].workflowPipeline;

  const getStageLabel = (id: CaseWorkflowSummary['stages'][number]['id']) => {
    switch (id) {
      case 'submitted':
        return t.stages.submitted;
      case 'payment':
        return t.stages.payment;
      case 'processing':
        return t.stages.processing;
      case 'finished':
        return t.stages.finished;
    }
  };

  const getStageDetailText = (
    id: CaseWorkflowSummary['stages'][number]['id'],
    state: WorkflowStageState
  ) => {
    if (id === 'submitted') return t.stageStates.submittedDone;
    if (id === 'payment') {
      if (state === 'completed') return t.stageStates.paymentPaid;
      if (state === 'pending_review') return t.stageStates.paymentPendingReview;
      const dueAmount = formatCurrencyUsd(
        summary.remainingUsd > 0 ? summary.remainingUsd : summary.totalBilledUsd
      );
      return t.stageStates.paymentDue(dueAmount);
    }
    if (id === 'processing') {
      if (state === 'completed') return t.stageStates.processingDone;
      if (state === 'rejected') return t.stageStates.processingRejected;
      if (state === 'locked') return t.stageStates.processingLocked;
      if (state === 'ready') return t.stageStates.processingReady;
      return t.stageStates.processingActive;
    }
    if (state === 'completed') return t.stageStates.finishedDone;
    if (state === 'rejected') return t.stageStates.finishedRejected;
    return t.stageStates.finishedUpcoming;
  };

  const renderIcon = (
    id: CaseWorkflowSummary['stages'][number]['id'],
    state: WorkflowStageState
  ) => {
    if (state === 'completed') {
      return <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />;
    }
    if (state === 'rejected') {
      return <XCircle className="w-4 h-4 text-rose-600 shrink-0" />;
    }
    if (state === 'locked') {
      return <Lock className="w-4 h-4 text-slate-400 shrink-0" />;
    }
    if (id === 'payment') {
      return (
        <CreditCard
          className={`w-4 h-4 shrink-0 ${
            state === 'pending_review' ? 'text-amber-600' : 'text-[#0B4EA2]'
          }`}
        />
      );
    }
    if (id === 'processing') {
      return <ShieldCheck className="w-4 h-4 text-[#0B4EA2] shrink-0" />;
    }
    if (id === 'finished') {
      return <FileCheck2 className="w-4 h-4 text-slate-400 shrink-0" />;
    }
    return <Clock className="w-4 h-4 text-slate-500 shrink-0" />;
  };

  const canClientPayInline =
    Boolean(onPayNowClick) &&
    !summary.paymentCleared &&
    !summary.isRejected &&
    Boolean(summary.invoiceId);

  const dueLabel = formatCurrencyUsd(
    summary.remainingUsd > 0 ? summary.remainingUsd : summary.totalBilledUsd
  );

  return (
    <div
      data-testid={`workflow-pipeline-${summary.caseNumber}`}
      className={`rounded-xl border border-slate-200/90 bg-white overflow-hidden ${
        variant === 'compact' ? 'text-xs' : 'text-sm'
      }`}
    >
      {variant === 'detail' && (
        <div className="px-4 py-2.5 border-b border-slate-200/80 bg-[#F7F9FC] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">
            {t.heading}
          </span>
          {summary.invoiceNumber && (
            <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums" dir="ltr">
              {summary.invoiceNumber} · {formatCurrencyUsd(summary.totalBilledUsd)}
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-slate-200/80">
        {summary.stages.map((stage) => {
          const isCompleted = stage.state === 'completed';
          const isCurrentOrReady =
            stage.state === 'current' || stage.state === 'ready';
          const isPendingReview = stage.state === 'pending_review';
          const isLocked = stage.state === 'locked';
          const isRejected = stage.state === 'rejected';

          const cellBg = isCompleted
            ? 'bg-emerald-50/35'
            : isCurrentOrReady
              ? 'bg-[#0B4EA2]/[0.04]'
              : isPendingReview
                ? 'bg-amber-50/40'
                : 'bg-white';

          const statusColor = isCompleted
            ? 'text-emerald-700'
            : isRejected
              ? 'text-rose-700'
              : isCurrentOrReady
                ? 'text-[#0B4EA2]'
                : isPendingReview
                  ? 'text-amber-700'
                  : isLocked
                    ? 'text-slate-500'
                    : 'text-slate-500';

          return (
            <div
              key={stage.id}
              data-stage-id={stage.id}
              data-stage-state={stage.state}
              className={`${variant === 'compact' ? 'px-3 py-2.5' : 'px-4 py-3'} ${cellBg} flex flex-col justify-between gap-1.5`}
            >
              <div className="flex items-center gap-2">
                {renderIcon(stage.id, stage.state)}
                <span className="text-xs font-semibold text-[#081121] leading-tight">
                  {getStageLabel(stage.id)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-medium tabular-nums ${statusColor}`}>
                  {getStageDetailText(stage.id, stage.state)}
                </span>
              </div>

              {stage.id === 'payment' && canClientPayInline && (
                <button
                  type="button"
                  data-testid={`pipeline-pay-btn-${summary.caseNumber}`}
                  onClick={() => onPayNowClick?.(summary)}
                  className="mt-1 inline-flex items-center justify-center rounded-lg bg-[#081121] hover:bg-[#0B4EA2] text-white text-[11px] font-semibold px-2.5 py-1.5 transition-colors cursor-pointer"
                >
                  {t.payInvoiceCta(dueLabel)}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
