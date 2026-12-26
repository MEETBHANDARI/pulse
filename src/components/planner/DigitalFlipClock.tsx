import { useEffect, useState } from 'react';

export function DigitalFlipClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const rawHours = now.getHours();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const hour12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
  const hh = String(hour12).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
  const dateLabel = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className="notion-card rounded-xl p-3.5 flex flex-col gap-2.5"
      aria-label={`Current time ${hh}:${mm} ${period}, ${weekday}, ${dateLabel}`}
    >
      <div className="grid grid-cols-2 gap-2.5">
        {/* Hours tile — sage/forest green flip-clock style matching reference */}
        <div className="relative rounded-lg bg-[#8FB684] text-[#17221B] h-[94px] sm:h-[104px] flex items-center justify-center overflow-hidden shadow-inner">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#17221B]/18" />
          <span
            key={`h-${hh}`}
            className="animate-clock-tick text-[46px] sm:text-[54px] font-bold leading-none tracking-[-0.04em] tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {hh}
          </span>
          <span className="absolute bottom-2 left-2.5 text-[10px] font-semibold tracking-wider text-[#17221B]/75">
            {period}
          </span>
        </div>

        {/* Minutes tile */}
        <div className="relative rounded-lg bg-[#8FB684] text-[#17221B] h-[94px] sm:h-[104px] flex items-center justify-center overflow-hidden shadow-inner">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#17221B]/18" />
          <span
            key={`m-${mm}`}
            className="animate-clock-tick text-[46px] sm:text-[54px] font-bold leading-none tracking-[-0.04em] tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {mm}
          </span>
          <span
            key={`s-${ss}`}
            className="animate-clock-tick absolute bottom-2 right-2.5 text-[10px] font-mono font-semibold text-[#17221B]/70 tabular-nums"
          >
            :{ss}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-[12px] text-[#B8B4AA]">
        <span className="font-medium text-[#E8E4DA]">{weekday}</span>
        <span className="font-mono text-[11px] tabular-nums text-[#9E9B93]">
          {dateLabel}
        </span>
      </div>
    </div>
  );
}
