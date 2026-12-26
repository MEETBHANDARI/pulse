import { useMemo, useState } from 'react';
import { computeSingleDayRisk, simulateBurnout } from '../lib/burnoutEngine';
import type { BurnoutAssessment, DailyLog, MicroHabit } from '../types/pulse';

interface BurnoutEngineViewProps {
  logs: DailyLog[];
  habits: MicroHabit[];
  assessment: BurnoutAssessment;
}

export function BurnoutEngineView({
  logs,
  habits,
  assessment,
}: BurnoutEngineViewProps) {
  const [simStudy, setSimStudy] = useState(7.5);
  const [simSleep, setSimSleep] = useState(7.0);
  const [simBreaks, setSimBreaks] = useState(3);
  const [simHabitPct, setSimHabitPct] = useState(70);
  const [simMood, setSimMood] = useState(3);
  const [simLateNight, setSimLateNight] = useState(false);

  const sim = useMemo(
    () =>
      simulateBurnout({
        studyHours: simStudy,
        sleepHours: simSleep,
        breaksTaken: simBreaks,
        habitCompletionPct: simHabitPct,
        moodScore: simMood,
        lateNightStudy: simLateNight,
      }),
    [simStudy, simSleep, simBreaks, simHabitPct, simMood, simLateNight]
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

  const statusTextClass = (status: 'healthy' | 'watch' | 'strain') =>
    status === 'healthy'
      ? 'text-[#6EE7B7]'
      : status === 'watch'
        ? 'text-[#FBBF24]'
        : 'text-[#F87171]';

  const statusBarClass = (status: 'healthy' | 'watch' | 'strain') =>
    status === 'healthy'
      ? 'bg-[#6EE7B7]'
      : status === 'watch'
        ? 'bg-[#FBBF24]'
        : 'bg-[#F87171]';

  const statusLabel = (status: 'healthy' | 'watch' | 'strain') =>
    status === 'healthy' ? 'Balanced' : status === 'watch' ? 'Watch' : 'Strain';

  const riskBadgeColor = (level: BurnoutAssessment['level']) =>
    level === 'low'
      ? 'text-[#6EE7B7]'
      : level === 'moderate'
        ? 'text-[#B8A9FF]'
        : level === 'elevated'
          ? 'text-[#FBBF24]'
          : 'text-[#F87171]';

  // SVG chart geometry
  const chartW = 560;
  const chartH = 180;
  const padX = 28;
  const padY = 20;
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
    <div className="space-y-8">
      {/* Header summary */}
      <div className="glass-surface rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#8F9DBB]">
            Recency-weighted burnout risk score
          </p>
          <div className="flex flex-wrap items-baseline gap-3">
            <span
              className="text-5xl font-semibold text-[#F7F9FF] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {assessment.score}
            </span>
            <span className="text-sm text-[#7D8CAA]">/ 100</span>
            <span className={`text-sm font-medium ${riskBadgeColor(assessment.level)}`}>
              {assessment.levelLabel}
            </span>
          </div>
          <p className="text-sm text-[#A8B4CF] leading-relaxed">
            {assessment.headline} {assessment.guidance}
          </p>
        </div>

        <div className="flex flex-wrap gap-6 lg:border-l lg:border-white/[0.08] lg:pl-8 text-sm">
          <div>
            <p className="text-xs text-[#8492B2]">Study share</p>
            <p className="font-mono text-xl text-[#5CA2FF] tabular-nums mt-0.5">
              {assessment.balance.study}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8492B2]">Sleep share</p>
            <p className="font-mono text-xl text-[#B8A9FF] tabular-nums mt-0.5">
              {assessment.balance.sleep}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8492B2]">Recovery</p>
            <p className="font-mono text-xl text-[#6EE7B7] tabular-nums mt-0.5">
              {assessment.balance.recovery}%
            </p>
          </div>
        </div>
      </div>

      {/* Factor Breakdown + Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-surface rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#F4F7FF]">
              Transparent score breakdown
            </h2>
            <p className="text-xs text-[#8492B2] mt-0.5">
              Exact point contribution out of 100 total risk points
            </p>
          </div>

          <div className="space-y-4">
            {assessment.factors.map((factor) => {
              const pct = Math.min(100, Math.round((factor.rawContribution / factor.maxPoints) * 100));
              return (
                <div key={factor.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[#ECF1FF]">{factor.label}</span>
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span className={statusTextClass(factor.status)}>
                        {statusLabel(factor.status)}
                      </span>
                      <span className="text-[#566482]">·</span>
                      <span className="font-mono text-[#C7D2EC]">
                        {factor.rawContribution.toFixed(1)} / {factor.maxPoints}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${statusBarClass(factor.status)}`}
                    />
                  </div>
                  <p className="text-xs text-[#8492B2]">{factor.summary}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 glass-surface rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#F4F7FF]">
              7-day risk trajectory
            </h2>
            <p className="text-xs text-[#8492B2] mt-0.5">
              Daily burnout score calculated from logged inputs
            </p>
          </div>

          {trendPoints.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#8F9DBB]">
              Log at least one day in Habit Tracker to plot your risk trajectory.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH + 26}`}
                className="w-full h-auto min-w-[300px]"
                role="img"
                aria-label="7-day burnout risk line chart"
              >
                {/* Threshold lines */}
                {[28, 52, 74].map((t) => {
                  const y = padY + innerH - (t / 100) * innerH;
                  return (
                    <g key={t}>
                      <line
                        x1={padX}
                        x2={chartW - padX}
                        y1={y}
                        y2={y}
                        stroke="rgba(255,255,255,0.08)"
                        strokeDasharray="4 5"
                      />
                      <text
                        x={4}
                        y={y + 4}
                        fontSize="10"
                        fill="#6F7E9D"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {t}
                      </text>
                    </g>
                  );
                })}

                {trendPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#5CA2FF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polyline}
                  />
                )}

                {trendPoints.map((pt, idx) => {
                  const x =
                    trendPoints.length === 1
                      ? chartW / 2
                      : padX + (idx / (trendPoints.length - 1)) * innerW;
                  const y = padY + innerH - (pt.risk / 100) * innerH;
                  return (
                    <g key={pt.date}>
                      <circle cx={x} cy={y} r="4.5" fill="#0B1020" stroke="#B8A9FF" strokeWidth="2.2" />
                      <text
                        x={x}
                        y={y - 11}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#E5ECFA"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.risk}
                      </text>
                      <text
                        x={x}
                        y={chartH + 14}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#8492B2"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#8492B2]">
            <span>0–28 Low risk</span>
            <span>29–52 Moderate load</span>
            <span>53–74 Elevated risk</span>
            <span>75+ High risk</span>
          </div>
        </div>
      </div>

      {/* What-If Simulator */}
      <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#F4F7FF]">
              What-if scenario simulator
            </h2>
            <p className="text-xs text-[#8492B2] mt-0.5">
              Test how an extra hour of sleep or fewer late nights change your risk score
            </p>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs text-[#8492B2]">Projected risk</span>
            <span
              className="text-2xl font-semibold text-[#F7F9FF] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {sim.score}
            </span>
            <span className={`text-xs font-medium ${riskBadgeColor(sim.level)}`}>
              {sim.levelLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <label htmlFor="eng-study" className="text-[#C7D2EC]">Study hours</label>
              <span className="font-mono text-[#5CA2FF] tabular-nums">{simStudy.toFixed(1)}h</span>
            </div>
            <input
              id="eng-study"
              type="range"
              min={1}
              max={13}
              step={0.5}
              value={simStudy}
              onChange={(e) => setSimStudy(Number(e.target.value))}
              className="w-full pulse-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <label htmlFor="eng-sleep" className="text-[#C7D2EC]">Sleep hours</label>
              <span className="font-mono text-[#B8A9FF] tabular-nums">{simSleep.toFixed(1)}h</span>
            </div>
            <input
              id="eng-sleep"
              type="range"
              min={3.5}
              max={9.5}
              step={0.2}
              value={simSleep}
              onChange={(e) => setSimSleep(Number(e.target.value))}
              className="w-full pulse-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <label htmlFor="eng-breaks" className="text-[#C7D2EC]">Breaks taken</label>
              <span className="font-mono text-[#6EE7B7] tabular-nums">{simBreaks}</span>
            </div>
            <input
              id="eng-breaks"
              type="range"
              min={0}
              max={7}
              step={1}
              value={simBreaks}
              onChange={(e) => setSimBreaks(Number(e.target.value))}
              className="w-full pulse-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <label htmlFor="eng-habits" className="text-[#C7D2EC]">Habit completion</label>
              <span className="font-mono text-[#6EE7B7] tabular-nums">{simHabitPct}%</span>
            </div>
            <input
              id="eng-habits"
              type="range"
              min={0}
              max={100}
              step={10}
              value={simHabitPct}
              onChange={(e) => setSimHabitPct(Number(e.target.value))}
              className="w-full pulse-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <label htmlFor="eng-mood" className="text-[#C7D2EC]">Mood rating</label>
              <span className="font-mono text-[#F4F7FF] tabular-nums">{simMood} / 5</span>
            </div>
            <input
              id="eng-mood"
              type="range"
              min={1}
              max={5}
              step={1}
              value={simMood}
              onChange={(e) => setSimMood(Number(e.target.value))}
              className="w-full pulse-slider"
            />
          </div>

          <label className="flex items-center justify-between gap-3 pt-4 cursor-pointer">
            <span className="text-sm text-[#C7D2EC]">Late-night study session</span>
            <input
              type="checkbox"
              checked={simLateNight}
              onChange={(e) => setSimLateNight(e.target.checked)}
              className="w-4 h-4 accent-[#5CA2FF]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
