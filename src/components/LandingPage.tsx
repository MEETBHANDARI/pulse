import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CloudLightning,
  CloudRain,
  CloudSun,
  Menu,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { getWeatherReport, simulateBurnout } from '../lib/burnoutEngine';
import type { WeatherCondition, WorkspaceTab } from '../types/pulse';
import { HeroEnergyCanvas, type EnergyFocusMode } from './HeroEnergyCanvas';
import { PulseLogo } from './PulseLogo';
import { WeatherCanvas } from './WeatherCanvas';

interface LandingPageProps {
  onStartJourney: () => void;
  onExploreDemo: () => void;
  onOpenTab: (tab: WorkspaceTab) => void;
}

const FOCUS_MODES: Array<{
  id: EnergyFocusMode;
  label: string;
  dotColor: string;
  note: string;
}> = [
  {
    id: 'balanced',
    label: 'Balanced',
    dotColor: 'bg-[#B8A9FF]',
    note: 'Study, sleep, and recovery moving in harmony.',
  },
  {
    id: 'study',
    label: 'Study',
    dotColor: 'bg-[#5CA2FF]',
    note: 'Deep analytical focus cycles capped before fatigue hits.',
  },
  {
    id: 'sleep',
    label: 'Sleep',
    dotColor: 'bg-[#B8A9FF]',
    note: 'Evening wind-down protecting memory consolidation.',
  },
  {
    id: 'recovery',
    label: 'Recovery',
    dotColor: 'bg-[#6EE7B7]',
    note: 'Daylight walks, hydration, and deliberate micro-breaks.',
  },
];

