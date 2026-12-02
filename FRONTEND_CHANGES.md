# Frontend changes

- **Role guard** (`components/RequireRole.jsx`): `/club-admin` and `/club-admin/:clubId` now need the
  club-admin or super-admin role; `/super-admin` needs super-admin. Others are sent to Login or Home.
- **Manage Club button** (ClubPage) only shows for the super admin or the admin assigned to that club.
- **Side drawer**: "Super Admin Portal" / "Club Admin Portal" only appear for matching roles.
- **Ask Club**: no longer pretends a question was sent when the server call fails or the club is not
  in the database (previously fell back to localStorage silently).
- **My Questions to Clubs** section added to the student profile (status + the club's reply).
- **Profile photo**: images are resized to max 400px JPEG before upload (small, fast, fits request limits).

Role changes take effect after the user logs out and back in (the role is stored at login).
