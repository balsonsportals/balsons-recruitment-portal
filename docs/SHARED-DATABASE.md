# Shared database for Admin and HR

Uses Supabase. Everyone signs in on the web link and sees the same live records. Until `public/config.js` is filled in, the portal keeps records in one browser as before.

## Set up once (about 15 minutes)

1. Sign up at supabase.com and create a project. Region: **South Asia (Mumbai)**. It cannot be changed later. Save the database password it asks for.
2. **SQL Editor:** run `cloud/setup.sql`, then `cloud/logins.sql`. Nobody can sign up by themselves after this.
3. **Edge Functions:** deploy `cloud/logins/index.ts` as `logins` with **Verify JWT** off (it checks the caller itself). Change `SITE` in it if the web address is different.
4. **SQL Editor:** run `select private.set_setup_code('a-long-random-code-of-24-or-more');`
5. **Settings, API Keys:** copy the project URL and the **publishable** key into `public/config.js`, then commit. Never use the secret key.
6. Open the web link with `#setup=` and that code at the end, and choose the Admin email and password. Then and press **Move to the shared database** on the Command centre to bring in the records saved in that browser, with their original files.
7. **All candidates, People with access:** save an email and starting password for HR.

**Lost the Admin password?** Repeat steps 4 and 6 with a new code and the same email.

## Who can do what

The database enforces this, not only the page: a visitor or a login without access reads nothing. Staff read and save records. Only Admin approves, resets, gives access and reads the audit table. Nobody can change the activity record or an issued handover. If two people change one record at the same moment, the second one is asked to look again.

## Limits of the free plan (checked 1 January 2027, supabase.com/pricing)

- 500 MB of records, 1 GB of files, 5 GB of traffic a month.
- **Paused after 1 week without use.** Admin starts it again on supabase.com.
- **No automatic backups.** Switch on the portal's automatic backup on the Admin's computer. Original files are not in it.
- The Pro plan starts at $25 a month.

## Logins

Everyone can change their own password under **All candidates, Change my password**. Admin can save a new starting password for HR.

## When someone leaves

Remove the person under **People with access**. It works at once. Then delete the login in Supabase.
