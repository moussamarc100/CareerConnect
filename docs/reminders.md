# Reminder rules (US#08-SP4)

CareerConnect creates three kinds of reminders. They appear in the notification bell.

## When the checks run

The checks are in `server/utils/notifications.js`. They are run by `server/utils/reminderScheduler.js`:

| When | What runs |
| --- | --- |
| Server start | All three checks once, to catch reminders that became due while the server was off |
| Every hour while the server is running | All three checks (`REMINDER_INTERVAL_MS` = 1 hour) |
| A user opens the bell (`GET /api/notifications`) | All three checks |
| A job seeker saves a job | Deadline check only |

Each check runs on its own. If one check throws an error, the error is logged with the check's name, the other checks still run, and the server and the bell keep working.

## The rules

| Reminder | Who gets it | Created when | Not created when | Duplicate key |
| --- | --- | --- | --- | --- |
| Deadline (`deadline`) | The job seeker who saved the job | The deadline is today or within the next 3 days (`DEADLINE_REMINDER_DAYS`) | The posting is closed or archived, the deadline has passed, or the job seeker has applied (including an application they later withdrew) | `deadline:<user>:<job>` |
| Follow-up (`follow-up`) | The job seeker who applied | The application is still "Applied" 14 days or more after it was sent (`FOLLOW_UP_DAYS`) | The application was withdrawn or its status changed, or the posting is closed or archived. The reminder is removed once the status changes | `follow-up:<application>` |
| Interview (`interview-reminder`) | The job seeker invited to the interview | The interview starts within the next 24 hours (`INTERVIEW_REMINDER_HOURS`) | The job seeker declined, the application is no longer in "Interview" (for example withdrawn or rejected), or the interview has already started | `interview-reminder:<application>:<interview time>` |

## No duplicates

Before a reminder is added, the check looks for a notification with the same key. If one exists, nothing is added. This is why the checks can run every hour and every time the bell opens without creating copies.

- Deleting a reminder only marks it as dismissed, so its key stays and the reminder does not come back.
- The interview key includes the interview time. A rescheduled interview gets one new reminder for the new time, and the reminder for the old time is not repeated.

## Privacy

Every reminder is addressed to one user. `GET /api/notifications` only returns the logged-in user's notifications, so a user never sees another user's reminders.

## Tests

`server/tests/reminderScheduler.test.js` has one test per acceptance test (AT1 to AT7) plus tests for the hourly timer. It uses fake data and a fake clock, so it never waits an hour and never touches the real JSON files. Run it with `npm test` in `server/`.
