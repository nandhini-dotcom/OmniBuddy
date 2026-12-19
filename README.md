# OmniBuddy AI

One central AI assistant for the web and Telegram. Chat, translate, summarize documents,
understand pictures, set reminders and save memories, in Tamil, English and more.

```
Website ─┐
         ├──> Central OmniBuddy backend ──> AI providers (Gemini, Claude, ChatGPT, ...)
Telegram ┘            │
                      └──> MongoDB
```

WhatsApp is not supported (Meta's business terms do not allow general-purpose AI assistants).
Instagram is not built.

## Requirements
- Node.js 22 LTS (or 20.19+)
- A MongoDB database (MongoDB Atlas works)
- At least one AI provider key (Gemini, Claude or ChatGPT)

## First-time setup (Windows PowerShell)
```powershell
npm run install:all
```
1. Copy `server\.env.example` to `server\.env` and fill it in. Never commit `.env`.
2. Create the first administrator (on the machine that runs the server):
   ```powershell
   cd server
   node scripts/createAdmin.js
   ```

## Everyday commands
| Command | What it does |
|---|---|
| `npm run dev` | Starts the server (port 5000) and the website (port 5173) |
| `npm test` | Unit tests |
| `npm run test:smoke` | Safety checks against a running server (creates and deletes two test accounts) |
| `npm run build` | Builds the website into `client/dist` |
| `npm start` | Starts the server (in production it also serves the built website) |
| `npm run check:prod` | Checks that the settings are safe for production |

## Deploying
1. `npm run install:all`, `npm run build`, `npm test`
2. Set the environment variables from `server/.env.example` on your host, with `NODE_ENV=production`.
   `CLIENT_URL` must be your real `https://` website address (no slash at the end).
3. Start command: `npm start`. Health check address: `/api/health`.
4. Run only ONE copy of the server. Rate limits and chat locks live in the server's memory.
5. In production the server refuses to start if the setup is unsafe (see `npm run check:prod`).
6. Create the first administrator with `node scripts/createAdmin.js` on the server.

## Security notes
- Login uses an HttpOnly cookie. Admins can never read private chats (counts only).
- Uploaded files are read in memory and never saved or run.
- Do not put API keys in code, chat, or the website. They belong only in server environment variables.

## Known limits
No payments, no scanned-PDF text recognition, no email check at sign-up, no two-factor login,
and a single server copy only. See the Phase 11 notes before a public launch.