import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/cn.js';
import { formatDay, monthGrid, shiftMonth, today } from '../lib/dates.js';
import { Button } from './ui.jsx';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** `counts` maps a day to its number of bookings. `min` and `max` limit what can be picked. */
export function MonthCalendar({ month, onMonthChange, selected, onSelect, counts = {}, min, max }) {
  const isOff = (day) => (min && day < min) || (max && day > max);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous month"
          disabled={Boolean(min) && month <= min.slice(0, 7)}
          onClick={() => onMonthChange(shiftMonth(month, -1))}
        >
          <ChevronLeft />
        </Button>
        <p aria-live="polite" className="font-medium">
          {formatDay(`${month}-01`, { month: 'long', year: 'numeric' })}
        </p>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next month"
          disabled={Boolean(max) && month >= max.slice(0, 7)}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
        >
          <ChevronRight />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((name) => (
          <span key={name} className="py-1 text-xs text-muted-foreground">
            {name}
          </span>
        ))}
        {monthGrid(month).map((day) => {
          const isSelected = day === selected;
          const count = counts[day] ?? 0;
          return (
            <button
              key={day}
              type="button"
              disabled={isOff(day)}
              aria-pressed={isSelected}
              aria-label={`${formatDay(day)}${count ? `, ${count} booked` : ''}`}
              onClick={() => onSelect(day)}
              className={cn(
                'relative flex h-11 items-center justify-center rounded-md text-sm tabular-nums hover:bg-accent disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent',
                !day.startsWith(month) && 'text-muted-foreground',
                day === today() && 'font-semibold ring-1 ring-primary/40 ring-inset',
                isSelected && 'bg-primary text-primary-foreground hover:bg-primary',
              )}
            >
              {Number(day.slice(8))}
              {count > 0 && (
                <span
                  className={cn(
                    'absolute bottom-1.5 size-1.5 rounded-full',
                    isSelected ? 'bg-white' : 'bg-primary',
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
