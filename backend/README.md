# HiveX Backend

Express 5 + MongoDB (Mongoose 9) REST API for the HiveX college community app
(clubs, posts, events, registrations, lost & found, wellness journal, admin tools).

## Quick start

```bash
cd backend
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm run seed                # creates the clubs + a super admin
npm run dev                 # http://localhost:5000
npm test                    # runs the test suite (no database needed)
```

`npm run seed:demo` additionally creates one club admin per club
(`<club>.admin@hivex.com`) and a demo student (`student@hivex.com`), all with
password `HiveX@123` (development only).

## Scripts

| Command | What it does |
|---|---|
| `npm start` / `npm run dev` | Run the API (dev uses nodemon) |
| `npm run seed` | Create clubs + super admin (idempotent) |
| `npm run seed:demo` | Seed plus demo club admins and a student |
| `npm run make-admin -- user@x.com super-admin` | Change a user's role |
| `npm run reset-password -- user@x.com NewPass123` | Reset a password |
| `npm test` | Run tests |

## Environment variables

See `.env.example`. Required: `MONGO_URI`, `JWT_SECRET` (32+ chars in production).
Recommended in production: `NODE_ENV=production`, `CLIENT_URL` (CORS allow-list and
password-reset links). Optional: `ALLOWED_EMAIL_DOMAIN`, SMTP settings, `JSON_LIMIT`.

## Roles and permissions

| Action | Student | Club admin (own club) | Super admin |
|---|:-:|:-:|:-:|
| Browse clubs, posts, events | ✅ | ✅ | ✅ |
| Join / leave clubs | ✅ | – | – |
| Like, comment, save, RSVP, register | ✅ | ✅ | ✅ |
| Delete own comment | ✅ | ✅ | ✅ (any) |
| Create / delete posts, create / edit / delete events | – | ✅ | ✅ |
| View registrations, RSVPs, questions; reply; approve | – | ✅ | ✅ |
| Create / edit / delete clubs, assign admins, manage users | – | – | ✅ |

## API reference

All routes are under `/api`. `🔒` = needs `Authorization: Bearer <token>`.
Malformed ids return `400`. List endpoints accept optional `?page=&limit=`.

**Auth** — `POST /auth/register`, `POST /auth/login`, `GET /auth/me` 🔒,
`POST /auth/forgot-password`, `POST /auth/reset-password`

**Users** 🔒 — `GET /users/profile`, `PUT /users/profile`, `PUT /users/change-password`

**Clubs** — `GET /clubs`, `GET /clubs/:id`, `GET /clubs/my` 🔒, `POST /clubs/:id/join` 🔒,
`DELETE /clubs/:id/leave` 🔒, `POST /clubs` (SA), `PUT /clubs/:id` (SA), `DELETE /clubs/:id` (SA),
`POST /clubs/:clubId/assign-admin` (SA), `DELETE /clubs/:clubId/remove-admin` (SA)

**Posts** — `GET /posts`, `GET /posts/club/:clubId`, `POST /posts` 🔒, `POST /posts/:postId/like` 🔒,
`DELETE /posts/:postId` 🔒

**Comments** — `GET /comments/:postId`, `POST /comments/:postId` 🔒, `DELETE /comments/:commentId` 🔒

**Events** — `GET /events`, `GET /events/club/:clubId`, `POST /events` 🔒, `PUT /events/:eventId` 🔒,
`DELETE /events/:eventId` 🔒 (events support `capacity`, 0 = unlimited)

**Registrations** 🔒 — `POST /registrations/:eventId`, `GET /registrations/my`,
`GET /registrations/event/:eventId`, `PUT /registrations/:registrationId/status`

**RSVPs** 🔒 — `POST /rsvps/:eventId`, `GET /rsvps/my`, `GET /rsvps/event/:eventId`

**Saved items** 🔒 — `POST /saved-items`, `GET /saved-items/my`, `DELETE /saved-items/:id`

**Queries** 🔒 — `POST /queries/club/:clubId`, `GET /queries/my`, `GET /queries/club/:clubId`,
`PUT /queries/:queryId/reply`

**Notifications** 🔒 — `GET /notifications/my`, `GET /notifications/unread-count`,
`PUT /notifications/:id/read`, `PUT /notifications/read-all`

**Lost & found** — `GET /lost-found` (filters: `type, category, location, status, search`),
`GET /lost-found/:id`, `POST /lost-found` 🔒, `PUT /lost-found/:id/returned` 🔒, `DELETE /lost-found/:id` 🔒 (owner or SA)

**Lost & found messages** 🔒 — `POST /lost-found-messages/:itemId` (owners reply with optional `receiverId`),
`GET /lost-found-messages/:itemId`

**Wellness** 🔒 — `POST /wellness`, `GET /wellness/my`, `GET /wellness/date/:date`

**Admin (SA)** 🔒 — `GET /admin/users`, `GET /admin/clubs`, `GET /admin/dashboard`,
`PUT /admin/users/:userId/role`, `DELETE /admin/users/:userId`

**Misc** — `GET /` and `GET /api/health`

## Notes

- Rate limiting is in-memory (30 auth requests / 15 min / IP, 1000 API requests / 15 min / IP).
  Use a shared store (e.g. Redis) if you run several instances.
- Password reset emails need `npm install nodemailer` plus `SMTP_*` settings. Without them the
  link is printed to the server console, and in non-production the token is returned as
  `devResetToken` so you can test the flow.
- Images are stored as strings (URLs or base64). For production, move uploads to object storage
  (S3 / Cloudinary) and store only URLs.
