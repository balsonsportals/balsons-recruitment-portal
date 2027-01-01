# Running the portal

- **Backup:** written at start and every 24 hours to `BACKUP_DIR`. Copy that folder to another computer or an encrypted drive; a backup on the same disk does not survive a broken disk.
- **Restore everything:** stop the portal. Move `data/` away and make a new `data/` folder. Copy the chosen `recruitment-DATE.sqlite` into it as `recruitment.sqlite`, and copy `backups/assets` into it as `assets`. Start the portal and check the counts in report 1. Practise this once; the target is under 4 hours.
- **Forgotten password:** run `npm run password -- admin` or `-- hr` on the server. Old sign-ins end.
- **Locked sign-in:** five wrong passwords lock that person for 15 minutes.
- **Update:** `git pull`, `npm test`, then restart.
- **Before the first real use:** run `npm test`, read 10 resumes and compare with the originals, sign in as HR and check that hire approval is refused, practise one restore.
- **Reset to zero:** Admin opens **All candidates**, then **Reset database to zero**, downloads a backup, types RESET and confirms. The server writes a `before-reset` backup first. Trade list changes, passwords and the audit table stay.
