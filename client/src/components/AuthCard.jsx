import { Calendar } from 'lucide-react';

export function AuthCard({ title, description, children }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Calendar className="mx-auto mb-3 size-9" />
          <h1 className="text-2xl font-bold sm:text-3xl">Campus Facility Booking</h1>
          <p className="mt-2 text-muted-foreground">Book halls, labs and grounds without clashes</p>
        </div>
        <section className="rounded-xl border bg-background p-6">
          <h2 className="font-medium">{title}</h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">{description}</p>
          {children}
        </section>
      </div>
    </main>
  );
}
