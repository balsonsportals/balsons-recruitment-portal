# BALSONS recruitment portal

Drop in up to 100 resumes (English, Hindi or Marathi, typed or scanned). The AI reads them, suggests the best trade for each person and ranks the top 10 per trade with quotes as proof. People confirm the trade, interview, approve and hire.

This repository holds no candidate records, and that must never change: `data/`, `backups/`, `.env`, PDF, Word and backup files are ignored by Git.

There are two ways to run it. Both use the same pages.

| | Frontend only | With your own server |
|---|---|---|
| Cost | Nothing | A computer that stays on |
| Opens from | `index.html`, GitHub Pages or any static host | `npm start` or Docker |
| Records | In one browser on one computer | In one database for Admin and HR |
| Sign-in | None, so protect the computer | Admin and HR passwords |
| HR blocked from approving | No, one person does everything | Yes |
| Backup | Download it yourself | Every day, by itself |

## Frontend only

Download the repository and open `index.html` in Chrome or Edge. No server, account or installation is needed.

1. Press **I have a backup file** and choose the backup downloaded from the Claude version. All candidates, scores, questions and reports appear.
2. Rank, confirm trades, interview, hire and print as usual. This needs no AI.
3. To read **new** resumes here, press **Connect AI** and enter an Anthropic API key, which is billed. The key stays in that tab's memory and is forgotten on reload. To avoid the cost, read new resumes in the Claude version and restore a fresh backup here.

**Download a backup after every working day.** Clearing browser data deletes the records, and another browser or computer does not see them. The records are not encrypted, so use a computer with its own password.

### As a website on GitHub Pages

In the repository open **Settings**, then **Pages**, choose **Deploy from a branch**, `main` and `/ (root)`. On the free GitHub plan the repository must be public for this. The website holds only the program: each visitor sees an empty portal, never your candidates.

## With your own server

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
| `public/browser.js` | Frontend-only mode: keeps records in the browser |
| `public/local.js` | Connects the pages to your own server |
| `public/sampler.js` | Talks to the AI |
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