const WEATHER_OPTIONS: Array<{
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

type SchedulePreset = 'balanced' | 'exam' | 'recovery';

const SCHEDULE_PRESETS: Record<
  SchedulePreset,
  {
    label: string;
    ratio: string;
    summary: string;
    blocks: Array<{ time: string; title: string; duration: string; kind: 'focus' | 'break' | 'rest' | 'sleep' }>;
  }
> = {
  balanced: {
    label: 'Steady Week',
    ratio: '60 / 12',
    summary: 'Deep focus sprints paired with short visual and movement resets.',
    blocks: [
      { time: '09:00', title: 'Deep study — primary subject', duration: '60m', kind: 'focus' },
      { time: '10:00', title: 'Hydration & screen-free break', duration: '12m', kind: 'break' },
      { time: '10:15', title: 'Active recall problem sets', duration: '55m', kind: 'focus' },
      { time: '14:30', title: 'Daylight reset walk', duration: '20m', kind: 'rest' },
      { time: '22:45', title: 'Digital sunset wind-down', duration: '30m', kind: 'sleep' },
    ],
  },
  exam: {
    label: 'Exam Sprint',
    ratio: '45 / 15',
    summary: 'Shorter high-retention blocks prevent mid-day crash during intense weeks.',
    blocks: [
      { time: '08:30', title: 'Timed mock review block', duration: '45m', kind: 'focus' },
      { time: '09:15', title: 'Breathing & stretch reset', duration: '15m', kind: 'break' },
      { time: '09:30', title: 'Weak-topic targeted drills', duration: '45m', kind: 'focus' },
      { time: '15:00', title: '20-minute non-sleep deep rest', duration: '20m', kind: 'rest' },
      { time: '22:15', title: 'Hard cutoff for 8h sleep', duration: '40m', kind: 'sleep' },
    ],
  },
  recovery: {
    label: 'Recovery Day',
    ratio: '35 / 25',
    summary: 'Maintains your streak gently while clearing accumulated sleep debt.',
    blocks: [
      { time: '10:00', title: 'Light concept synthesis', duration: '35m', kind: 'focus' },
      { time: '10:35', title: 'Outdoor walk & hydration', duration: '25m', kind: 'rest' },
      { time: '11:15', title: 'Tomorrow priority planning', duration: '25m', kind: 'focus' },
      { time: '14:00', title: 'Unplugged afternoon rest', duration: '30m', kind: 'rest' },
      { time: '22:00', title: 'Early sleep window target', duration: '45m', kind: 'sleep' },
    ],
  },
};

const KIND_COLOR: Record<'focus' | 'break' | 'rest' | 'sleep', string> = {
  focus: 'text-[#5CA2FF]',
  break: 'text-[#6EE7B7]',
  rest: 'text-[#6EE7B7]',
  sleep: 'text-[#B8A9FF]',
};

const KIND_LABEL: Record<'focus' | 'break' | 'rest' | 'sleep', string> = {
  focus: 'Focus',
  break: 'Break',
  rest: 'Rest',
  sleep: 'Sleep',
};

export function LandingPage({
  onStartJourney,
  onExploreDemo,
  onOpenTab,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroMode, setHeroMode] = useState<EnergyFocusMode>('balanced');

  // Interactive Burnout Risk preview controls
  const [simStudy, setSimStudy] = useState(7.0);
  const [simSleep, setSimSleep] = useState(6.6);
  const [simBreaks, setSimBreaks] = useState(3);

  const simResult = useMemo(
    () =>
      simulateBurnout({
        studyHours: simStudy,
        sleepHours: simSleep,
        breaksTaken: simBreaks,
        habitCompletionPct: simBreaks >= 4 ? 85 : 55,
        moodScore: simSleep >= 7.5 ? 4 : 3,
        lateNightStudy: simStudy >= 8.5,
      }),
    [simStudy, simSleep, simBreaks]
  );

  // Interactive Adaptive Recovery preview
  const [schedulePreset, setSchedulePreset] = useState<SchedulePreset>('balanced');
  const activeSchedule = SCHEDULE_PRESETS[schedulePreset];

  // Interactive Energy Weather preview
  const [weatherPreview, setWeatherPreview] = useState<WeatherCondition>('clear');
  const weatherOption =
    WEATHER_OPTIONS.find((w) => w.id === weatherPreview) ?? WEATHER_OPTIONS[0];
  const weatherReport = useMemo(
    () => getWeatherReport(weatherOption.score),
    [weatherOption.score]
  );

  const riskAccentClass =
    simResult.level === 'low'
      ? 'text-[#6EE7B7]'
      : simResult.level === 'moderate'
        ? 'text-[#B8A9FF]'
        : simResult.level === 'elevated'
          ? 'text-[#FBBF24]'
          : 'text-[#F87171]';

  const riskStrokeColor =
    simResult.level === 'low'
      ? '#6EE7B7'
      : simResult.level === 'moderate'
        ? '#B8A9FF'
        : simResult.level === 'elevated'
          ? '#FBBF24'
          : '#F87171';

  const ringCircumference = 2 * Math.PI * 52;
  const ringOffset = ringCircumference - (simResult.score / 100) * ringCircumference;

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F1F5FF] flex flex-col">
      {/* Top Navigation — strict 3-zone contract */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 focus-visible:rounded-md"
            aria-label="PULSE home"
          >
            <PulseLogo />
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#A9B4D0]"
          >
            <a
              href="#features"
              className="hover:text-[#F4F7FF] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#F4F7FF] transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <button
              type="button"
              onClick={onExploreDemo}
              className="hover:text-[#F4F7FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Live demo
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartJourney}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#5CA2FF] text-[#081020] hover:bg-[#77B2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get started
            </button>
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#C7D2EC] hover:bg-white/5 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[#0B1020]/95 px-6 py-4 flex flex-col gap-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-sm font-medium text-[#C7D2EC] hover:text-white"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-sm font-medium text-[#C7D2EC] hover:text-white"
            >
              How it works
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onExploreDemo();
              }}
              className="py-2 text-left text-sm font-medium text-[#C7D2EC] hover:text-white cursor-pointer"
            >
              Live demo
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-white/[0.06] lg:min-h-[calc(100vh-4rem)] lg:flex lg:items-center">
          {/* Subtle restrained atmospheric backdrops */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 right-0 w-[680px] h-[680px] rounded-full bg-[#5CA2FF]/[0.07] blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-40 -left-40 w-[460px] h-[460px] rounded-full bg-[#B8A9FF]/[0.06] blur-[110px]"
          />

          <div className="max-w-[1200px] w-full mx-auto px-6 py-12 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-6 space-y-7">
                <p className="animate-fade-up text-[11px] font-medium tracking-[0.16em] uppercase text-[#B8A9FF]">
                  Your personal study wellness companion
                </p>

                <h1
                  className="animate-fade-up-delay-1 text-[clamp(2.45rem,4.6vw,3.9rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[#F7F9FF]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Your ambition deserves a recovery plan.
                </h1>

                <p className="animate-fade-up-delay-2 text-[17px] leading-[1.65] text-[#A8B4CF] max-w-[54ch]">
                  Track your study habits, understand your energy, and discover when
                  it&apos;s time to recover. Productivity should never come at the cost
                  of your well-being.
                </p>

                <div className="animate-fade-up-delay-2 flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={onStartJourney}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#5CA2FF] text-[#071020] text-[15px] font-semibold hover:bg-[#77B2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Start my journey
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/[0.14] bg-white/[0.03] text-[#F1F5FF] text-[15px] font-medium hover:bg-white/[0.07] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 text-[#B8A9FF]" />
                    Explore demo
                  </button>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#8492B2]">
                  <span>No account needed</span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span>Runs privately in your browser</span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span>Built for student streaks</span>
                </div>
              </div>

              {/* Right Interactive Energy Visualization */}
              <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0D1326]/70">
                  <HeroEnergyCanvas focusMode={heroMode} />

                  {/* Subtle unboxed corner legend */}
                  <div className="pointer-events-none absolute top-4 left-5 flex items-center gap-4 text-[12px] text-[#A9B4D0]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-0.5 rounded-full bg-[#5CA2FF]" />
                      Study
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-0.5 rounded-full bg-[#B8A9FF]" />
                      Sleep
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-0.5 rounded-full bg-[#6EE7B7]" />
                      Recovery
                    </span>
                  </div>

                  <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between gap-4 text-[12px] text-[#9AA8C7]">
                    <span>
                      {FOCUS_MODES.find((m) => m.id === heroMode)?.note}
                    </span>
                  </div>
                </div>

                {/* Interactive energy mode selector */}
                <div
                  role="tablist"
                  aria-label="Inspect energy balance dimension"
                  className="flex flex-wrap items-center justify-between gap-2 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08]"
                >
                  {FOCUS_MODES.map((mode) => {
                    const active = heroMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setHeroMode(mode.id)}
                        className={`flex-1 min-w-[78px] px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white/[0.1] text-[#F7F9FF]'
                            : 'text-[#8F9DBB] hover:text-[#E2E8F8]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Sections */}
        <section id="features" className="max-w-[1200px] mx-auto px-6 py-20 lg:py-28 space-y-24 lg:space-y-32">
          {/* Section intro */}
          <div className="max-w-[640px] space-y-4">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#5CA2FF]">
              Designed for sustainable focus
            </p>
            <h2
              className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-[#F4F7FF]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Three quiet systems that keep high ambition steady.
            </h2>
          </div>

          {/* Feature 1: Burnout Risk Intelligence */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-mono text-[#94A3C4] tabular-nums">01</p>
              <h3
                className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4F7FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Burnout Risk Intelligence
              </h3>
              <p className="text-[16px] leading-[1.65] text-[#A8B4CF]">
                Understand your study patterns through a transparent risk score. Every
                point traces directly back to sleep debt, cognitive load, recovery
                breaks, and micro-habit consistency—never a black box.
              </p>
              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-4 text-sm">
                <span className="text-[#8F9DBB]">Try adjusting today&apos;s inputs on the right</span>
                <button
                  type="button"
                  onClick={() => onOpenTab('burnout')}
                  className="inline-flex items-center gap-1.5 text-[#5CA2FF] hover:text-[#86BCFF] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open engine
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 glass-surface rounded-2xl p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-center">
                {/* Gauge */}
                <div className="sm:col-span-5 flex flex-col items-center justify-center py-2">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="7"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke={riskStrokeColor}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        style={{ transition: 'stroke-dashoffset 280ms cubic-bezier(0.16, 1, 0.3, 1), stroke 220ms ease' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        className="text-4xl font-semibold text-[#F7F9FF] tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {simResult.score}
                      </span>
                      <span className="text-[11px] text-[#8F9DBB] mt-0.5">of 100 risk</span>
                    </div>
                  </div>
                  <p className={`mt-3 text-sm font-medium ${riskAccentClass}`}>
                    {simResult.levelLabel}
                  </p>
                </div>

                {/* Live sliders */}
                <div className="sm:col-span-7 space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="landing-sim-study" className="text-[#C7D2EC]">
                        Study hours
                      </label>
                      <span className="font-mono text-[#5CA2FF] tabular-nums">
                        {simStudy.toFixed(1)}h
                      </span>
                    </div>
                    <input
                      id="landing-sim-study"
                      type="range"
                      min={2}
                      max={12}
                      step={0.5}
                      value={simStudy}
                      onChange={(e) => setSimStudy(Number(e.target.value))}
                      className="w-full pulse-slider"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="landing-sim-sleep" className="text-[#C7D2EC]">
                        Sleep hours
                      </label>
                      <span className="font-mono text-[#B8A9FF] tabular-nums">
                        {simSleep.toFixed(1)}h
                      </span>
                    </div>
                    <input
                      id="landing-sim-sleep"
                      type="range"
                      min={4}
                      max={9.5}
                      step={0.2}
                      value={simSleep}
                      onChange={(e) => setSimSleep(Number(e.target.value))}
                      className="w-full pulse-slider"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="landing-sim-breaks" className="text-[#C7D2EC]">
                        Structured breaks
                      </label>
                      <span className="font-mono text-[#6EE7B7] tabular-nums">
                        {simBreaks} taken
                      </span>
                    </div>
                    <input
                      id="landing-sim-breaks"
                      type="range"
                      min={0}
                      max={6}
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

          {/* Feature 2: Adaptive Recovery */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1 glass-surface rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.08]">
                  {(Object.keys(SCHEDULE_PRESETS) as SchedulePreset[]).map((key) => {
                    const active = schedulePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSchedulePreset(key)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white/[0.12] text-white'
                            : 'text-[#8F9DBB] hover:text-[#E2E8F8]'
                        }`}
                      >
                        {SCHEDULE_PRESETS[key].label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-mono text-[#A9B4D0] tabular-nums">
                  Cadence {activeSchedule.ratio} min
                </span>
              </div>

              <p className="text-sm text-[#A8B4CF]">{activeSchedule.summary}</p>

              <div className="divide-y divide-white/[0.06]">
                {activeSchedule.blocks.map((block) => (
                  <div
                    key={`${schedulePreset}-${block.time}`}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-xs text-[#8492B2] tabular-nums w-12 shrink-0">
                        {block.time}
                      </span>
                      <span className="text-sm text-[#ECF1FF] truncate">{block.title}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className={`font-medium ${KIND_COLOR[block.kind]}`}>
                        {KIND_LABEL[block.kind]}
                      </span>
                      <span aria-hidden="true" className="text-[#566482]">·</span>
                      <span className="font-mono text-[#9AA8C7] tabular-nums w-9 text-right">
                        {block.duration}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2 space-y-5">
              <p className="text-xs font-mono text-[#94A3C4] tabular-nums">02</p>
              <h3
                className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4F7FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Adaptive Recovery
              </h3>
              <p className="text-[16px] leading-[1.65] text-[#A8B4CF]">
                Get personalized focus and break recommendations based on your habits.
                When sleep dips or deadlines pile up, PULSE reshapes your rhythm so
                your study streak survives without draining you.
              </p>
              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-4 text-sm">
                <span className="text-[#8F9DBB]">Includes a live focus &amp; reset timer</span>
                <button
                  type="button"
                  onClick={() => onOpenTab('recovery')}
                  className="inline-flex items-center gap-1.5 text-[#6EE7B7] hover:text-[#96F2CE] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open scheduler
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Feature 3: Energy Weather */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-mono text-[#94A3C4] tabular-nums">03</p>
              <h3
                className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4F7FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Energy Weather
              </h3>
              <p className="text-[16px] leading-[1.65] text-[#A8B4CF]">
                See your study and recovery balance represented through an interactive
                animated weather system. One glance tells you whether to push into deep
                work or shelter for restoration.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-2">
                {WEATHER_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = weatherPreview === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWeatherPreview(opt.id)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-left text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/[0.09] border-white/[0.2] text-[#F7F9FF]'
                          : 'bg-white/[0.02] border-white/[0.07] text-[#9AA8C7] hover:text-[#E5ECFA] hover:bg-white/[0.05]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-[340px] sm:h-[380px] rounded-2xl overflow-hidden border border-white/[0.09]">
                <WeatherCanvas condition={weatherPreview} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1020]/90 via-[#0B1020]/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-md">
                    <p className="text-xs font-medium text-[#B8A9FF]">
                      {weatherReport.subtitle}
                    </p>
                    <h4
                      className="text-2xl font-semibold text-[#F7F9FF]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {weatherReport.title}
                    </h4>
                    <p className="text-sm text-[#C7D2EC] leading-relaxed">
                      {weatherReport.recommendedAction}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTab('weather')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F4F7FF] hover:text-[#6EE7B7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Full forecast
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — 3 simple steps */}
        <section
          id="how-it-works"
          className="border-t border-white/[0.07] bg-[#090E1C]"
        >
          <div className="max-w-[1200px] mx-auto px-6 py-20 lg:py-24 space-y-14">
            <div className="max-w-[580px] space-y-3">
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#6EE7B7]">
                How PULSE works
              </p>
              <h2
                className="text-[clamp(1.8rem,3vw,2.5rem)] font-semibold tracking-[-0.025em] text-[#F4F7FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Three steps from constant strain to steady momentum.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
              <div className="pt-6 border-t border-white/[0.12] space-y-3">
                <span className="font-mono text-xs text-[#5CA2FF] tabular-nums">
                  Step 01
                </span>
                <h3
                  className="text-xl font-semibold text-[#F4F7FF]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Track your habits
                </h3>
                <p className="text-[15px] leading-[1.65] text-[#9AA8C7]">
                  Log study hours, sleep duration, breaks, and tiny daily anchors in
                  under twenty seconds. Stored directly in your browser.
                </p>
              </div>

              <div className="pt-6 border-t border-white/[0.12] space-y-3">
                <span className="font-mono text-xs text-[#B8A9FF] tabular-nums">
                  Step 02
                </span>
                <h3
                  className="text-xl font-semibold text-[#F4F7FF]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Understand your patterns
                </h3>
                <p className="text-[15px] leading-[1.65] text-[#9AA8C7]">
                  Watch your transparent burnout score and Energy Weather shift as
                  recency-weighted trends reveal hidden recovery debt early.
                </p>
              </div>

              <div className="pt-6 border-t border-white/[0.12] space-y-3">
                <span className="font-mono text-xs text-[#6EE7B7] tabular-nums">
                  Step 03
                </span>
                <h3
                  className="text-xl font-semibold text-[#F4F7FF]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Recover intelligently
                </h3>
                <p className="text-[15px] leading-[1.65] text-[#9AA8C7]">
                  Follow adaptive focus and break blocks matched to your current state,
                  keeping your study streak sustainable week after week.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="max-w-[1200px] mx-auto px-6 py-20 lg:py-28">
          <div className="glass-surface-strong rounded-3xl px-8 py-14 sm:px-14 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-[#6EE7B7]/[0.08] blur-[90px]"
            />
            <div className="space-y-4 max-w-[560px] relative">
              <h2
                className="text-[clamp(1.85rem,3.2vw,2.7rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-[#F7F9FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Keep the streak. Lose the burnout.
              </h2>
              <p className="text-[16px] leading-[1.6] text-[#A8B4CF]">
                Open PULSE instantly with zero sign-up. Start from a clean log or
                explore a full week of sample study patterns.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0 relative">
              <button
                type="button"
                onClick={onStartJourney}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#5CA2FF] text-[#071020] text-[15px] font-semibold hover:bg-[#77B2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start my journey
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/[0.15] bg-white/[0.04] text-[#F4F7FF] text-[15px] font-medium hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore demo
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.07] py-10">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#7E8DAB]">
          <PulseLogo />
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-[#D5DFF5] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#D5DFF5] transition-colors">
              How it works
            </a>
            <button
              type="button"
              onClick={onExploreDemo}
              className="hover:text-[#D5DFF5] transition-colors cursor-pointer"
            >
              Demo workspace
            </button>
          </div>
          <p className="text-xs text-[#6F7E9D]">Local-first student wellness · 2026</p>
        </div>
      </footer>
    </div>
  );
}
