# Candidate privacy

- **Notice:** the interview invitation tells the candidate, in English, Hindi or Marathi, what the resume is used for, how long it is kept and how to have it deleted. Mark it as given in the dossier.
- **Purpose:** hiring at BALSONS only.
- **Scoring:** names, contact details and lines on age, gender, religion, family and similar are taken out first.
- **Free reader (web link):** resumes are read on your own computer and sent nowhere.
- **AI service (Claude version, own server, or web link with a key):** resume text and scans go to Anthropic to be read. Tell candidates this in your notice.
- **Deletion:** open the dossier and press Delete. The record, scores, resume text and original file go. Copies in daily backups go within 30 days.
- **Access:** Admin and HR Manager only, each with a password. Every save, deletion and sign-in is written to the audit table.

India's Digital Personal Data Protection Act and Rules: published law firm summaries give 13 May 2027 as the date for full compliance. Have an adviser check the notice, consent and the 12 month period before then.

## Shared database

With `public/config.js` filled in, records and original files are stored by Supabase in the region you chose, and Supabase processes them for BALSONS. Name this in your candidate notice. Deleting a candidate erases the content and the file. Each save and deletion is written to the audit table with the login.
