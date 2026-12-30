import { useState } from 'react';
import { Building2, Pencil, Plus } from 'lucide-react';
import { Badge, Button, Card, Dialog, Empty, Field, Input, Loaded, Select, Textarea } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { halfHours } from '../lib/dates.js';
import { FACILITY_TYPES, placeOf } from '../lib/labels.js';
import { useChange, useManagedFacilities } from '../lib/queries.js';

const TIMES = [...halfHours('00:00', '23:30'), '23:30'];
const toList = (text) => [...new Set(text.split(',').map((item) => item.trim()).filter(Boolean))];

export default function Manage() {
  const query = useManagedFacilities();
  const [editing, setEditing] = useState(null); // a facility, or {} for a new one

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl">Manage Facilities</h1>
        <Button onClick={() => setEditing({})}>
          <Plus /> Add facility
        </Button>
      </div>

      <Loaded query={query}>
        {(facilities) =>
          facilities.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {facilities.map((facility) => (
                <li key={facility._id} className="flex flex-col gap-3 rounded-xl border bg-background p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-medium">{facility.name}</h2>
                      <p className="text-sm text-muted-foreground">{placeOf(facility)}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Edit ${facility.name}`}
                      onClick={() => setEditing(facility)}
                    >
                      <Pencil />
                    </Button>
                  </div>
                  <p className="text-sm">
                    Up to {facility.capacity} people · {facility.opensAt}–{facility.closesAt}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    <Badge>{FACILITY_TYPES[facility.type]}</Badge>
                    {!facility.requiresApproval && <Badge variant="secondary">No approval needed</Badge>}
                    {!facility.isActive && <Badge variant="cancelled">Hidden</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Card>
              <Empty icon={Building2} title="No facilities yet">
                Add the first one you look after.
              </Empty>
            </Card>
          )
        }
      </Loaded>

      {editing && <FacilityForm facility={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function FacilityForm({ facility, onClose }) {
  const isNew = !facility._id;
  const save = useChange(
    (body) =>
      isNew ? api.post('/admin/facilities', body) : api.patch(`/admin/facilities/${facility._id}`, body),
    isNew ? 'Facility added.' : 'Changes saved.',
  );

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { capacity, amenities, equipment, ...text } = Object.fromEntries(form);
    save.mutate(
      {
        ...text,
        capacity: Number(capacity),
        amenities: toList(amenities),
        equipment: toList(equipment),
        requiresApproval: form.has('requiresApproval'),
        isActive: form.has('isActive'),
      },
      { onSuccess: onClose },
    );
  };

  const timeSelect = (name, value) => (
    <Select name={name} defaultValue={value}>
      {TIMES.map((time) => (
        <option key={time}>{time}</option>
      ))}
    </Select>
  );
  const checkbox = (name, label, checked = true) => (
    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={checked} className="size-4 accent-primary" />
      {label}
    </label>
  );

  return (
    <Dialog title={isNew ? 'Add facility' : `Edit ${facility.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name">
          <Input name="name" defaultValue={facility.name} maxLength={80} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <Select name="type" defaultValue={facility.type}>
              {Object.entries(FACILITY_TYPES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Capacity">
            <Input name="capacity" type="number" min={1} max={20000} defaultValue={facility.capacity} required />
          </Field>
          <Field label="Building">
            <Input name="building" defaultValue={facility.building} maxLength={80} required />
          </Field>
          <Field label="Room (optional)">
            <Input name="room" defaultValue={facility.room} maxLength={40} />
          </Field>
          <Field label="Opens at">{timeSelect('opensAt', facility.opensAt ?? '08:00')}</Field>
          <Field label="Closes at">{timeSelect('closesAt', facility.closesAt ?? '20:00')}</Field>
        </div>
        <Field label="Amenities" hint="Separate with commas">
          <Input name="amenities" defaultValue={facility.amenities?.join(', ')} />
        </Field>
        <Field label="Equipment" hint="Separate with commas">
          <Input name="equipment" defaultValue={facility.equipment?.join(', ')} />
        </Field>
        <Field label="Description (optional)">
          <Textarea name="description" defaultValue={facility.description} maxLength={300} />
        </Field>
        <div>
          {checkbox('requiresApproval', 'Bookings need my approval', facility.requiresApproval)}
          {checkbox('isActive', 'Open for booking', facility.isActive)}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Go back
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
