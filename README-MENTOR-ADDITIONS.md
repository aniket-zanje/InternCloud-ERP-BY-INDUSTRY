# Mentor Dashboard additions

The Mentor portal now includes:
- Dashboard and task overview
- My Interns and per-intern detail
- Assign tasks
- Manage assigned tasks
- Review submissions (approve, request revision, reject, score and feedback)
- Mark and review attendance
- Performance overview with task/attendance metrics
- Per-intern AI score panel and certificate eligibility criteria

## API additions
- `GET /api/mentor/interns`
- `GET /api/mentor/interns/:internId`

Existing task, submission and attendance APIs are reused. Intern routes, intern controllers, Intern Dashboard pages, task upload middleware and intern submission flow were not edited.

## Run
Use the project's existing setup:
1. In `server`, install dependencies and start the backend using its existing package scripts.
2. In `client`, install dependencies and run `npm run dev`.
3. Sign in with a MENTOR account. The account must already have active intern records assigned to its mentorId.

## Important implementation notes
- The AI score displayed is the project's existing static demo score from `utils/staticAi.js`; it is not a newly trained or dynamically generated AI model.
- Certificate information in Mentor view shows eligibility criteria using the same intern metrics helper. Certificate issue/download remains in the existing Intern certificate flow.
- Mentor access is scoped by the logged-in mentor's organization and assigned `mentorId`.
