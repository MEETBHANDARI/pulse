import { useMemo, useState } from 'react';
import { Check, RefreshCw, Square } from 'lucide-react';
import {
  computeSingleDayRisk,
  getWeatherReport,
  simulateBurnout,
} from '../../lib/burnoutEngine';
import type {
  BurnoutAssessment,
  DailyLog,
  MicroHabit,
  RecoveryBlock,
} from '../../types/pulse';
import { WeatherCanvas } from '../WeatherCanvas';

interface BurnoutGuardNotionViewProps {
  logs: DailyLog[];
  habits: MicroHabit[];
  assessment: BurnoutAssessment;
}

export function BurnoutGuardNotionView({
  logs,
  habits,
  assessment,
}: BurnoutGuardNotionViewProps) {
  const [simStudy, setSimStudy] = useState(7.0);
  const [simSleep, setSimSleep] = useState(7.0);
  const [simBreaks, setSimBreaks] = useState(3);
  const [simLate, setSimLate] = useState(false);

  const sim = useMemo(
    () =>
      simulateBurnout({
        studyHours: simStudy,
        sleepHours: simSleep,
        breaksTaken: simBreaks,
        habitCompletionPct: simBreaks >= 4 ? 85 : 60,
        moodScore: simSleep >= 7.5 ? 4 : 3,
        lateNightStudy: simLate,
      }),
    [simStudy, simSleep, simBreaks, simLate]
  );

  const trendPoints = useMemo(
    () =>
      logs.slice(-7).map((entry) => ({
        label: entry.label,
        date: entry.date,
        risk: computeSingleDayRisk(entry, habits.length),
      })),
    [logs, habits.length]
  );

  const chartW = 540;
  const chartH = 160;
  const padX = 28;
  const padY = 18;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;
  const polyline = trendPoints
    .map((pt, idx) => {
      const x =
        trendPoints.length === 1
          ? chartW / 2
          : padX + (idx / (trendPoints.length - 1)) * innerW;
      const y = padY + innerH - (pt.risk / 100) * innerH;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-5">
      <div className="notion-forest-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[#A7C99C]">
            Burnout Guard
          </p>
          <div className="flex items-baseline gap-2.5">
            <span
              className="text-4xl font-semibold text-[#F2EFE9] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {assessment.score}
            </span>
            <span className="text-xs text-[#9BB496]">/ 100 · {assessment.levelLabel}</span>
          </div>
          <p className="text-xs text-[#C9DFC0] leading-relaxed">
            {assessment.headline} {assessment.guidance}
          </p>
        </div>

        <div className="flex gap-5 text-xs">
          <div>
            <p className="text-[#9BB496]">Study</p>
            <p className="font-mono text-base text-[#C3DDF5] tabular-nums">
              {assessment.balance.study}%
            </p>
          </div>
          <div>
            <p className="text-[#9BB496]">Sleep</p>
            <p className="font-mono text-base text-[#D6CCF5] tabular-nums">
              {assessment.balance.sleep}%
            </p>
          </div>
          <div>
            <p className="text-[#9BB496]">Recovery</p>
            <p className="font-mono text-base text-[#A7C99C] tabular-nums">
              {assessment.balance.recovery}%
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Transparent breakdown */}
        <div className="lg:col-span-6 notion-card rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#F2EFE9]">Score breakdown</h3>
          <div className="space-y-3.5">
            {assessment.factors.map((f) => {
              const pct = Math.min(100, Math.round((f.rawContribution / f.maxPoints) * 100));
              const barColor =
                f.status === 'healthy'
                  ? 'bg-[#A7C99C]'
                  : f.status === 'watch'
                    ? 'bg-[#F3DFAD]'
                    : 'bg-[#F4A6A6]';
              return (
                <div key={f.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#E8E4DA] font-medium">{f.label}</span>
                    <span className="font-mono text-[#B8B4AA] tabular-nums">
                      {f.rawContribution.toFixed(1)} / {f.maxPoints}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${barColor}`} />
                  </div>
                  <p className="text-[11px] text-[#9E9B93]">{f.summary}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7-day trend + What-if */}
        <div className="lg:col-span-6 space-y-5">
          <div className="notion-card rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#F2EFE9]">7-day risk trend</h3>
            {trendPoints.length > 0 ? (
              <svg viewBox={`0 0 ${chartW} ${chartH + 22}`} className="w-full h-auto">
                {[28, 52, 74].map((t) => {
                  const y = padY + innerH - (t / 100) * innerH;
                  return (
                    <line
                      key={t}
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="4 4"
                    />
                  );
                })}
                {trendPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#A7C99C"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polyline}
                  />
                )}
                {trendPoints.map((pt, i) => {
                  const x =
                    trendPoints.length === 1
                      ? chartW / 2
                      : padX + (i / (trendPoints.length - 1)) * innerW;
                  const y = padY + innerH - (pt.risk / 100) * innerH;
                  return (
                    <g key={pt.date}>
                      <circle cx={x} cy={y} r="4" fill="#191919" stroke="#F3DFAD" strokeWidth="2" />
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#F2EFE9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.risk}
                      </text>
                      <text
                        x={x}
                        y={chartH + 12}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#9E9B93"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <p className="text-xs text-[#9E9B93]">Log your first wellness day to see trends.</p>
            )}
          </div>

          <div className="notion-card rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F2EFE9]">What-if simulator</h3>
              <span className="font-mono text-sm text-[#A7C99C] tabular-nums">
                {sim.score} · {sim.levelLabel}
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label htmlFor="bg-study" className="text-[#C8C4BA]">Study hours</label>
                  <span className="font-mono text-[#F2EFE9] tabular-nums">{simStudy.toFixed(1)}h</span>
                </div>
                <input
                  id="bg-study"
                  type="range"
                  min={1}
                  max={13}
                  step={0.5}
                  value={simStudy}
                  onChange={(e) => setSimStudy(Number(e.target.value))}
                  className="w-full pulse-slider"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label htmlFor="bg-sleep" className="text-[#C8C4BA]">Sleep hours</label>
                  <span className="font-mono text-[#F2EFE9] tabular-nums">{simSleep.toFixed(1)}h</span>
                </div>
                <input
                  id="bg-sleep"
                  type="range"
                  min={3.5}
                  max={9.5}
                  step={0.2}
                  value={simSleep}
                  onChange={(e) => setSimSleep(Number(e.target.value))}
                  className="w-full pulse-slider"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="bg-breaks" className="text-[#C8C4BA]">Breaks taken: {simBreaks}</label>
                <label className="inline-flex items-center gap-1.5 text-[#C8C4BA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simLate}
                    onChange={(e) => setSimLate(e.target.checked)}
                    className="accent-[#A7C99C]"
                  />
                  Late night
                </label>
              </div>
              <input
                id="bg-breaks"
                type="range"
                min={0}
                max={7}
                step={1}
                value={simBreaks}
                onChange={(e) => setSimBreaks(Number(e.target.value))}
                className="w-full pulse-slider"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RecoveryPlannerNotionViewProps {
  assessment: BurnoutAssessment;
  blocks: RecoveryBlock[];
  onToggleBlock: (id: string) => void;
  onRegenerate: () => void;
}

export function RecoveryPlannerNotionView({
  assessment,
  blocks,
  onToggleBlock,
  onRegenerate,
}: RecoveryPlannerNotionViewProps) {
  const weather = useMemo(() => getWeatherReport(assessment.score), [assessment.score]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="text-xl font-medium text-[#F2EFE9]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Recovery Planner
          </h2>
          <p className="text-xs text-[#9E9B93] mt-0.5">
            Adaptive recovery blocks tuned to your current Burnout Guard score ({assessment.score})
          </p>
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] border border-[#A7C99C]/30 text-xs font-medium text-[#F2EFE9] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Re-adapt schedule</span>
        </button>
      </div>

      {/* Live Energy Weather Strip */}
      <div className="relative rounded-xl overflow-hidden border border-white/[0.08] h-48 flex items-end">
        <div className="absolute inset-0">
          <WeatherCanvas condition={weather.condition} />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#191919]/92 via-[#191919]/30 to-transparent" />
        <div className="relative p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#A7C99C]">
              Energy Weather · {weather.subtitle}
            </p>
            <h3
              className="text-2xl font-medium text-[#F2EFE9]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {weather.title}
            </h3>
            <p className="text-xs text-[#D5D1C8] max-w-xl mt-0.5">
              {weather.recommendedAction}
            </p>
          </div>
          <span className="text-xs font-mono text-[#A7C99C] tabular-nums shrink-0">
            {weather.visibilityLabel}
          </span>
        </div>
      </div>

      {/* Recovery Timeline */}
      <div className="notion-forest-panel rounded-xl divide-y divide-[#A7C99C]/12">
        {blocks.map((block) => (
          <button
            key={block.id}
            type="button"
            onClick={() => onToggleBlock(block.id)}
            className="w-full px-4 py-3.5 flex items-start justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              {block.completed ? (
                <span className="mt-0.5 w-4 h-4 rounded bg-[#A7C99C]/25 text-[#A7C99C] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              ) : (
                <Square className="mt-0.5 w-4 h-4 text-[#8BA387] shrink-0" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium ${
                    block.completed ? 'text-[#8BA387] line-through' : 'text-[#F2EFE9]'
                  }`}
                >
                  <span className="font-mono text-xs text-[#A7C99C] mr-2.5 tabular-nums">
                    {block.startTime}
                  </span>
                  {block.title}
                </p>
                <p className="text-xs text-[#9BB496] mt-0.5">{block.note}</p>
              </div>
            </div>
            <div className="text-xs font-mono text-[#C9DFC0] whitespace-nowrap shrink-0 tabular-nums">
              {block.durationMinutes}m · {block.kind}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
