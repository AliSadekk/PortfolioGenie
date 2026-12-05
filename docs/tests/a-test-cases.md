# Test Cases - Auth, RLS, and Protected Routes

| ID | Feature | Steps | Expected result | Status |
|---|---|---|---|---|
| A-01 | Registration | Open `/register`, enter a valid email and matching password, submit | A Supabase account and session are created, then the dashboard opens | Pending |
| A-02 | Login | Open `/login`, enter valid credentials, submit | The user is signed in and redirected to the requested page | Pending |
| A-03 | Invalid login | Enter an unknown account or wrong password | A clear error is shown and the user stays on login | Pending |
| A-04 | Protected dashboard | Sign out, open `/dashboard` directly | The app redirects to `/login` | Pending |
| A-05 | Protected builder | Sign out, open `/builder/<id>` directly | The app redirects to `/login` | Pending |
| A-06 | Sign out | Sign in, click "Sign out" in Navbar | The session is removed and login is displayed | Pending |
| A-07 | RLS select | Sign in as User1, query a User2 portfolio by ID | Supabase returns no row | Pending |
| A-08 | RLS insert | Sign in as User1 and insert a portfolio for User2 | Supabase rejects the insert | Pending |
| A-09 | RLS update | Sign in as User1 and update a User2 portfolio | Zero rows are updated | Pending |
| A-10 | RLS delete | Sign in as User1 and delete a User2 portfolio | Zero rows are deleted | Pending |
| A-11 | Delete confirmation | Open delete dialog and enter a title different from the portfolio | Delete remains disabled | Pending |
| A-12 | Delete confirmation | Enter the exact title and confirm | Portfolio is deleted after confirmation | Pending |
