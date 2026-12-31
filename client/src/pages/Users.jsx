import { useDeferredValue, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Button, Card, Dialog, Empty, Input, Loaded } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { ROLES } from '../lib/labels.js';
import { useChange, useUsers } from '../lib/queries.js';

export default function Users() {
  const [search, setSearch] = useState('');
  const query = useUsers(useDeferredValue(search.trim()));
  const [pending, setPending] = useState(null); // the change waiting for a "yes"

  const save = useChange(
    ({ user, body }) => api.patch(`/super/users/${user.id}`, body),
    'Changes saved.',
  );
  const close = () => setPending(null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Users</h1>
      <Card title="People" description="Make someone an admin, or disable an account">
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search by name"
          maxLength={60}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="mb-4 sm:max-w-xs"
        />
        <Loaded query={query}>
          {(users) =>
            users.length ? (
              <ul className="space-y-3">
                {users.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    disabled={save.isPending}
                    onChange={(body) => save.mutate({ user, body })}
                    onAsk={setPending}
                  />
                ))}
              </ul>
            ) : (
              <Empty icon={Search} title="Nobody found">
                Try another name.
              </Empty>
            )
          }
        </Loaded>
      </Card>

      {pending && (
        <Dialog title={pending.title} description={pending.text} onClose={close}>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              Go back
            </Button>
            <Button
              variant="destructive"
              disabled={save.isPending}
              onClick={() => save.mutate(pending, { onSettled: close })}
            >
              {pending.action}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function UserRow({ user, disabled, onChange, onAsk }) {
  const isAdmin = user.role === 'admin';
  return (
    <li className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium break-words">{user.name}</h3>
          <Badge variant={user.role === 'requester' ? 'secondary' : 'default'}>{ROLES[user.role]}</Badge>
          {!user.isActive && <Badge variant="rejected">Disabled</Badge>}
        </div>
        <p className="break-words text-muted-foreground">
          {[user.email, user.department].filter(Boolean).join(' · ')}
        </p>
        {user.facilities.length > 0 && (
          <p className="break-words">
            <span className="text-muted-foreground">Manages:</span> {user.facilities.join(', ')}
          </p>
        )}
      </div>

      {user.lockedReason ? (
        <p className="text-xs text-muted-foreground sm:max-w-48 sm:text-right">{user.lockedReason}</p>
      ) : (
        <div className="flex shrink-0 flex-wrap gap-2">
          {user.isActive && !isAdmin && (
            <Button size="sm" disabled={disabled} onClick={() => onChange({ role: 'admin' })}>
              Make admin
            </Button>
          )}
          {user.isActive && isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onAsk({
                  user,
                  body: { role: 'requester' },
                  title: `Remove ${user.name} as admin?`,
                  text: 'They will no longer manage any facility. They can still book.',
                  action: 'Remove admin',
                })
              }
            >
              Remove admin
            </Button>
          )}
          {user.isActive ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onAsk({
                  user,
                  body: { isActive: false },
                  title: `Disable ${user.name}?`,
                  text: 'They are logged out at once and cannot log in. Their bookings stay.',
                  action: 'Disable',
                })
              }
            >
              Disable
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled={disabled} onClick={() => onChange({ isActive: true })}>
              Enable
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
