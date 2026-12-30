import { useEffect, useRef } from 'react';
import { Loader2, X } from 'lucide-react';
import { cn } from '../lib/cn.js';

const BUTTON_VARIANTS = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/90',
  destructive: 'bg-destructive text-white hover:bg-destructive/90',
  outline: 'border bg-background hover:bg-accent',
  ghost: 'hover:bg-accent',
};
const BUTTON_SIZES = { default: 'h-10 px-4', sm: 'h-9 px-3', icon: 'size-10' };

export const buttonStyle = (variant = 'default', size = 'default', className) =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className,
  );

export function Button({ variant, size, className, type = 'button', ...props }) {
  return <button type={type} className={buttonStyle(variant, size, className)} {...props} />;
}

export function Card({ title, description, action, className, children }) {
  return (
    <section className={cn('rounded-xl border bg-background', className)}>
      {title && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="space-y-1">
            <h2 className="font-medium">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

const BADGE_VARIANTS = {
  default: 'bg-primary text-primary-foreground border-transparent',
  secondary: 'bg-secondary border-transparent',
  outline: '',
  approved: 'bg-green-100 text-green-800 border-transparent',
  pending: 'bg-yellow-100 text-yellow-900 border-transparent',
  rejected: 'bg-red-100 text-red-800 border-transparent',
  cancelled: 'bg-muted text-muted-foreground border-transparent',
  expired: 'bg-muted text-muted-foreground border-transparent',
};

export function Badge({ variant = 'outline', className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3',
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

export const StatusBadge = ({ status }) => (
  <Badge variant={status} className="capitalize">
    {status}
  </Badge>
);

const fieldStyle =
  'w-full rounded-md border border-transparent bg-field px-3 text-base md:text-sm placeholder:text-muted-foreground disabled:opacity-50';

export const Input = ({ className, ...props }) => (
  <input className={cn(fieldStyle, 'h-10', className)} {...props} />
);
export const Textarea = ({ className, ...props }) => (
  <textarea className={cn(fieldStyle, 'min-h-20 py-2', className)} {...props} />
);
export const Select = ({ className, ...props }) => (
  <select className={cn(fieldStyle, 'h-10', className)} {...props} />
);

/** The label wraps the field, so clicking the words focuses it. */
export function Field({ label, hint, children }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Loading({ label = 'Loading' }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
      <Loader2 className="size-6 animate-spin" />
      <p className="text-sm">{label}…</p>
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center py-10 text-center text-muted-foreground">
      <Icon className="mb-3 size-10 opacity-50" />
      <p className="font-medium text-foreground">{title}</p>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}

/** Shows loading and error states, then the content once data is there. */
export function Loaded({ query, children }) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-destructive">{query.error.message}</p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <Loading />;
}

/** Uses the browser's own <dialog>, which handles focus and the Escape key. */
export function Dialog({ title, description, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border bg-background p-5 shadow-xl sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-medium">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        <Button variant="ghost" size="icon" className="-mt-2 -mr-2" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
