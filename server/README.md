# Ask Imam server (MVP)

Small Express server for the Ask Imam feature.

## What it does
- Stores questions without names. Guests are identified by a random device token.
- Returns scholar-approved answers from the library when they match.
- Queues other questions for the owner, and sends an optional push alert (ntfy app).
- Owner page at `/owner` (password protected) to write, approve and publish answers.
- Emergency or safety questions are never queued; users see an emergency message instead.

## Run
    npm install
    OWNER_PASSWORD='choose-a-long-password' NTFY_TOPIC='your-private-topic' npm start

Then open `http://localhost:8787/owner` (any username, your password).

## Owner alerts (free)
1. Install the free **ntfy** app on your phone.
2. Subscribe to a long, random topic name (e.g. `askimam-7f3k2x9q`). Keep it private.
3. Set that same name as `NTFY_TOPIC`.

## Deploy
Any Node host works (your TrueNAS, or a free tier such as Render or Railway). Set the three environment variables (`OWNER_PASSWORD`, `NTFY_TOPIC`, `PORT`) and point the app's `EXPO_PUBLIC_IMAM_API_URL` at the public address.

Keep `data.json` backed up. It holds the questions and the library.

## Not yet built (later milestones)
- Push notifications to the user's phone when an answer arrives (currently the app checks when it is opened).
- Searching approved external sources (v2). Answers come only from the library.
- Scholar accounts (each scholar logging in separately).
