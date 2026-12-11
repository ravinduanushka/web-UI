# Backend task: mentor meeting link, reminders, admin view, mentor marks session done

Repo: `backend-new` (Hono on Cloudflare Workers, D1, email outbox, cron every minute).
Work on a new branch created from `dev` (for example `feat/meeting-link-and-completion`). Do not commit or push to `main`.
Do not add "Co-Authored-By" lines to commit messages.

The frontend (`mentor-connect-frontend`) is already built against the contract below, behind the flags
`mentorMeetingLink` and `mentorCompletion`. Match the request and response shapes exactly.

## What exists today (check first, it may have moved)

- `mentors` has no `meeting_url` column. `mentoring_sessions` has `meeting_url` and `meeting_provider`
  (the system currently generates Meet/Jitsi links on confirm).
- `GET/PUT /api/mentors/me/meeting-link` do not exist.
- `POST /api/bookings/:id/session/complete` exists (`src/booking/controller/booking.controller.ts` →
  `session.service.ts#completeSession`), only `authenticate`, no body. Today the **student** completes.
- Table `mentor_notes` exists (`content`, `visibility` PRIVATE/SHARED, `session_id`), see `0001_init.sql`.
- `wrangler.toml` cron `* * * * *`; `src/index.ts#scheduled` runs `expirePendingBookings`,
  `expirePendingPrograms`, `queueSessionReminders`, `sendPendingEmails` (email outbox, migration 0008).
- `GET /api/admin/bookings` exists (`listAdminBookings`), it has no `meetingUrl`.
- `notifications.type` is free TEXT.

## The product rules

1. A mentor has **one** meeting link of their own (any `https://` service: Meet, Zoom, Teams…) used for
   all their sessions. New mentors give it during onboarding; existing mentors add it on their profile.
2. The student gets the link **and the session time as soon as the booking is paid** (status `CONFIRMED`).
   No more "reveal 1 hour before".
3. **1 hour before** the start, both mentor and student get a reminder (in-app + email) with the link.
4. The mentor can change the link at any time. Every student with a confirmed, not yet ended session
   with that mentor is told about the new link (in-app + email).
5. Admins see every booking with its time, status and the meeting link.
6. After the meeting the **mentor** marks the session done and must write notes for the student.
   The student sees the notes and can then review.
7. The system reminds the mentor to mark the session done and add notes once it has ended.

## 1. Migration (new file, next number)

```sql
ALTER TABLE mentors ADD COLUMN meeting_url TEXT;
ALTER TABLE mentors ADD COLUMN meeting_url_updated_at TEXT;

ALTER TABLE bookings ADD COLUMN reminder_sent_at TEXT;              -- 1 hour reminder, sent once
ALTER TABLE bookings ADD COLUMN completion_reminder_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN completion_reminded_at TEXT;
ALTER TABLE bookings ADD COLUMN completed_at TEXT;
```

Session notes: reuse `mentor_notes` (one row per session with `visibility = 'SHARED'`), or add
`mentoring_sessions.notes TEXT` if that is simpler. Either way the API field is `sessionNotes`.
If `reminder_sent_at` already exists in another form, reuse it.

## 2. Mentor meeting link endpoints (role MENTOR, own profile)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/mentors/me/meeting-link` | | `{ "meetingUrl": string \| null, "updatedAt": string \| null }` |
| PUT | `/api/mentors/me/meeting-link` | `{ "meetingUrl": string \| null }` | same as GET |

- Validation: trimmed, absolute `https://` URL, hostname contains a dot, no username/password,
  max 500 characters. `null` or `""` clears it. 400 with a field error otherwise.
- 404 if the caller has no mentor profile yet. The frontend calls PUT right after `PUT /api/mentors/me`
  during onboarding.
- Never include the link in `GET /api/mentors`, `/api/mentors/:id` or `/api/mentors/me` (public profile).
- Add `mentor.meetingUrl` to `GET /api/admin/users/:id`.
- After a PUT that **changes** the URL, for each booking of this mentor with `status = 'CONFIRMED'`
  and `scheduled_end > now`:
  - had a link before → notification + email `MEETING_LINK_CHANGED` to the student with the new link;
  - first link ever → `MEETING_LINK_READY` to the student with the link.
  - Dedupe key includes `meeting_url_updated_at` so a retry does not double send.
  - Clearing the link sends nothing.

## 3. Booking responses (`GET /api/bookings`, `GET /api/bookings/:id`, and every booking action)

