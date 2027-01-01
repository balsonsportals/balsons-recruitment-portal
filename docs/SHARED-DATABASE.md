# Shared database for Admin and HR

Uses Supabase. Everyone signs in on the web link and sees the same live records. Until `public/config.js` is filled in, the portal keeps records in one browser as before.

## Set up once (about 15 minutes)

1. Sign up at supabase.com and create a project. Region: **South Asia (Mumbai)**. It cannot be changed later. Save the database password it asks for.
2. **Authentication, Sign In / Providers:** switch off **Allow new users to sign up**.
3. **SQL Editor:** paste all of `cloud/setup.sql` and press Run.
4. **Authentication, Users, Add user:** create your login with your email and a strong password (tick Auto Confirm User). Create one for HR in the same way.
5. **SQL Editor:** run `select private.first_admin('your@email');`
6. **Settings, API Keys:** copy the project URL and the **publishable** key into `public/config.js`, then commit. Never use the secret key.
7. Open the web link, sign in, and press **Move to the shared database** on the Command centre to bring in the records saved in that browser, with their original files.
8. **All candidates, People with access:** give HR access by email.

## Who can do what

The database enforces this, not only the page: a visitor or a login without access reads nothing. Staff read and save records. Only Admin approves, resets, gives access and reads the audit table. Nobody can change the activity record or an issued handover. If two people change one record at the same moment, the second one is asked to look again.

## Limits of the free plan (checked 1 January 2027, supabase.com/pricing)

- 500 MB of records, 1 GB of files, 5 GB of traffic a month.
- **Paused after 1 week without use.** Admin starts it again on supabase.com.
- **No automatic backups.** Switch on the portal's automatic backup on the Admin's computer. Original files are not in it.
- The Pro plan starts at $25 a month.

## When someone leaves

Remove the person under **People with access**. It works at once. Then delete the login in Supabase.
