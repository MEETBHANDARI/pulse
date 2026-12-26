import { useState } from 'react';
import {
  Bell,
  BellOff,
  Droplets,
  Pause,
  Play,
  Settings2,
} from 'lucide-react';
import {
  formatTimeRemainingShort,
  getEffectiveHydrationIntervalMinutes,
  getHydrationStatus,
} from '../../lib/studyExtras';
import type { HydrationIntervalOption, HydrationSettings } from '../../types/planner';

interface HydrationDashboardCardProps {
  hydration: HydrationSettings;
  nowMs: number;
  notificationPermission: NotificationPermission | 'unsupported';
  onDrinkWater: () => void;
  onUpdateSettings: (updates: Partial<HydrationSettings>) => void;
  onTogglePause: () => void;
  onRequestNotificationPermission: () => void;
}

const INTERVAL_PRESETS: Array<{ label: string; value: HydrationIntervalOption }> = [
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '45m', value: 45 },
  { label: '60m', value: 60 },
  { label: '90m', value: 90 },
  { label: 'Custom', value: 'custom' },
];

export function HydrationDashboardCard({
  hydration,
  nowMs,
  notificationPermission,
  onDrinkWater,
  onUpdateSettings,
  onTogglePause,
  onRequestNotificationPermission,
}: HydrationDashboardCardProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const status = getHydrationStatus(hydration, nowMs);
  const goal = Math.max(1, hydration.dailyGoalGlasses);
  const pct = Math.min(100, Math.round((hydration.todayCount / goal) * 100));
  const totalMl = hydration.todayCount * hydration.glassSizeMl;
  const intervalMin = getEffectiveHydrationIntervalMinutes(hydration);

  const statusText =
    status === 'off'
      ? 'Reminders off'
      : status === 'sleep-paused'
        ? `Paused for sleep (${hydration.sleepStartTime}–${hydration.sleepEndTime})`
        : status === 'paused'
          ? `Paused · resumes in ${formatTimeRemainingShort(hydration.pausedUntil, nowMs)}`
          : status === 'outside-hours'
            ? `Active ${hydration.startTime}–${hydration.endTime}`
            : `Next reminder in ${formatTimeRemainingShort(hydration.nextReminderAt, nowMs)}`;

  return (
    <section
      aria-label="Hydration reminder"
      data-testid="hydration-card"
      className="notion-card rounded-xl p-4 space-y-3"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.09em] text-[#C3DDF5]">
            <Droplets className="w-3.5 h-3.5" />
            <span>Hydration</span>
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              data-testid="hydration-intake-value"
              className="text-xl font-semibold text-[#F2EFE9] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {hydration.todayCount} / {goal}
            </span>
            <span className="text-[11px] text-[#9E9B93] tabular-nums">
              glasses ({totalMl} ml)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {hydration.enabled && (
            <button
              type="button"
              aria-label={status === 'paused' ? 'Resume hydration reminders' : 'Pause hydration reminders for 1 hour'}
              title={status === 'paused' ? 'Resume reminders' : 'Pause for 1 hour'}
              onClick={onTogglePause}
              className="p-1.5 rounded-lg bg-[#191919] hover:bg-[#2A2A2A] border border-white/[0.08] text-[#C3DDF5] cursor-pointer"
            >
              {status === 'paused' ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            aria-label="Toggle hydration reminder settings"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className="p-1.5 rounded-lg bg-[#191919] hover:bg-[#2A2A2A] border border-white/[0.08] text-[#B8B4AA] hover:text-white cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
        <div
          style={{ width: `${pct}%` }}
          className="h-full rounded-full bg-[#C3DDF5] transition-all duration-300"
        />
      </div>

      {/* Action Row: Next Reminder + "I've had water" */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <p
          data-testid="hydration-next-label"
          className="text-[11.5px] text-[#B8B4AA] font-mono tabular-nums"
        >
          {statusText}
        </p>

        <button
          type="button"
          onClick={onDrinkWater}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] border border-[#A7C99C]/30 text-xs font-medium text-[#F2EFE9] cursor-pointer whitespace-nowrap"
        >
          <Droplets className="w-3.5 h-3.5 text-[#C3DDF5]" />
          <span>I&apos;ve had water</span>
        </button>
      </div>

      {/* Customisable Settings Drawer */}
      {settingsOpen && (
        <div className="pt-3 mt-1 border-t border-white/[0.08] space-y-3 text-xs">
          {/* Enable ON/OFF */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#EAE6DC] font-medium">Water reminders</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  enabled: !hydration.enabled,
                  pausedUntil: null,
                })
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                hydration.enabled
                  ? 'bg-[#244D36] border-[#A7C99C]/40 text-[#A7C99C]'
                  : 'bg-[#191919] border-white/[0.1] text-[#9E9B93]'
              }`}
            >
              {hydration.enabled ? (
                <>
                  <Bell className="w-3 h-3" />
                  <span>ON</span>
                </>
              ) : (
                <>
                  <BellOff className="w-3 h-3" />
                  <span>OFF</span>
                </>
              )}
            </button>
          </div>

          {/* Interval Presets */}
          <div className="space-y-1.5">
            <p className="text-[11px] text-[#9E9B93]">
              Frequency ({intervalMin} min)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {INTERVAL_PRESETS.map((preset) => {
                const active = hydration.intervalPreset === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        intervalPreset: preset.value,
                        pausedUntil: null,
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-mono border cursor-pointer ${
                      active
                        ? 'bg-[#A7C99C] border-[#A7C99C] text-[#17221B] font-semibold'
                        : 'bg-[#191919] border-white/[0.08] text-[#C8C4BA] hover:bg-[#2A2A2A]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {hydration.intervalPreset === 'custom' && (
              <div className="flex items-center gap-2 pt-1">
                <label htmlFor="custom-water-interval" className="text-[11px] text-[#9E9B93]">
                  Custom minutes:
                </label>
                <input
                  id="custom-water-interval"
                  type="number"
                  min={5}
                  max={240}
                  value={hydration.customIntervalMinutes}
                  onChange={(e) =>
                    onUpdateSettings({
                      customIntervalMinutes: Math.max(
                        5,
                        Math.min(240, Number(e.target.value) || 30)
                      ),
                    })
                  }
                  className="w-20 px-2 py-1 rounded bg-[#191919] border border-white/[0.1] font-mono text-xs text-[#F2EFE9]"
                />
              </div>
            )}
          </div>

          {/* Start / End Times + Daily Goal */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="water-start" className="text-[10.5px] text-[#9E9B93]">
                Start time
              </label>
              <input
                id="water-start"
                type="time"
                value={hydration.startTime}
                onChange={(e) => onUpdateSettings({ startTime: e.target.value })}
                className="w-full px-2 py-1.5 rounded bg-[#191919] border border-white/[0.1] font-mono text-[11px] text-[#F2EFE9]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="water-end" className="text-[10.5px] text-[#9E9B93]">
                End time
              </label>
              <input
                id="water-end"
                type="time"
                value={hydration.endTime}
                onChange={(e) => onUpdateSettings({ endTime: e.target.value })}
                className="w-full px-2 py-1.5 rounded bg-[#191919] border border-white/[0.1] font-mono text-[11px] text-[#F2EFE9]"
              />
            </div>

            <div className="space-y-1 col-span-2 flex items-center justify-between gap-2 pt-0.5">
              <label htmlFor="water-goal" className="text-[11px] text-[#9E9B93]">
                Daily water goal (glasses)
              </label>
              <input
                id="water-goal"
                type="number"
                min={1}
                max={24}
                value={hydration.dailyGoalGlasses}
                onChange={(e) =>
                  onUpdateSettings({
                    dailyGoalGlasses: Math.max(1, Math.min(24, Number(e.target.value) || 8)),
                  })
                }
                className="w-20 px-2 py-1.5 rounded bg-[#191919] border border-white/[0.1] font-mono text-[11px] text-[#F2EFE9]"
              />
            </div>
          </div>

          {/* Sleep Auto-pause */}
          <div className="space-y-2 pt-1">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-[11.5px] text-[#D5D1C8]">
                Auto-pause during sleep hours
              </span>
              <input
                type="checkbox"
                checked={hydration.autoPauseDuringSleep}
                onChange={(e) =>
                  onUpdateSettings({ autoPauseDuringSleep: e.target.checked })
                }
                className="w-4 h-4 accent-[#A7C99C] cursor-pointer"
              />
            </label>

            {hydration.autoPauseDuringSleep && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="water-sleep-start" className="text-[10px] text-[#8E8A82]">
                    Sleep start
                  </label>
                  <input
                    id="water-sleep-start"
                    type="time"
                    value={hydration.sleepStartTime}
                    onChange={(e) => onUpdateSettings({ sleepStartTime: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-[#191919] border border-white/[0.1] font-mono text-[11px] text-[#F2EFE9]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="water-sleep-end" className="text-[10px] text-[#8E8A82]">
                    Wake up
                  </label>
                  <input
                    id="water-sleep-end"
                    type="time"
                    value={hydration.sleepEndTime}
                    onChange={(e) => onUpdateSettings({ sleepEndTime: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-[#191919] border border-white/[0.1] font-mono text-[11px] text-[#F2EFE9]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Background Browser Notifications */}
          {notificationPermission !== 'unsupported' && (
            <div className="pt-1 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#9E9B93]">
                Background alerts:{' '}
                <strong className="text-[#E8E4DA] capitalize">
                  {notificationPermission}
                </strong>
              </span>
              {notificationPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="px-2.5 py-1 rounded bg-[#2A2A2A] hover:bg-[#343434] border border-white/[0.1] text-[11px] text-[#C3DDF5] cursor-pointer"
                >
                  Enable alerts
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