- `meetingUrl` = the mentor's **current** `mentors.meeting_url` (not a generated Meet/Jitsi link) when
  the booking is `CONFIRMED` (and, if paid, the payment is `PAID`) and `scheduled_end > now`,
  for both the booking's student and its mentor. Otherwise `null`. Enforce this on the server.
- Stop generating Meet/Jitsi links and Google Calendar invites on confirm and reschedule
  (`createMeeting` / `meetingFor`).
- Add `sessionNotes: string | null` (only to the booking's student and mentor).

## 4. Notifications and emails

Add a nullable `booking_id` on notifications and `bookingId` on `NotificationResponse` if not there yet,
so the bell opens the session page. Put the meeting URL in the message text too.
Keep the `BOOKING_` / `SESSION_` / `MEETING_` prefixes: the frontend routes these to the sessions pages.

| Type | To | When | Content |
|---|---|---|---|
| `BOOKING_CONFIRMED` | student and mentor | payment received (or free request accepted) | time + link; if the mentor has no link: "the link will follow" to the student and "add your meeting link" to the mentor |
| `SESSION_REMINDER` | student and mentor | cron, `scheduled_start - 60 min <= now < scheduled_start`, `reminder_sent_at IS NULL`, `CONFIRMED` | "Your session starts in 1 hour" + time + current link; set `reminder_sent_at` |
| `MEETING_LINK_READY` | student | mentor saves a first link | link + time |
| `MEETING_LINK_CHANGED` | student | mentor changes the link | new link + time |
| `SESSION_COMPLETION_REMINDER` | mentor | cron, see section 6 | "Was your session with X done? Mark it as done and add notes" |
| `SESSION_COMPLETED` | student | mentor marks done | the notes, and an invite to review |

Every in-app notification above also goes through the email outbox (`sendPendingEmails`).
If the mentor has no link at reminder time: remind the student without a link and tell the mentor
to add one now.

## 5. Mentor marks the session done

`POST /api/bookings/:id/session/complete`, body `{ "notes": string }`.

- Caller must be the booking's **mentor** → 403 otherwise (the student no longer completes).
- Booking must be `CONFIRMED` and `scheduled_start <= now` → 409 otherwise
  (message: "The session has not started yet" / "This session is already completed").
- `notes`: required, trimmed, 1 to 2000 characters → 400 with a field error.
- Effect, in one transaction: booking and mentoring session `COMPLETED`, `completed_at = now`,
  notes stored (shared with the student), notification + email `SESSION_COMPLETED` to the student.
- Response: the updated booking (`BookingResponse` with `status: "COMPLETED"` and `sessionNotes`).
- Reviews keep requiring a `COMPLETED` booking.

## 6. Completion reminder cron (inside the existing per-minute `scheduled`)

For bookings with `status = 'CONFIRMED'` and `scheduled_end <= now`:

- `completion_reminder_count = 0` → send `SESSION_COMPLETION_REMINDER` to the mentor, set count 1 and
  `completion_reminded_at = now`.
- `completion_reminder_count = 1` and `completion_reminded_at <= now - 24 h` → send it again, count 2.
- Stop after 2. Never send for `COMPLETED`, `CANCELLED`, `NO_SHOW` or `RESCHEDULED` bookings.
- Keep the existing mentor no-show rule (paid booking, mentor never joined within 10 minutes → `NO_SHOW`
  and refund) ahead of this, so a no-show is never asked to be marked done.

## 7. Admin

- `GET /api/admin/bookings`: add `meetingUrl` (mentor's current link, any status) and `sessionNotes`
  to each item. `scheduledStart`, `scheduledEnd`, `actualStart`, `actualEnd`, `status` stay as they are.
- `GET /api/admin/users/:id`: add `mentor.meetingUrl`.

## 8. Tests to add

- Meeting link PUT: rejects `http://`, `javascript:`, credentials in the URL, over 500 chars; `null` clears.
- Link never appears on public mentor endpoints.
- Booking `meetingUrl`: `null` while `PENDING`/unpaid, set once `CONFIRMED`, `null` after the end,
  `null` for a user who is not in the booking.
- Changing the link notifies only students with confirmed, not yet ended sessions, once.
- 1 hour reminder sent once to both people.
- Complete: 403 for the student, 409 before the start and when already completed, 400 without notes,
  200 for the mentor with notes, student notified, review allowed afterwards.
- Completion reminder: sent at the end, again after 24 h, never a third time, never after completion.

## Done when

`GET/PUT /api/mentors/me/meeting-link` and the new complete rule are deployed to
`https://mentorconnect-api.mentorconnect.workers.dev`, so the frontend can turn on the flags
`mentorMeetingLink` and `mentorCompletion`.
