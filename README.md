# BALSONS recruitment portal

Drop in up to 100 resumes (English, Hindi or Marathi, typed or scanned). The AI reads them, suggests the best trade for each person and ranks the top 10 per trade with quotes as proof. People confirm the trade, interview, approve and hire.

**Keep this repository private.** It holds no candidate records, and it must stay that way: `data/`, `backups/`, `.env`, PDF, Word and backup files are ignored by Git.

## Start on a computer

Needs Node.js 22.13 or newer. There is nothing else to install.

```bash
cp .env.example .env          # then add your Anthropic API key
npm run password -- admin     # at least 12 characters
npm run password -- hr
npm start                     # open http://127.0.0.1:8080
```

On Windows use `copy .env.example .env` for the first line.

## Start on a server with Docker

```bash
cp .env.example .env          # add the API key
docker compose build
docker compose run --rm portal npm run password -- admin
docker compose run --rm portal npm run password -- hr
docker compose up -d
```

The portal listens only on the server itself. Put a reverse proxy with HTTPS in front of it, then set `HTTPS=1` in `.env` and restart. Do not open it to the internet without HTTPS. Static hosting such as GitHub Pages cannot run it, because it needs a server and a disk.

## Bring your records from the Claude version

1. In the Claude version open **All candidates**, then **Backup and restore**, and press **Download backup**.
2. Sign in here as Admin, open the same place and choose that file under **Restore missing records**.

Original resume files are not in the backup. To see originals here, keep your own copies.

## What is inside

| Folder | Purpose |
|---|---|
| `public/` | The portal pages. The same files run inside Claude |
| `public/logic.js` | Scoring, ranking, ID hiding, job dates, staffing plan |
| `public/trades.js` | Trades, offer letter conditions, how long records are kept |
| `public/reader.js` | Reading PDF, Word, photos and scans |
| `public/local.js` | Connects the pages to this server |
| `server/` | Sign-in, records, files, AI connection, daily backup |
| `tests/` | `npm test` |
| `docs/` | Decisions, privacy and operation |

## Who can do what

| | Admin | HR Manager |
|---|---|---|
| Upload, review, interview, propose a hire | Yes | Yes |
| Approve a changed trade definition or a hire | Yes | No, the server refuses it |
| Report 35, pay and approvals | Yes | Not shown |

## Costs

Reading and scoring use your Anthropic API account. Set a spending limit there before the first large batch.
