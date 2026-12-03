import { useEffect, useMemo, useRef, useState } from 'react';
import { axisBottom, axisLeft } from 'd3-axis';
import { scaleBand, scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { curveMonotoneX, line, stack } from 'd3-shape';
import { BarChart3, RefreshCw, Search, X } from 'lucide-react';
import {
  buildThirtyDayAuditSeries,
  computeAuditChartNiceMax,
  filterStaffAuditEntriesByActorOrAction,
  formatActivityActionLabel,
  formatTimelineTimestampUtc,
  resolveAuditEventSeverity,
  type AuditActivitySummaryStats,
  type AuditDailyActivityPoint,
  type AuditEventRecord,
  type StaffAuditEntryRecord,
} from '../lib/caseLogic';

export type AuditChartDisplayMode = 'stacked' | 'total' | 'alerts';

export interface AuditActivityChartLabels {
  title: string;
  subtitle: string;
  refreshBtn: string;
  loading: string;
  errorText: string;
  retryBtn: string;
  emptyText: string;
  modeStacked: string;
  modeTotal: string;
  modeAlerts: string;
  categoryAll: string;
  categories: Record<string, string>;
  stats: {
    totalEvents: string;
    dailyAverage: string;
    peakDay: string;
    alertsCount: string;
    activeDays: (active: number, windowDays: number) => string;
  };
  legend: {
    info: string;
    warning: string;
    critical: string;
    totalLine: string;
  };
  tooltip: {
    eventsLabel: string;
    info: string;
    warning: string;
    critical: string;
    deniedOrFailed: string;
  };
  svgAriaLabel: string;
  searchPlaceholder: string;
  clearSearch: string;
  entriesHeading: string;
  matchingCount: (shown: number, total: number) => string;
  emptySearchText: string;
  showAllBtn: (total: number) => string;
  showFewerBtn: string;
  columns: {
    time: string;
    user: string;
    action: string;
    target: string;
    severity: string;
  };
}

interface AuditActivityChartSectionProps {
  days: AuditDailyActivityPoint[];
  summary: AuditActivitySummaryStats | null;
  entries: StaffAuditEntryRecord[];
  actorDisplayNames?: Record<string, string>;
  categories: string[];
  selectedCategory: string;
  onChangeCategory: (category: string) => void;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  labels: AuditActivityChartLabels;
}

function formatShortUtcDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[monthIdx] || parts[1]} ${day}`;
}

const DEFAULT_VISIBLE_ENTRIES = 10;

export function AuditActivityChartSection({
  days,
  summary,
  entries,
  actorDisplayNames = {},
  categories,
  selectedCategory,
  onChangeCategory,
  loading,
  error,
  onRefresh,
  labels,
}: AuditActivityChartSectionProps) {
  const [mode, setMode] = useState<AuditChartDisplayMode>('stacked');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(820);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllEntries, setShowAllEntries] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const xAxisRef = useRef<SVGGElement | null>(null);
  const yAxisRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w >= 260) {
        setChartWidth(w);
      }
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateWidth());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hasSearchQuery = searchQuery.trim().length > 0;

  const filteredEntries = useMemo(
    () =>
      filterStaffAuditEntriesByActorOrAction(entries, {
        query: searchQuery,
        category: selectedCategory,
        actorDisplayNames,
      }),
    [actorDisplayNames, entries, searchQuery, selectedCategory]
  );

  const effectiveSeries = useMemo(() => {
    if (!hasSearchQuery) {
      return { days, summary };
    }
    const anchorMs = summary?.endDate
      ? new Date(`${summary.endDate}T12:00:00.000Z`).getTime()
      : undefined;
    return buildThirtyDayAuditSeries(filteredEntries as AuditEventRecord[], {
      nowMs: Number.isFinite(anchorMs) ? anchorMs : undefined,
      windowDays: summary?.windowDays ?? 30,
      category: selectedCategory,
    });
  }, [days, filteredEntries, hasSearchQuery, selectedCategory, summary]);

  const effectiveDays = effectiveSeries.days;
  const effectiveSummary = effectiveSeries.summary;

  const visibleEntries = useMemo(() => {
    if (showAllEntries) return filteredEntries;
    return filteredEntries.slice(0, DEFAULT_VISIBLE_ENTRIES);
  }, [filteredEntries, showAllEntries]);

  const margin = useMemo(
    () => ({
      top: 14,
      right: chartWidth < 520 ? 10 : 16,
      bottom: 28,
      left: chartWidth < 520 ? 30 : 38,
    }),
    [chartWidth]
  );

  const chartHeight = chartWidth < 520 ? 220 : 252;
  const innerWidth = Math.max(180, chartWidth - margin.left - margin.right);
  const innerHeight = Math.max(120, chartHeight - margin.top - margin.bottom);

  const chartData = useMemo(() => {
    return effectiveDays.map((d) => ({
      ...d,
      alerts: d.warning + d.critical,
    }));
  }, [effectiveDays]);

  const maxMetricValue = useMemo(() => {
    if (chartData.length === 0) return 0;
    let peak = 0;
    for (const d of chartData) {
      const val = mode === 'alerts' ? d.alerts : d.total;
      if (val > peak) peak = val;
    }
    return peak;
  }, [chartData, mode]);

  const yMax = useMemo(() => computeAuditChartNiceMax(maxMetricValue), [maxMetricValue]);

  const xScale = useMemo(() => {
    return scaleBand<string>()
      .domain(chartData.map((d) => d.date))
      .range([0, innerWidth])
      .paddingInner(chartWidth < 520 ? 0.24 : 0.28)
      .paddingOuter(0.14);
  }, [chartData, chartWidth, innerWidth]);

  const yScale = useMemo(() => {
    return scaleLinear().domain([0, yMax]).nice().range([innerHeight, 0]);
  }, [innerHeight, yMax]);

  const yTicks = useMemo(() => {
    const raw = yScale.ticks(4).filter((v) => Number.isInteger(v));
    if (!raw.includes(0)) raw.unshift(0);
    return Array.from(new Set(raw)).sort((a, b) => a - b);
  }, [yScale]);

  const xTickValues = useMemo(() => {
    if (chartData.length === 0) return [];
    const step = chartWidth < 520 ? 7 : 5;
    const picks = new Set<string>();
    chartData.forEach((d, idx) => {
      if (idx === 0 || idx === chartData.length - 1 || idx % step === 0) {
        picks.add(d.date);
      }
    });
    const list = Array.from(picks);
    if (list.length >= 2) {
      const last = list[list.length - 1];
      const prev = list[list.length - 2];
      const lastIdx = chartData.findIndex((d) => d.date === last);
      const prevIdx = chartData.findIndex((d) => d.date === prev);
      if (lastIdx - prevIdx <= 2) {
        list.splice(list.length - 2, 1);
      }
    }
    return list;
  }, [chartData, chartWidth]);

  useEffect(() => {
    if (xAxisRef.current) {
      const xAxis = axisBottom(xScale)
        .tickValues(xTickValues)
        .tickFormat((val) => formatShortUtcDate(String(val)))
        .tickSizeOuter(0);
      const g = select(xAxisRef.current);
      g.call(xAxis);
      g.selectAll('.domain').attr('stroke', '#E2E8F0');
      g.selectAll('.tick line').attr('stroke', '#E2E8F0');
      g.selectAll('.tick text')
        .attr('fill', '#64748B')
        .attr('font-size', '11px')
        .attr('font-family', '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace');
    }
    if (yAxisRef.current) {
      const yAxis = axisLeft(yScale)
        .tickValues(yTicks)
        .tickFormat((val) => String(val))
        .tickSize(0);
      const g = select(yAxisRef.current);
      g.call(yAxis);
      g.selectAll('.domain').remove();
      g.selectAll('.tick text')
        .attr('fill', '#64748B')
        .attr('font-size', '11px')
        .attr('font-family', '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace')
        .attr('dx', '-4');
    }
  }, [xScale, xTickValues, yScale, yTicks]);

  const stackedSeries = useMemo(() => {
    if (chartData.length === 0) return [];
    const keys: ('info' | 'warning' | 'critical')[] =
      mode === 'alerts' ? ['warning', 'critical'] : ['info', 'warning', 'critical'];
    const gen = stack<(typeof chartData)[number], 'info' | 'warning' | 'critical'>().keys(keys);
    return gen(chartData);
  }, [chartData, mode]);

  const rollingAvgPath = useMemo(() => {
    if (mode !== 'total' || chartData.length < 2) return null;
    const withAvg = chartData.map((d, idx) => {
      const start = Math.max(0, idx - 6);
      const slice = chartData.slice(start, idx + 1);
      const avg = slice.reduce((acc, item) => acc + item.total, 0) / slice.length;
      return { date: d.date, avg };
    });
    const pathGen = line<{ date: string; avg: number }>()
      .x((d) => (xScale(d.date) ?? 0) + xScale.bandwidth() / 2)
      .y((d) => yScale(d.avg))
      .curve(curveMonotoneX);
    return pathGen(withAvg);
  }, [chartData, mode, xScale, yScale]);

  const categoryOptions = useMemo(() => {
    const base = [
      'auth',
      'case_workflow',
      'payment_billing',
      'security_role',
      'support_privacy',
      'deletion',
      'system_modification',
    ];
    return Array.from(new Set([...base, ...categories])).filter(Boolean);
  }, [categories]);

  const activePoint =
    activeIndex !== null && activeIndex >= 0 && activeIndex < chartData.length
      ? chartData[activeIndex]
      : null;

  const tooltipPosition = useMemo(() => {
    if (!activePoint) return null;
    const rawX = margin.left + (xScale(activePoint.date) ?? 0) + xScale.bandwidth() / 2;
    const boxHalf = 96;
    const clampedX = Math.max(boxHalf + 6, Math.min(chartWidth - boxHalf - 6, rawX));
    return {
      leftPx: clampedX,
      arrowOffsetPx: rawX - clampedX,
    };
  }, [activePoint, chartWidth, margin.left, xScale]);

  const severityColor: Record<string, string> = {
    info: '#0B4EA2',
    warning: '#D97706',
    critical: '#DC2626',
  };

  const alertsTotal =
    (effectiveSummary?.warningCount ?? 0) + (effectiveSummary?.criticalCount ?? 0);
  const bandwidth = xScale.bandwidth();
  const stepWidth = xScale.step();

  return (
    <section
      data-testid="staff-audit-chart-section"
      aria-labelledby="staff-audit-chart-heading"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 shrink-0 text-[#0B4EA2]" />
            <h2
              id="staff-audit-chart-heading"
              className="font-display text-lg font-bold tracking-tight text-[#081121]"
            >
              {labels.title}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">{labels.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            data-testid="staff-audit-category-select"
            aria-label={labels.categoryAll}
            value={selectedCategory}
            onChange={(e) => onChangeCategory(e.target.value)}
            className="h-9 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 text-xs font-medium text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white cursor-pointer"
          >
            <option value="all">{labels.categoryAll}</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {labels.categories[cat] || cat.replaceAll('_', ' ')}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label={labels.title}
            className="inline-flex rounded-lg border border-slate-200/90 bg-[#F7F9FC] p-0.5"
          >
            {(
              [
                { id: 'stacked' as const, label: labels.modeStacked },
                { id: 'total' as const, label: labels.modeTotal },
                { id: 'alerts' as const, label: labels.modeAlerts },
              ] as const
            ).map((btn) => {
              const isSelected = mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  data-testid={`staff-audit-mode-${btn.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setMode(btn.id)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#081121] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#081121]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="staff-audit-refresh-btn"
            onClick={onRefresh}
            disabled={loading}
            aria-label={labels.refreshBtn}
            title={labels.refreshBtn}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-[#081121] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#0B4EA2]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Real-time Username / Action Search Bar */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            role="searchbox"
            data-testid="staff-audit-search-input"
            aria-label={labels.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveIndex(null);
            }}
            placeholder={labels.searchPlaceholder}
            className="h-9 w-full rounded-lg border border-slate-200/90 bg-[#F7F9FC] ps-9 pe-9 text-xs text-[#081121] placeholder:text-slate-400 outline-none transition focus:border-[#0B4EA2] focus:bg-white"
          />
          {hasSearchQuery && (
            <button
              type="button"
              data-testid="staff-audit-search-clear"
              aria-label={labels.clearSearch}
              onClick={() => {
                setSearchQuery('');
                setActiveIndex(null);
              }}
              className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#081121] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
          <span data-testid="staff-audit-match-count">
            {labels.matchingCount(visibleEntries.length, filteredEntries.length)}
          </span>
        </div>
      </div>

      {/* Inline Metric Summary Strip (unboxed, hairline divider) */}
      <div className="mt-4 grid grid-cols-2 gap-4 border-y border-slate-200/80 py-3.5 sm:grid-cols-4">
        <div>
          <div className="text-[11px] font-medium text-slate-500">{labels.stats.totalEvents}</div>
          <div
            data-testid="staff-audit-total-events"
            className="mt-1 font-display text-2xl font-bold tabular-nums text-[#081121]"
          >
            {effectiveSummary?.totalEvents ?? 0}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-500">{labels.stats.dailyAverage}</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#081121]">
            {effectiveSummary ? effectiveSummary.dailyAverage.toFixed(1) : '0.0'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-500">{labels.stats.peakDay}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[#081121]">
              {effectiveSummary?.peakCount ?? 0}
            </span>
            {effectiveSummary?.peakDay && (
              <span className="text-[11px] font-medium tabular-nums text-slate-500" dir="ltr">
                {formatShortUtcDate(effectiveSummary.peakDay)}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-500">{labels.stats.alertsCount}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`font-display text-2xl font-bold tabular-nums ${
                (effectiveSummary?.criticalCount ?? 0) > 0
                  ? 'text-rose-700'
                  : (effectiveSummary?.warningCount ?? 0) > 0
                    ? 'text-amber-700'
                    : 'text-[#081121]'
              }`}
            >
              {alertsTotal}
            </span>
            {effectiveSummary && (
              <span className="text-[11px] text-slate-500 tabular-nums">
                {labels.stats.activeDays(
                  effectiveSummary.activeDays,
                  effectiveSummary.windowDays
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* D3 Chart Area */}
      <div className="mt-4">
        {loading && chartData.length === 0 ? (
          <div className="flex h-[240px] items-end justify-between gap-1.5 rounded-xl bg-[#F7F9FC] px-6 py-6">
            {Array.from({ length: 18 }).map((_, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t bg-slate-200/75 animate-pulse"
                style={{ height: `${24 + ((idx * 17) % 68)}%` }}
              />
            ))}
            <span className="sr-only">{labels.loading}</span>
          </div>
        ) : error ? (
          <div className="flex h-[220px] flex-col items-center justify-center gap-3 rounded-xl bg-rose-50/60 px-4 text-center">
            <p className="text-xs font-medium text-rose-800">{error || labels.errorText}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              {labels.retryBtn}
            </button>
          </div>
        ) : (
          <div ref={containerRef} dir="ltr" className="relative w-full select-none">
            {activePoint && tooltipPosition && (
              <div
                data-testid="staff-audit-tooltip"
                style={{ left: `${tooltipPosition.leftPx}px`, transform: 'translateX(-50%)' }}
                className="pointer-events-none absolute top-1 z-10 w-48 rounded-xl bg-[#081121] px-3 py-2.5 text-left text-white shadow-lg"
              >
                <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#7DD3FC]">
                    {activePoint.date}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-white">
                    {activePoint.total} {labels.tooltip.eventsLabel}
                  </span>
                </div>
                <div className="mt-1.5 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-xs bg-[#0B4EA2]" />
                      {labels.tooltip.info}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">{activePoint.info}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-xs bg-[#D97706]" />
                      {labels.tooltip.warning}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {activePoint.warning}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-xs bg-[#DC2626]" />
                      {labels.tooltip.critical}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {activePoint.critical}
                    </span>
                  </div>
                  {activePoint.deniedOrFailed > 0 && (
                    <div className="flex items-center justify-between border-t border-white/10 pt-1 text-amber-200">
                      <span>{labels.tooltip.deniedOrFailed}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {activePoint.deniedOrFailed}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <svg
              data-testid="staff-audit-d3-svg"
              role="img"
              aria-label={labels.svgAriaLabel}
              width={chartWidth}
              height={chartHeight}
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="block w-full overflow-visible"
              onMouseLeave={() => setActiveIndex(null)}
            >
              <g transform={`translate(${margin.left},${margin.top})`}>
                {/* Horizontal grid lines */}
                {yTicks.map((tickVal) => {
                  const yPos = yScale(tickVal);
                  return (
                    <line
                      key={tickVal}
                      x1={0}
                      x2={innerWidth}
                      y1={yPos}
                      y2={yPos}
                      stroke={tickVal === 0 ? '#CBD5E1' : '#F1F5F9'}
                      strokeDasharray={tickVal === 0 ? undefined : '3 3'}
                    />
                  );
                })}

                {/* Active day vertical highlight column */}
                {activePoint && (
                  <rect
                    x={(xScale(activePoint.date) ?? 0) - Math.max(2, (stepWidth - bandwidth) / 2)}
                    y={0}
                    width={stepWidth}
                    height={innerHeight}
                    rx={4}
                    fill="#EFF6FF"
                  />
                )}

                {/* Bars rendered via D3 scales / stack */}
                {mode === 'total'
                  ? chartData.map((d, idx) => {
                      const x = xScale(d.date) ?? 0;
                      const y = yScale(d.total);
                      const h = Math.max(0, innerHeight - y);
                      const isActive = activeIndex === idx;
                      if (d.total === 0) {
                        return (
                          <rect
                            key={d.date}
                            x={x}
                            y={innerHeight - 2}
                            width={bandwidth}
                            height={2}
                            rx={1}
                            fill="#E2E8F0"
                          />
                        );
                      }
                      return (
                        <rect
                          key={d.date}
                          data-testid={`staff-audit-bar-${d.date}`}
                          x={x}
                          y={y}
                          width={bandwidth}
                          height={h}
                          rx={Math.min(4, bandwidth / 3)}
                          fill={isActive ? '#081121' : '#0B4EA2'}
                          className="transition-colors duration-150"
                        />
                      );
                    })
                  : (
                    <>
                      {/* Subtle 2px baseline marker on zero-event days */}
                      {chartData.map((d) => {
                        const val = mode === 'alerts' ? d.alerts : d.total;
                        if (val > 0) return null;
                        return (
                          <rect
                            key={`empty-${d.date}`}
                            x={xScale(d.date) ?? 0}
                            y={innerHeight - 2}
                            width={bandwidth}
                            height={2}
                            rx={1}
                            fill="#E2E8F0"
                          />
                        );
                      })}
                      {stackedSeries.map((series) =>
                        series.map((segment) => {
                          const y0 = yScale(segment[0]);
                          const y1 = yScale(segment[1]);
                          const h = y0 - y1;
                          if (h <= 0) return null;
                          const dateKey = segment.data.date;
                          return (
                            <rect
                              key={`${series.key}-${dateKey}`}
                              data-testid={`staff-audit-bar-${series.key}-${dateKey}`}
                              x={xScale(dateKey) ?? 0}
                              y={y1}
                              width={bandwidth}
                              height={Math.max(1.5, h)}
                              rx={1.5}
                              fill={severityColor[series.key] || '#0B4EA2'}
                            />
                          );
                        })
                      )}
                    </>
                  )}

                {/* 7-day rolling trend line in Total mode */}
                {rollingAvgPath && (
                  <path
                    d={rollingAvgPath}
                    fill="none"
                    stroke="#0E7490"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray="4 3"
                    pointerEvents="none"
                  />
                )}

                {/* D3 Axes */}
                <g ref={xAxisRef} transform={`translate(0,${innerHeight})`} />
                <g ref={yAxisRef} />

                {/* Interactive hover/focus column overlays for all 30 days */}
                {chartData.map((d, idx) => {
                  const colX = (xScale(d.date) ?? 0) - (stepWidth - bandwidth) / 2;
                  return (
                    <rect
                      key={`hit-${d.date}`}
                      x={Math.max(0, colX)}
                      y={0}
                      width={stepWidth}
                      height={innerHeight}
                      fill="transparent"
                      tabIndex={0}
                      role="button"
                      aria-label={`${d.date}: ${d.total} ${labels.tooltip.eventsLabel}`}
                      className="cursor-pointer outline-none"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onBlur={() => setActiveIndex((prev) => (prev === idx ? null : prev))}
                    />
                  );
                })}
              </g>
            </svg>

            {effectiveSummary && effectiveSummary.totalEvents === 0 && !hasSearchQuery && (
              <div className="mt-2 text-center text-xs text-slate-500">{labels.emptyText}</div>
            )}
          </div>
        )}
      </div>

      {/* Footer Legend & Window Bounds */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          {mode !== 'alerts' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0B4EA2]" />
              <span>{labels.legend.info}</span>
            </span>
          )}
          {mode !== 'total' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" />
                <span>{labels.legend.warning}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#DC2626]" />
                <span>{labels.legend.critical}</span>
              </span>
            </>
          )}
          {mode === 'total' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t-2 border-dashed border-[#0E7490]" />
              <span>{labels.legend.totalLine}</span>
            </span>
          )}
        </div>
        {effectiveSummary && effectiveSummary.startDate && effectiveSummary.endDate && (
          <div className="font-mono text-[11px] tabular-nums text-slate-500" dir="ltr">
            {effectiveSummary.startDate} → {effectiveSummary.endDate} UTC
          </div>
        )}
      </div>

      {/* Real-time Filtered Audit Log Entries List (same flat card, hairline dividers, zero pills) */}
      {!error && (
        <div className="mt-4 border-t border-slate-200/90 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <h3 className="text-xs font-semibold text-[#081121]">{labels.entriesHeading}</h3>
            {filteredEntries.length > DEFAULT_VISIBLE_ENTRIES && (
              <button
                type="button"
                data-testid="staff-audit-toggle-all-btn"
                onClick={() => setShowAllEntries((prev) => !prev)}
                className="text-xs font-semibold text-[#0B4EA2] hover:text-[#081121] cursor-pointer"
              >
                {showAllEntries
                  ? labels.showFewerBtn
                  : labels.showAllBtn(filteredEntries.length)}
              </button>
            )}
          </div>

          {loading && entries.length === 0 ? (
            <div className="space-y-2 py-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-9 rounded bg-[#F7F9FC] animate-pulse" />
              ))}
            </div>
          ) : filteredEntries.length === 0 ? (
            <div
              data-testid="staff-audit-entries-empty"
              className="flex flex-col items-center justify-center gap-2.5 py-6 text-center"
            >
              <p className="text-xs text-slate-500">
                {hasSearchQuery ? labels.emptySearchText : labels.emptyText}
              </p>
              {hasSearchQuery && (
                <button
                  type="button"
                  data-testid="staff-audit-empty-clear-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveIndex(null);
                  }}
                  className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] hover:border-[#0B4EA2]/40 cursor-pointer"
                >
                  {labels.clearSearch}
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                data-testid="staff-audit-entries-list"
                className="w-full text-start border-collapse text-xs"
              >
                <thead>
                  <tr className="border-b border-slate-200/90 text-[11px] font-semibold text-slate-500">
                    <th className="py-2 pe-3 text-start whitespace-nowrap">{labels.columns.time}</th>
                    <th className="py-2 px-3 text-start">{labels.columns.user}</th>
                    <th className="py-2 px-3 text-start">{labels.columns.action}</th>
                    <th className="py-2 px-3 text-start">{labels.columns.target}</th>
                    <th className="py-2 ps-3 text-end whitespace-nowrap">
                      {labels.columns.severity}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEntries.map((entry) => {
                    const sev = resolveAuditEventSeverity(entry);
                    const outcome = String(entry.outcome || 'success').toLowerCase();
                    const actorLower = String(entry.actor || '').toLowerCase();
                    const displayName = actorDisplayNames[actorLower];
                    const sevTextClass =
                      sev === 'critical'
                        ? 'text-rose-700'
                        : sev === 'warning'
                          ? 'text-amber-700'
                          : 'text-[#0B4EA2]';
                    const sevSquareClass =
                      sev === 'critical'
                        ? 'bg-[#DC2626]'
                        : sev === 'warning'
                          ? 'bg-[#D97706]'
                          : 'bg-[#0B4EA2]';
                    const sevLabel =
                      sev === 'critical'
                        ? labels.tooltip.critical
                        : sev === 'warning'
                          ? labels.tooltip.warning
                          : labels.tooltip.info;

                    return (
                      <tr
                        key={entry.id}
                        data-testid="staff-audit-entry-row"
                        className="hover:bg-[#F7F9FC] transition-colors"
                      >
                        <td
                          dir="ltr"
                          className="py-2.5 pe-3 font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap"
                        >
                          {formatTimelineTimestampUtc(entry.created_at)}
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-medium text-[#081121]">
                            {displayName || entry.actor}
                            {entry.actor_role && (
                              <span className="ms-1.5 text-[11px] font-normal text-slate-400">
                                · {entry.actor_role.replaceAll('_', ' ')}
                              </span>
                            )}
                          </div>
                          {displayName && (
                            <div dir="ltr" className="font-mono text-[11px] text-slate-500">
                              {entry.actor}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-semibold text-[#081121]">
                            {formatActivityActionLabel(entry.action)}
                          </div>
                          <div dir="ltr" className="font-mono text-[11px] text-slate-500">
                            {entry.action}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-slate-600">
                          <span className="font-mono text-[11px] text-[#081121]" dir="ltr">
                            {entry.entity_id || '—'}
                          </span>
                          {entry.organization_name && (
                            <span className="ms-1.5 text-[11px] text-slate-400">
                              · {entry.organization_name}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 ps-3 align-top text-end whitespace-nowrap">
                          <span
                            className={`inline-flex items-center justify-end gap-1.5 text-[11px] font-semibold ${sevTextClass}`}
                          >
                            <span className={`h-2 w-2 rounded-xs ${sevSquareClass}`} />
                            <span>{sevLabel}</span>
                            {outcome !== 'success' && (
                              <span className="font-normal text-slate-500">· {outcome}</span>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

