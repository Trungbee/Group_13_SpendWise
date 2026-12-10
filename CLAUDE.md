# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
- Feature specifications and business rules: see `docs.md`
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

`server/src/app.js` mounts each resource under `/api/<resource>` (auth, transactions, categories, dashboard, budgets, admin). Every resource follows the same four-layer pattern. Keep to it when adding features:

1. **routes/**: an Express router. Protected resources call `router.use(authMiddleware, requireRole(...))` once at the top. In auth routes, only `/me` is protected (any role).
2. **controllers/**: thin HTTP adapters. They pass `req.user.id`, `req.params` and `req.query`/`req.body` to the service, and return `{ message, data }` JSON. Every catch block calls `sendError(res, error, context)` from `utils/httpError.js`, which maps errors to status codes:
   - an `HttpError` (made with `notFound()` or `conflict()`) uses its own status: 404 or 409
   - errors with `error.code` (MySQL/driver errors) become 500, with the details only logged
   - any other thrown `Error` is treated as a validation error and becomes 400, with its message sent to the client
3. **services/**: validation and business rules. They throw plain `Error`s with user-facing messages for validation (for example `validateId`, `validateDate` for `YYYY-MM-DD`), `notFound(...)` for missing records and `conflict(...)` for duplicates such as `ER_DUP_ENTRY`. Before updating or deleting, they check that the record belongs to the user.
4. **models/**: raw parameterized SQL on the shared pool from `config/db.js`. Every query is scoped by `user_id`. Dynamic `ORDER BY` columns are picked from a whitelist map, never taken straight from user input.

`middleware/authMiddleware.js` checks a `Bearer` JWT, then reloads the user from the DB on every request. Disabled or deleted accounts get 401 at once. It sets `req.user = { id, role }`, taking the role from the DB, not the token.

Roles are strictly separated. `middleware/roleMiddleware.js` exports `requireRole(...roles)`, which returns 403 for any other role. Personal finance routes (transactions, budgets, dashboard, categories) are `requireRole('user')`, so admins can't reach them. `/api/admin/*` is `requireRole('admin')`. `/api/users/me` (profile, change password) only needs `authMiddleware`, so every role can use it. Username, email and password rules live in `utils/accountValidators.js`, shared by registration, profile updates and the admin script. A wrong current password returns 400, never 401, because the client logs out on any 401. Registration always creates `user`. Admins are created or promoted only with `npm run create-admin -- <username> <email>` in `server/`, which asks for the password at a hidden prompt.

Schema notes: transactions and categories have `type ENUM('income','expense')`. Budgets are keyed by unique `(user_id, category_id, budget_month, budget_year)`. Categories are global, not per-user, and come from the setup script's seed data; admins manage them.

Categories have `is_active` (an existing DB needs `database/SpendWise_Migration_002_Category_Status.sql`). `GET /api/categories` hides inactive ones unless `includeInactive=true` (used by the Transactions filter). New transactions and budgets reject an inactive category, but an edit may keep the category the record already has; the client forms add it back as "(inactive)" via `utils/categories.js`. A category used by any transaction or budget cannot be deleted (409, deactivate it instead) or change type.

Admin API (`/api/admin`): `GET /stats`; `GET /users` (search, status, role, limit, offset → `{users, total, limit, offset}`); `PATCH /users/:id/status` and `/users/:id/role`; `GET/POST /categories`, `PUT /categories/:id`, `PATCH /categories/:id/status` (`{isActive: boolean}`), `DELETE /categories/:id`. An admin cannot change their own account there (400), and at least one active admin must remain (409). Status and role changes take effect on the user's next request, since `authMiddleware` reads both from the DB.

## Frontend architecture

- `src/services/api.js`: a shared Axios instance with base URL `VITE_API_URL`. A request interceptor adds the `token` from `localStorage`. The per-resource modules (`transactionService.js`, `budgetService.js`, etc.) wrap this instance. Make API calls through them, not with raw axios.
- `src/context/AuthContext.jsx`: the `useAuth()` hook (`user`, `loading`, `login`, `logout`, `isAuthenticated`). On load it calls `/auth/me` to restore the session from the stored token.
- `src/App.jsx`: routing. `/login` and `/register` are public. User pages (`/dashboard`, `/transactions`, `/budgets`) sit inside `<ProtectedRoute allowedRoles={['user']}><MainLayout/></ProtectedRoute>`, and admin pages (`/admin`, `/admin/users`, `/admin/categories`, in `src/pages/admin/`) sit inside the same wrapper with `['admin']`. A user with the wrong role is redirected to `getHomePath(role)` (`src/utils/roles.js`), and so are `/` and unknown paths. `/profile` is in a third group with no `allowedRoles`, open to both roles. `MainLayout` picks its menu by role and holds the Log out button.
- `api.js` also has a response interceptor: a 401 on a request that carried a token clears the token and sends the browser to `/login`.
- Pages are in `src/pages/`; reusable forms (`TransactionForm`, `BudgetForm`) are in `src/components/`.
- Reports (`/reports`, user only) use **Recharts**. The page is lazy-loaded in `App.jsx` so the chart library stays out of the main bundle. Charts live in `src/components/reports/`, and `chartTheme.js` holds the series colors (income is always blue `#257de0`, expenses always orange `#f47230`; red and green are kept for status), the text inks, the VND formatters and `getNiceTicks` for round axis ticks. Every chart has a "View as table" fallback.
- The report API is a single `GET /api/reports?startDate&endDate` (default: current month, at most 24 months). It returns summary, monthly (zero-filled) and per-category totals for one period, so all figures on the page agree. Date helpers are in `server/src/utils/dates.js`.
