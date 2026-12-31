import type { Translations } from '../i18n/translations';
import type { CountdownState } from '../types';

interface CountdownClockProps {
  countdown: CountdownState;
  timezone: string;
  compact?: boolean;
  t: Translations;
}

function pad(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export function CountdownClock({ countdown, timezone, compact = false, t }: CountdownClockProps) {
  if (compact) {
    if (countdown.reached) {
      return (
        <span className="font-mono text-xs tabular-nums text-[#F4C97A]">
          {t.welcome2027}
        </span>
      );
    }
    return (
      <span className="font-mono text-xs tabular-nums text-[#C8D0E0]">
        {countdown.days > 0 ? `${countdown.days}d ` : ''}
        {pad(countdown.hours)}:{pad(countdown.minutes)}:{pad(countdown.seconds)}
      </span>
    );
  }

  const units = [
    { value: pad(countdown.days), label: t.days },
    { value: pad(countdown.hours), label: t.hours },
    { value: pad(countdown.minutes), label: t.minutes },
    { value: pad(countdown.seconds), label: t.seconds },
  ];

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-4 sm:gap-7">
        {units.map((unit, idx) => (
          <div key={unit.label} className="flex items-center gap-4 sm:gap-7">
            <div className="flex flex-col items-center">
              <span className="font-mono text-3xl font-normal tracking-wider text-[#F7F3E8] tabular-nums sm:text-5xl">
                {unit.value}
              </span>
              <span className="mt-1.5 text-[11px] tracking-widest text-[#9AA5BD]">
                {unit.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span aria-hidden="true" className="-mt-5 font-mono text-xl text-[#F4F1EA]/30 sm:text-2xl">
                :
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-[#8C98B2]">
        {t.countdownHeading} · {timezone}
      </p>
    </div>
  );
}
