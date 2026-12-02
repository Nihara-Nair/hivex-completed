# Backend changes

## Added
- `app.js` (app) / `server.js` (boot) split; env validation, graceful shutdown, `/api/health`
- Security headers, configurable CORS (`CLIENT_URL`), 10 MB JSON limit (base64 images no longer 413)
- In-memory rate limiting (stricter on `/api/auth`)
- Central error handling: bad ids → 400, validation errors → 400, duplicates → 409,
  internal details hidden in production
- ObjectId validation on every route param
- `scripts/seed.js` (clubs from the frontend's `clubs.js` + super admin), `makeAdmin.js`, `resetPassword.js`
- Forgot / reset password flow (hashed, 30-minute tokens)
- Optional signup restriction by email domain (`ALLOWED_EMAIL_DOMAIN`)
- Club update + delete (with cascade cleanup), admin delete-user (with cascade cleanup)
- Event `capacity`, registration capacity check, unique (event, student) registration index
- Notifications: new events → club members; new registrations and questions → club admin
- Optional pagination (`?page=&limit=`) on posts, events, lost & found, users
- 18 automated tests, `.env.example`, full README

## Fixed
- Lost & found chat was one-way: owners can now reply; other users only see their own conversation
- Students can delete their own comments (was super-admin only)
- Club admins can edit/delete their own club's events and delete its posts (was super-admin only)
- Lost & found: owners can delete their own items; regex search input is escaped
- Privacy: member lists/emails are visible only to super admins and that club's admin;
  poster emails only to logged-in users; post/event author emails removed
- Assigning an admin auto-promotes a student, blocks super admins, and allows one club per admin;
  demoting a club admin frees their club
- `package.json` `main` pointed to a non-existent file; hard-coded password script removed

## Not changed
- Frontend code. It still keeps some data (registrations, notifications, saved posts, RSVPs,
  comments, likes, joined clubs, calendar) in localStorage alongside API calls; those screens
  should be migrated to the API calls already defined in `src/services/api.js`.
- A password-reset page does not exist in the frontend yet (`/reset-password?token=...`).
