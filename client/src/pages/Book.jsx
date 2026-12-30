import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, Users } from 'lucide-react';
import { MonthCalendar } from '../components/MonthCalendar.jsx';
import { SlotPicker } from '../components/SlotPicker.jsx';
import { Badge, Button, Card, Field, Input, Loaded, Select, Textarea } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { addDays, formatDay, today } from '../lib/dates.js';
import { EVENT_TYPES, FACILITY_TYPES, placeOf } from '../lib/labels.js';
import { useBusy, useChange, useFacilities } from '../lib/queries.js';

const MAX_DAYS_AHEAD = 60;

export default function Book() {
  const facilities = useFacilities();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Book a Facility</h1>
      <Loaded query={facilities}>{(list) => <BookingForm facilities={list} />}</Loaded>
    </div>
  );
}

function BookingForm({ facilities }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const lastDay = addDays(today(), MAX_DAYS_AHEAD);
  const askedDay = params.get('day');
  const firstDay = askedDay >= today() && askedDay <= lastDay ? askedDay : addDays(today(), 1);

  const [facilityId, setFacilityId] = useState(params.get('facility') ?? '');
  const [day, setDay] = useState(firstDay);
  const [month, setMonth] = useState(firstDay.slice(0, 7));
  const [time, setTime] = useState(null);

  const facility = facilities.find((item) => item._id === facilityId);

  const save = useChange(
    (body) => api.post('/bookings', body),
    ({ booking }) =>
      booking.status === 'approved' ? 'Booked! Your slot is confirmed.' : 'Request sent to the admin.',
  );

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate(
      {
        facility: facilityId,
        day,
        ...time,
        purpose: form.get('purpose'),
        eventType: form.get('eventType'),
        attendees: Number(form.get('attendees')),
        equipment: form.getAll('equipment'),
        notes: form.get('notes'),
      },
      {
        onSuccess: () => navigate('/my-bookings'),
        onError: (error) => error.code === 'SLOT_TAKEN' && setTime(null),
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <Card title="1. Where and when">
          <div className="space-y-5">
            <Field label="Facility">
              <Select
                required
                value={facility ? facilityId : ''}
                onChange={(event) => {
                  setFacilityId(event.target.value);
                  setTime(null);
                }}
              >
                <option value="" disabled>
                  Choose a facility
                </option>
                {facilities.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name} (up to {item.capacity})
                  </option>
                ))}
              </Select>
            </Field>

            {facility ? (
              <div className="grid gap-6 md:grid-cols-2">
                <MonthCalendar
                  month={month}
                  onMonthChange={setMonth}
                  selected={day}
                  min={today()}
                  max={lastDay}
                  onSelect={(next) => {
                    setDay(next);
                    setMonth(next.slice(0, 7));
                    setTime(null);
                  }}
                />
                <TimeStep facility={facility} day={day} value={time} onChange={setTime} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Choose a facility to see its free times.
              </p>
            )}
          </div>
        </Card>

        <Card title="2. About your event">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Purpose">
                <Input name="purpose" maxLength={100} placeholder="For example, Robotics workshop" required />
              </Field>
            </div>
            <Field label="Type of event">
              <Select name="eventType" defaultValue="seminar">
                {Object.entries(EVENT_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="How many people?">
              <Input name="attendees" type="number" min={1} max={facility?.capacity} required />
            </Field>
            {facility?.equipment.length > 0 && (
              <fieldset key={facility._id} className="sm:col-span-2">
                <legend className="mb-2 text-sm font-medium">Equipment you need</legend>
                <div className="flex flex-wrap gap-x-5">
                  {facility.equipment.map((item) => (
                    <label key={item} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" name="equipment" value={item} className="size-4 accent-primary" />
                      {item}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="sm:col-span-2">
              <Field label="Notes (optional)">
                <Textarea name="notes" maxLength={300} />
              </Field>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-6 lg:sticky lg:top-6">
        <Card title="Summary">
          {facility ? <FacilityDetails facility={facility} /> : <p className="text-sm text-muted-foreground">No facility chosen yet.</p>}
          <dl className="mt-4 space-y-1 border-t pt-4 text-sm [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&_dt]:text-muted-foreground">
            <div>
              <dt>Date</dt>
              <dd>{formatDay(day)}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd className="tabular-nums">{time ? `${time.startTime}–${time.endTime}` : 'Not chosen'}</dd>
            </div>
          </dl>
          <Button type="submit" className="mt-5 w-full" disabled={!facility || !time || save.isPending}>
            {save.isPending ? 'Sending…' : facility?.requiresApproval === false ? 'Book now' : 'Send request'}
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            {facility?.requiresApproval === false
              ? 'This facility is confirmed at once.'
              : 'Your time is held while the admin decides.'}
          </p>
        </Card>
      </div>
    </form>
  );
}

function TimeStep({ facility, day, value, onChange }) {
  const busy = useBusy(day, day, facility._id);
  return (
    <div>
      <p className="mb-3 flex h-10 items-center text-sm font-medium">Times on {formatDay(day)}</p>
      <Loaded query={busy}>
        {(items) => (
          <SlotPicker facility={facility} day={day} busy={items} value={value} onChange={onChange} />
        )}
      </Loaded>
    </div>
  );
}

function FacilityDetails({ facility }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium">{facility.name}</p>
      {facility.description && <p className="text-muted-foreground">{facility.description}</p>}
      <p className="flex items-center gap-2">
        <MapPin className="size-4 text-muted-foreground" /> {placeOf(facility)}
      </p>
      <p className="flex items-center gap-2">
        <Users className="size-4 text-muted-foreground" /> Up to {facility.capacity} people
      </p>
      <div className="flex flex-wrap gap-1.5 pt-1">
        <Badge>{FACILITY_TYPES[facility.type]}</Badge>
        {facility.amenities.map((item) => (
          <Badge key={item} variant="secondary">
            {item}
          </Badge>
        ))}
      </div>
    </div>
  );
}
