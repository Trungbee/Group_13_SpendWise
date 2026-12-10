# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

SpendWise: a personal finance app (income/expense transactions, monthly budgets, dashboard). Two independent npm projects in one repo, plus a MySQL setup script:

- `server/`: Node.js + Express 5 REST API (CommonJS), MySQL via `mysql2/promise`, JWT auth with `bcryptjs`
- `client/`: React 19 + Vite (ES modules, plain JavaScript/JSX, no TypeScript), React Router 7, Axios
- `database/SpendWise_MySQL_Setup.txt`: full schema (`users`, `categories`, `transactions`, `budgets`) and starter categories. Run it in MySQL to create the database.

## Commands

Run each in its own directory, with both running at once during development:

```bash
# server/ (port from PORT, default 5000)
npm install
npm run dev      # nodemon src/app.js
npm start        # node src/app.js

# client/ (Vite, usually http://localhost:5173)
npm install
npm run dev
npm run build
npm run lint     # oxlint (config: client/.oxlintrc.json)
```

There is no test suite in either project. To check the backend and DB connection, call `GET http://localhost:5000/api/health`.

## Environment

- `server/.env` (see `server/.env.example`): `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`. `DB_NAME` must be `spendwise`, the name the setup script creates.
- `client/.env`: `VITE_API_URL=http://localhost:5000/api` (includes the `/api` prefix).

## Backend architecture

`server/src/app.js` mounts each resource under `/api/<resource>` (auth, transactions, categories, dashboard, budgets). Every resource follows the same four-layer pattern. Keep to it when adding features:

1. **routes/**: an Express router. Protected resources call `router.use(authMiddleware)` once at the top. In auth routes, only `/me` is protected.
2. **controllers/**: thin HTTP adapters. They pass `req.user.id`, `req.params` and `req.query`/`req.body` to the service, and return `{ message, data }` JSON. Each controller has a local `handleError` that maps errors to status codes:
   - errors with `error.code` (MySQL/driver errors) become 500
   - the service's "not found" message string becomes 404
   - any other thrown `Error` is treated as a validation error and becomes 400, with its message sent to the client
3. **services/**: validation and business rules. They throw plain `Error`s with user-facing messages (for example `validateId`, `validateDate` for `YYYY-MM-DD`). Before updating or deleting, they check that the record belongs to the user.
4. **models/**: raw parameterized SQL on the shared pool from `config/db.js`. Every query is scoped by `user_id`. Dynamic `ORDER BY` columns are picked from a whitelist map, never taken straight from user input.

`middleware/authMiddleware.js` checks a `Bearer` JWT and sets `req.user` to the decoded payload, so the user id is `req.user.id`.

Schema notes: transactions and categories have `type ENUM('income','expense')`. Budgets are keyed by unique `(user_id, category_id, budget_month, budget_year)`. Categories are global, not per-user, and come from the setup script's seed data.

## Frontend architecture

- `src/services/api.js`: a shared Axios instance with base URL `VITE_API_URL`. A request interceptor adds the `token` from `localStorage`. The per-resource modules (`transactionService.js`, `budgetService.js`, etc.) wrap this instance. Make API calls through them, not with raw axios.
- `src/context/AuthContext.jsx`: the `useAuth()` hook (`user`, `loading`, `login`, `logout`, `isAuthenticated`). On load it calls `/auth/me` to restore the session from the stored token.
- `src/App.jsx`: routing. `/login` and `/register` are public. `/dashboard`, `/transactions` and `/budgets` sit inside `<ProtectedRoute><MainLayout/></ProtectedRoute>` (an outlet layout with shared navigation). Unknown paths redirect to `/dashboard`.
- Pages are in `src/pages/`; reusable forms (`TransactionForm`, `BudgetForm`) are in `src/components/`.
