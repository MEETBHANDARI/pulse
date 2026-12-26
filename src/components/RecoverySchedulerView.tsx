import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Circle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { BurnoutAssessment, RecoveryBlock } from '../types/pulse';

interface RecoverySchedulerViewProps {
  assessment: BurnoutAssessment;
  blocks: RecoveryBlock[];
  onToggleBlock: (blockId: string) => void;
  onRegeneratePlan: () => void;
  onAddBlock: (block: Omit<RecoveryBlock, 'id' | 'completed'>) => void;
}

const KIND_TEXT: Record<RecoveryBlock['kind'], string> = {
  focus: 'text-[#5CA2FF]',
  break: 'text-[#6EE7B7]',
  rest: 'text-[#6EE7B7]',
  sleep: 'text-[#B8A9FF]',
};

const KIND_NAME: Record<RecoveryBlock['kind'], string> = {
  focus: 'Focus',
  break: 'Break',
  rest: 'Rest',
  sleep: 'Sleep',
};

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RecoverySchedulerView({
  assessment,
  blocks,
  onToggleBlock,
  onRegeneratePlan,
  onAddBlock,
}: RecoverySchedulerViewProps) {
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    blocks.find((b) => !b.completed)?.id ?? blocks[0]?.id ?? null
  );
  const activeBlock =
    blocks.find((b) => b.id === selectedBlockId) ?? blocks[0] ?? null;

  const [secondsLeft, setSecondsLeft] = useState(
    (activeBlock?.durationMinutes ?? 25) * 60
  );
  const [running, setRunning] = useState(false);

  // Add custom block form
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('16:00');
  const [duration, setDuration] = useState(25);
  const [kind, setKind] = useState<RecoveryBlock['kind']>('break');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (activeBlock && !running) {
      setSecondsLeft(activeBlock.durationMinutes * 60);
    }
  }, [activeBlock?.id, activeBlock?.durationMinutes]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const handleSelectBlock = (block: RecoveryBlock) => {
    setRunning(false);
    setSelectedBlockId(block.id);
    setSecondsLeft(block.durationMinutes * 60);
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Give your block a short title.');
      return;
    }
    setFormError('');
    onAddBlock({
      title: trimmed,
      startTime,
      durationMinutes: Math.max(5, Math.min(180, duration)),
      kind,
      note: 'Custom scheduled block.',
    });
    setTitle('');
  };

  const totalDuration = (activeBlock?.durationMinutes ?? 25) * 60;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / Math.max(1, totalDuration)));
  const circumference = 2 * Math.PI * 66;
  const dashOffset = circumference - progress * circumference;

  const completedCount = blocks.filter((b) => b.completed).length;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Focus / Recovery Timer */}
        <div className="lg:col-span-5 glass-surface rounded-2xl p-6 sm:p-7 flex flex-col items-center text-center gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#8F9DBB]">
              {activeBlock ? `${KIND_NAME[activeBlock.kind]} session` : 'Session timer'}
            </p>
            <h2 className="text-lg font-semibold text-[#F4F7FF] max-w-xs">
              {activeBlock ? activeBlock.title : 'Generate an adaptive plan to start'}
            </h2>
          </div>

          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="6"
              />
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke={
                  activeBlock?.kind === 'sleep'
                    ? '#B8A9FF'
                    : activeBlock?.kind === 'focus'
                      ? '#5CA2FF'
                      : '#6EE7B7'
                }
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.35s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="text-4xl font-semibold text-[#F7F9FF] tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatClock(secondsLeft)}
              </span>
              <span className="text-xs text-[#8492B2] mt-1">
                {running ? 'In progress' : secondsLeft === 0 ? 'Complete' : 'Ready'}
              </span>
            </div>
          </div>

          {activeBlock?.note && (
            <p className="text-xs text-[#9AA8C7] max-w-xs leading-relaxed">
              {activeBlock.note}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={!activeBlock}
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5CA2FF] text-[#071020] text-sm font-semibold hover:bg-[#77B2FF] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? 'Pause' : 'Start timer'}</span>
            </button>
            <button
              type="button"
              disabled={!activeBlock}
              onClick={() => {
                setRunning(false);
                setSecondsLeft((activeBlock?.durationMinutes ?? 25) * 60);
              }}
              aria-label="Reset timer"
              className="p-2.5 rounded-lg border border-white/[0.12] text-[#C7D2EC] hover:bg-white/[0.06] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Adaptive Timeline */}
        <div className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FF]">
                Today&apos;s adaptive recovery plan
              </h2>
              <p className="text-xs text-[#8492B2] mt-0.5 tabular-nums">
                Matched to {assessment.levelLabel.toLowerCase()} · {completedCount}/{blocks.length} completed
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                onRegeneratePlan();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.12] text-xs font-medium text-[#E5ECFA] hover:bg-white/[0.07] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-adapt to risk ({assessment.score})</span>
            </button>
          </div>

          {blocks.length === 0 ? (
            <div className="py-10 text-center space-y-4">
              <p className="text-sm text-[#9AA8C7]">
                No recovery blocks scheduled yet. Generate a plan matched to your current risk score.
              </p>
              <button
                type="button"
                onClick={onRegeneratePlan}
                className="px-4 py-2 rounded-lg bg-[#5CA2FF] text-[#071020] text-sm font-semibold hover:bg-[#77B2FF] cursor-pointer"
              >
                Generate recovery plan
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {blocks.map((block) => {
                const isSelected = activeBlock?.id === block.id;
                return (
                  <div
                    key={block.id}
                    className={`py-3 px-2 -mx-2 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        aria-label={`Mark ${block.title} as ${block.completed ? 'incomplete' : 'complete'}`}
                        onClick={() => onToggleBlock(block.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        {block.completed ? (
                          <span className="w-5 h-5 rounded-md bg-[#6EE7B7]/20 text-[#6EE7B7] flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <Circle className="w-5 h-5 text-[#52607D]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectBlock(block)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p
                          className={`text-sm truncate ${
                            block.completed ? 'text-[#8492B2] line-through' : 'text-[#F1F5FF]'
                          }`}
                        >
                          <span className="font-mono text-xs text-[#8492B2] mr-2.5 tabular-nums">
                            {block.startTime}
                          </span>
                          {block.title}
                        </p>
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs shrink-0">
                      <span className={`font-medium ${KIND_TEXT[block.kind]}`}>
                        {KIND_NAME[block.kind]}
                      </span>
                      <span aria-hidden="true" className="text-[#566482]">·</span>
                      <span className="font-mono text-[#9AA8C7] tabular-nums w-9 text-right">
                        {block.durationMinutes}m
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add custom block */}
          <form
            onSubmit={handleAdd}
            className="pt-5 border-t border-white/[0.08] space-y-3"
          >
            <p className="text-sm font-medium text-[#E5ECFA]">Add custom block</p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label htmlFor="block-title" className="sr-only">Block title</label>
                <input
                  id="block-title"
                  type="text"
                  placeholder="e.g. Evening tea & stretch"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF] placeholder:text-[#667694]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="block-time" className="sr-only">Start time</label>
                <input
                  id="block-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF] font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="block-duration" className="sr-only">Duration minutes</label>
                <input
                  id="block-duration"
                  type="number"
                  min={5}
                  max={180}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF] font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="block-kind" className="sr-only">Block type</label>
                <select
                  id="block-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as RecoveryBlock['kind'])}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF]"
                >
                  <option value="focus">Focus</option>
                  <option value="break">Break</option>
                  <option value="rest">Rest</option>
                  <option value="sleep">Sleep</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-white/[0.1] hover:bg-white/[0.16] text-sm font-medium text-[#F7F9FF] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
            {formError && <p className="text-xs text-[#F87171]">{formError}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
