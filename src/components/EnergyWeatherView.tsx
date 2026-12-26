import { useMemo, useState } from 'react';
import { CloudLightning, CloudRain, CloudSun, Sun } from 'lucide-react';
import {
  computeSingleDayRisk,
  getWeatherReport,
  scoreToWeatherCondition,
} from '../lib/burnoutEngine';
import type {
  BurnoutAssessment,
  DailyLog,
  MicroHabit,
  WeatherCondition,
  WeatherReport,
} from '../types/pulse';
import { WeatherCanvas } from './WeatherCanvas';

interface EnergyWeatherViewProps {
  logs: DailyLog[];
  habits: MicroHabit[];
  assessment: BurnoutAssessment;
  currentWeather: WeatherReport;
}

const WEATHER_STATES: Array<{
  id: WeatherCondition;
  label: string;
  score: number;
  icon: typeof Sun;
}> = [
  { id: 'clear', label: 'Clear Sky', score: 18, icon: Sun },
  { id: 'partly-cloudy', label: 'Partly Cloudy', score: 42, icon: CloudSun },
  { id: 'overcast', label: 'Overcast Front', score: 64, icon: CloudRain },
  { id: 'storm', label: 'Storm Warning', score: 86, icon: CloudLightning },
];

export function EnergyWeatherView({
  logs,
  habits,
  assessment,
  currentWeather,
}: EnergyWeatherViewProps) {
  const [previewOverride, setPreviewOverride] = useState<WeatherCondition | null>(null);

  const displayedReport = useMemo(() => {
    if (!previewOverride) return currentWeather;
    const match = WEATHER_STATES.find((w) => w.id === previewOverride);
    return getWeatherReport(match ? match.score : assessment.score);
  }, [previewOverride, currentWeather, assessment.score]);

  const weeklyWeather = useMemo(
    () =>
      logs.slice(-7).map((entry) => {
        const score = computeSingleDayRisk(entry, habits.length);
        const condition = scoreToWeatherCondition(score);
        const report = getWeatherReport(score);
        return {
          date: entry.date,
          label: entry.label,
          score,
          condition,
          title: report.title,
        };
      }),
    [logs, habits.length]
  );

  const iconFor = (condition: WeatherCondition) => {
    if (condition === 'clear') return Sun;
    if (condition === 'partly-cloudy') return CloudSun;
    if (condition === 'overcast') return CloudRain;
    return CloudLightning;
  };

  return (
    <div className="space-y-8">
      {/* Main Interactive Atmospheric Canvas */}
      <div className="relative rounded-3xl overflow-hidden border border-white/[0.1] min-h-[380px] sm:min-h-[430px] flex flex-col justify-between">
        <div className="absolute inset-0">
          <WeatherCanvas condition={displayedReport.condition} />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1020]/95 via-[#0B1020]/30 to-[#0B1020]/25" />

        <div className="relative p-6 sm:p-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#D5DFF5]">
            {previewOverride
              ? 'Previewing weather state'
              : `Live reading from your ${logs.length > 0 ? 'logged balance' : 'baseline'}`}
          </p>
          {previewOverride && (
            <button
              type="button"
              onClick={() => setPreviewOverride(null)}
              className="text-xs font-medium text-[#6EE7B7] hover:text-white cursor-pointer"
            >
              Return to live forecast
            </button>
          )}
        </div>

        <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[#B8A9FF]">
              {displayedReport.subtitle}
            </p>
            <h2
              className="text-3xl sm:text-5xl font-semibold tracking-[-0.025em] text-[#F7F9FF]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {displayedReport.title}
            </h2>
            <p className="text-sm sm:text-base text-[#D0DAF0] leading-relaxed">
              {displayedReport.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm shrink-0">
            <div>
              <p className="text-xs text-[#9AA8C7]">Cognitive breeze</p>
              <p className="font-medium text-[#F4F7FF] mt-0.5">{displayedReport.windLabel}</p>
            </div>
            <div>
              <p className="text-xs text-[#9AA8C7]">Focus visibility</p>
              <p className="font-medium text-[#F4F7FF] mt-0.5">{displayedReport.visibilityLabel}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Preview all weather conditions */}
      <div className="space-y-3">
        <p className="text-xs font-medium text-[#8492B2]">
          Explore all Energy Weather conditions
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {WEATHER_STATES.map((state) => {
            const Icon = state.icon;
            const active = displayedReport.condition === state.id;
            return (
              <button
                key={state.id}
                type="button"
                onClick={() => setPreviewOverride(state.id)}
                className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/[0.09] border-white/[0.2] text-[#F7F9FF]'
                    : 'bg-white/[0.02] border-white/[0.07] text-[#9AA8C7] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{state.label}</p>
                  <p className="text-[11px] text-[#7D8CAA] font-mono tabular-nums">
                    Risk ~{state.score}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Guidance & 7-Day Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-[#F4F7FF]">
            Action for these conditions
          </h3>
          <p className="text-sm text-[#A8B4CF] leading-relaxed">
            {displayedReport.recommendedAction}
          </p>
          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#9AA8C7]">
            <span>Study / Sleep / Recovery</span>
            <span className="font-mono text-[#E5ECFA] tabular-nums">
              {assessment.balance.study}% / {assessment.balance.sleep}% / {assessment.balance.recovery}%
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#F4F7FF]">
            7-day atmospheric log
          </h3>
          {weeklyWeather.length === 0 ? (
            <p className="text-sm text-[#8F9DBB] py-4">
              Log your first day in Habit Tracker to see daily weather history.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
              {weeklyWeather.map((day) => {
                const Icon = iconFor(day.condition);
                return (
                  <div
                    key={day.date}
                    className="py-3 px-2 rounded-xl bg-white/[0.03] border border-white/[0.06] flex flex-col items-center text-center gap-2"
                  >
                    <span className="text-[11px] font-mono text-[#8F9DBB]">
                      {day.label}
                    </span>
                    <Icon className="w-5 h-5 text-[#B8A9FF]" />
                    <span className="text-xs font-mono text-[#F1F5FF] tabular-nums">
                      {day.score}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
