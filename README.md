# FewStrokes MVP

FewStrokes is a mobile + web creativity game where players transform a random path with a strict stroke budget.

## What is implemented

- Single Node.js server that hosts both API and web client.
- Touch-friendly drawing board that works on mobile and desktop browsers.
- Daily deterministic challenge with start anchor, stroke limit, and ink budget.
- Attempt submission, voting, leaderboard, and reporting endpoints.
- PostgreSQL schema draft for production-ready persistence.

## Run

```bash
npm run dev
```

App and API are both served from `http://localhost:3001`.

## Test

```bash
npm test
```
