import {
  BookOpen,
  Brain,
  Coffee,
  Droplets,
  Dumbbell,
  Leaf,
  Minus,
  Moon,
  PenTool,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CounterHabit, HabitIconName, PastelTone } from '../../types/planner';

interface PastelHabitCardProps {
  habit: CounterHabit;
  onIncrement: (id: string) => void;
  onDecrement: (id: string) => void;
  onDelete?: (id: string) => void;
  showDelete?: boolean;
}

const TONE_STYLES: Record<
  PastelTone,
  { bg: string; barTrack: string; barFill: string; iconBg: string; border: string }
> = {
  sage: {
    bg: 'bg-[#CFE3C6]',
    barTrack: 'bg-[#1D2D20]/15',
    barFill: 'bg-[#244D36]',
    iconBg: 'bg-[#244D36]/12 text-[#1D3E2B]',
    border: 'border-[#B6CFA9]',
  },
  lavender: {
    bg: 'bg-[#D9D0F5]',
    barTrack: 'bg-[#2B2344]/15',
    barFill: 'bg-[#5A4798]',
    iconBg: 'bg-[#5A4798]/12 text-[#403172]',
    border: 'border-[#C5BAE8]',
  },
  blue: {
    bg: 'bg-[#C7DFF5]',
    barTrack: 'bg-[#1B334D]/15',
    barFill: 'bg-[#2A5E8F]',
    iconBg: 'bg-[#2A5E8F]/12 text-[#1F4A73]',
    border: 'border-[#B1CEEA]',
  },
  amber: {
    bg: 'bg-[#F3E1B4]',
    barTrack: 'bg-[#4B3A14]/15',
    barFill: 'bg-[#9C7019]',
    iconBg: 'bg-[#9C7019]/12 text-[#735210]',
    border: 'border-[#E2CC96]',
  },
  mint: {
    bg: 'bg-[#C3E8D4]',
    barTrack: 'bg-[#18382A]/15',
    barFill: 'bg-[#216648]',
    iconBg: 'bg-[#216648]/12 text-[#184F37]',
    border: 'border-[#AAD6BE]',
  },
};

export function HabitIconGlyph({
  icon,
  className = 'w-4 h-4',
}: {
  icon: HabitIconName;
  className?: string;
}) {
  switch (icon) {
    case 'book':
      return <BookOpen className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'pen':
      return <PenTool className={className} />;
    case 'leaf':
    default:
      return <Leaf className={className} />;
  }
}

export function PastelHabitCard({
  habit,
  onIncrement,
  onDecrement,
  onDelete,
  showDelete = false,
}: PastelHabitCardProps) {
  const tone = TONE_STYLES[habit.tone] ?? TONE_STYLES.sage;
  const pct = Math.min(100, Math.round((habit.current / Math.max(1, habit.target)) * 100));
  const done = habit.current >= habit.target;

  return (
    <div
      className={`${tone.bg} ${tone.border} border rounded-xl p-3.5 text-[#1B1D1B] transition-transform duration-150 hover:-translate-y-0.5 flex flex-col gap-2.5`}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-9 h-9 rounded-lg ${tone.iconBg} flex items-center justify-center shrink-0`}
          >
            <HabitIconGlyph icon={habit.icon} className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-bold tracking-[0.04em] uppercase text-[#1D211D] truncate">
              {habit.label}
            </p>
            <p className="text-[12px] font-mono font-semibold text-[#1D211D]/75 tabular-nums">
              {habit.current}/{habit.target}{' '}
              <span className="font-sans font-normal text-[#1D211D]/65">
                {done ? 'done' : habit.unit}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label={`Decrease ${habit.label}`}
            onClick={() => onDecrement(habit.id)}
            disabled={habit.current <= 0}
            className="w-7 h-7 rounded-md bg-black/10 hover:bg-black/18 disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5 text-[#181A18]" />
          </button>
          <button
            type="button"
            aria-label={`Increase ${habit.label}`}
            onClick={() => onIncrement(habit.id)}
            className="w-7 h-7 rounded-md bg-black/14 hover:bg-black/22 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#181A18]" />
          </button>
          {showDelete && onDelete && (
            <button
              type="button"
              aria-label={`Delete habit ${habit.label}`}
              onClick={() => onDelete(habit.id)}
              className="w-7 h-7 rounded-md hover:bg-red-700/15 text-[#4A2525]/70 hover:text-[#7F1D1D] flex items-center justify-center transition-colors cursor-pointer ml-0.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Animated progress bar */}
      <div className={`h-1.5 rounded-full overflow-hidden ${tone.barTrack}`}>
        <div
          style={{ width: `${pct}%` }}
          className={`h-full rounded-full ${tone.barFill} transition-all duration-300 ease-out`}
        />
      </div>
    </div>
  );
}
