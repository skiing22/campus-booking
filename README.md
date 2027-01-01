# Campus Facility Booking

A MERN app for booking campus halls, labs and grounds. Students request a time, admins approve it, and **the same slot can never be booked twice**, even when many people click at the same moment.

**[Open the live demo](https://campus-booking-h8eb.onrender.com)** and pick a role: student, admin or super admin. It runs on a free server that sleeps when idle, so the first load can take about a minute.

![Booking page with half-hour slots](docs/book.png)

## The hard part: no double bookings

The usual way is to check if a time is free and then save the booking. That breaks when two requests arrive together: both checks pass, and both bookings are saved.

Here the database decides instead:

1. Each booking stores the 30-minute slots it covers. 9:00–11:00 becomes `[9:00, 9:30, 10:00, 10:30]`.
2. A unique index stops two active bookings from holding the same slot of the same facility:

   ```js
   bookingSchema.index(
     { facility: 1, slots: 1 },
     { unique: true, partialFilterExpression: { active: true } },
   );
   ```

3. If a slot is taken, MongoDB refuses the save with error `11000`, and the API answers `409 SLOT_TAKEN`.
4. Cancelling or rejecting sets `active: false`, which frees the slots.

A test sends 50 overlapping requests at once and checks that exactly one is saved ([bookings.test.js](server/tests/bookings.test.js)).

## Features

- Student: see busy times, request a booking, follow its status, cancel it
- Admin: approve or reject requests, add and edit the facilities they manage
- Super admin: make people admins, disable accounts, and choose the admins of each facility
- Emails for new requests, approvals, rejections and cancellations
- Calendar for all facilities that shows busy times but not who booked them
- One-click demo login for every role
- Works on phones

![Admin approvals](docs/approvals.png)

## How it is built

```mermaid
flowchart LR
  A[React app] -->|JSON, login cookie| B[Express API]
  B --> C[Zod checks input]
  C --> D[Booking service: rules]
  D --> E[(MongoDB: unique slot index)]
  D -.->|in the background| F[Brevo email API]
```

| Part | Tools |
| --- | --- |
| Client | React, React Router, TanStack Query, Tailwind CSS, Vite |
| Server | Node.js, Express, Mongoose, Zod |
| Tests | Vitest, Supertest, a real in-memory MongoDB |

Security choices:

- The login token is in an `httpOnly` cookie, so page scripts cannot read it.
- Sign-up always creates a normal user. A `role` sent by the client is ignored.
- A super admin can only be created from the command line, never from the website.
- In the public demo, email addresses are hidden and the demo accounts cannot be disabled.
- Admins can only decide on facilities they manage. The server checks this, not only the screen.
- Booking emails go only to people who confirmed their address, and text typed by users is escaped.
- Login, sign-up and booking requests are rate limited.

## Roles

| | Requester | Admin | Super admin |
| --- | --- | --- | --- |
| Book, and cancel own bookings | Yes | Yes | Yes |
| Decide requests | No | Own facilities | All |
| Add and edit facilities | No | Own facilities | All |
| Make or remove admins | No | No | Yes |
| Choose who manages a facility | No | No | Yes |

A facility can have several admins, and an admin can manage several facilities. Any one of them can decide a request, and the first decision counts. A facility always keeps at least one admin.

## Emails

| When | Who gets it |
| --- | --- |
| Sign up | New user, with a link to confirm the address |
| New request | All admins of the facility |
| Approved, rejected or confirmed at once | Requester |
| Cancelled | All admins of the facility |

Emails are sent after the booking is saved and in the background, so a slow or broken email service never blocks a booking. They go through the Brevo web API because many free hosts block the normal email (SMTP) ports.

In demo mode, the demo admin has a made-up address, so its emails go to the site owner instead (`EMAIL_FROM`, or `DEMO_ADMIN_EMAIL` if set). In demo mode, each inbox gets at most 30 booking emails a day.

Without a `BREVO_API_KEY`, emails are printed in the terminal, so you can try the whole flow on your computer.

## Run it on your computer

You need Node.js 20.19 or newer, and MongoDB (installed locally, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) database).

```bash
npm install
cp .env.example .env     # on Windows: copy .env.example .env
npm run dev
```

Open http://localhost:3000 and use a demo button.

> With `DEMO_MODE=true`, all data is deleted and sample data is loaded each time the server starts, and every night. Set it to `false` to keep your data.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the API tests (downloads MongoDB the first time) |
| `npm run lint` | Checks the code |
| `npm run build` then `npm start` | Runs the built app on port 5000 |
| `npm run make-admin -- you@example.com` | Makes an existing user an admin |
| `npm run make-super-admin -- you@example.com` | Makes an existing user a super admin |

## Known limits

- Bookings start and end on the hour or half hour.
- All times are India time.
- A pending request holds its slot until an admin answers. There is no limit on open requests per user yet.
- An email that fails is logged, not sent again. The app always shows the latest status.

## Credits

The idea and look come from a 2025 team course project at NIT Calicut, [CFBS](https://github.com/SubhamSatan/CFBS). This is a new codebase, rewritten from scratch.
