import { cn } from '../lib/cn.js';
import { addMinutes, halfHours, toDay, toTime } from '../lib/dates.js';

/**
 * Shows the day as half-hour boxes. The first click sets the start,
 * the second click sets the end. `value` is { startTime, endTime } or null.
 */
export function SlotPicker({ facility, day, busy, value, onChange }) {
  const taken = new Set(
    busy
      .filter((item) => toDay(item.start) === day)
      .flatMap((item) => halfHours(toTime(item.start), toTime(item.end))),
  );
  const now = new Date();
  const isPast = (time) => day === toDay(now) && time <= toTime(now);
  const isBlocked = (time) => taken.has(time) || isPast(time);
  const chosen = value ? halfHours(value.startTime, value.endTime) : [];

  const click = (time) => {
    const startOnly = chosen.length === 1;
    const canExtend =
      startOnly &&
      time > value.startTime &&
      !halfHours(value.startTime, time).some(isBlocked);
    if (startOnly && time === value.startTime) return onChange(null);
    return onChange({
      startTime: canExtend ? value.startTime : time,
      endTime: addMinutes(time, 30),
    });
  };

  return (
    <div>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-4 xl:grid-cols-6" role="group" aria-label="Time slots">
        {halfHours(facility.opensAt, facility.closesAt).map((time) => {
          const isChosen = chosen.includes(time);
          return (
            <button
              key={time}
              type="button"
              disabled={isBlocked(time)}
              aria-pressed={isChosen}
              aria-label={taken.has(time) ? `${time}, taken` : time}
              onClick={() => click(time)}
              className={cn(
                'h-11 rounded-md border bg-background text-sm tabular-nums hover:bg-accent disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground',
                taken.has(time) && 'line-through',
                isChosen && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
              )}
            >
              {time}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 text-sm">
        {value ? (
          <>
            <span className="font-medium">
              {value.startTime}–{value.endTime}
            </span>
            {chosen.length === 1 && (
              <span className="text-muted-foreground"> · click a later box to make it longer</span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">
            Click a start box, then an end box. Crossed-out times are taken.
          </span>
        )}
      </p>
    </div>
  );
}
