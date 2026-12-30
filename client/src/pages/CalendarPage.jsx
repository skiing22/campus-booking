import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Users } from 'lucide-react';
import { MonthCalendar } from '../components/MonthCalendar.jsx';
import { Badge, buttonStyle, Card, Loaded, Select } from '../components/ui.jsx';
import { formatDay, monthGrid, toDay, today, toTime } from '../lib/dates.js';
import { FACILITY_TYPES, placeOf } from '../lib/labels.js';
import { useBusy, useFacilities } from '../lib/queries.js';

export default function CalendarPage() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [day, setDay] = useState(today());
  const [facilityId, setFacilityId] = useState('');

  const facilities = useFacilities();
  const grid = monthGrid(month);
  const busy = useBusy(grid[0], grid.at(-1), facilityId || undefined);

  const counts = {};
  for (const item of busy.data ?? []) {
    const key = toDay(item.start);
    counts[key] = (counts[key] ?? 0) + 1;
  }

  const pickDay = (next) => {
    setDay(next);
    setMonth(next.slice(0, 7));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl">Facility Calendar</h1>
        <Select
          aria-label="Facility"
          value={facilityId}
          onChange={(event) => setFacilityId(event.target.value)}
          className="border-border bg-background sm:w-60"
        >
          <option value="">All facilities</option>
          {facilities.data?.map((facility) => (
            <option key={facility._id} value={facility._id}>
              {facility.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card title="Pick a date" description="A dot means something is booked that day">
          <MonthCalendar
            month={month}
            onMonthChange={setMonth}
            selected={day}
            onSelect={pickDay}
            counts={counts}
          />
        </Card>

        <Card title={formatDay(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} description="Busy times for each facility">
          <Loaded query={facilities}>
            {(all) => (
              <Loaded query={busy}>
                {(items) => (
                  <ul className="space-y-3">
                    {all
                      .filter((facility) => !facilityId || facility._id === facilityId)
                      .map((facility) => (
                        <FacilityDay
                          key={facility._id}
                          facility={facility}
                          day={day}
                          items={items.filter(
                            (item) => item.facility === facility._id && toDay(item.start) === day,
                          )}
                        />
                      ))}
                  </ul>
                )}
              </Loaded>
            )}
          </Loaded>
        </Card>
      </div>
    </div>
  );
}

function FacilityDay({ facility, day, items }) {
  return (
    <li className="rounded-lg border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium">{facility.name}</h3>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground [&_svg]:size-3.5 [&>span]:flex [&>span]:items-center [&>span]:gap-1">
            <span>
              <MapPin /> {placeOf(facility)}
            </span>
            <span>
              <Users /> {facility.capacity}
            </span>
          </p>
        </div>
        <Badge>{FACILITY_TYPES[facility.type]}</Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        {items.length === 0 && (
          <span className="text-sm text-muted-foreground">
            No bookings. Open {facility.opensAt}–{facility.closesAt}
          </span>
        )}
        {items.map((item) => (
          <Badge key={item._id} variant={item.status}>
            <Clock /> {toTime(item.start)}–{toTime(item.end)}
            {item.status === 'pending' && ' (requested)'}
          </Badge>
        ))}
        {day >= today() && (
          <Link
            to={`/book?facility=${facility._id}&day=${day}`}
            className={buttonStyle('ghost', 'sm', 'ml-auto underline underline-offset-4')}
          >
            Book
          </Link>
        )}
      </div>
    </li>
  );
}
