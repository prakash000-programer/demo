# PrepDeploy backend

The backend is a Node.js/Express REST API backed by PostgreSQL. It provides bearer-token authentication and the API routes used by the frontend's admin, associate, and trainer services.

## Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer

## Local setup (PowerShell)

From the repository root:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend\.env` and set `DATABASE_URL` to your PostgreSQL user/password and database. Set `JWT_SECRET` to a private random value of at least 32 characters. Create the database if needed:

```powershell
createdb prepdeploy
```

Install dependencies and create the schema:

```powershell
npm install --prefix backend
npm --prefix backend run db:migrate
```

Create the first administrator. The password prompt does not echo the password:

```powershell
npm --prefix backend run user:create -- admin@example.com "PrepDeploy Admin" ADMIN
```

Start the API:

```powershell
npm --prefix backend run dev
```

The API listens on `http://localhost:3001`. Check database connectivity at `http://localhost:3001/health`.

## Run with Docker Compose

From the repository root, copy `.env.example` to `.env`, set unique values for
`POSTGRES_PASSWORD` and `JWT_SECRET`, then start the services:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

The frontend is available at `http://localhost:8080`; the API is also exposed
at `http://localhost:3001`. Compose waits for PostgreSQL, runs the repeatable
database migration, and then starts the API. PostgreSQL data is kept in the
`postgres_data` volume. Change the example credentials before deploying anywhere
other than a local development machine.

## Connect the frontend

Copy the configured sample and start Vite in another terminal:

```powershell
Copy-Item frontend\.env.example frontend\.env
npm --prefix frontend run dev
```

Sign in using the administrator created above. The frontend calls `http://localhost:3001/api`; configure `FRONTEND_ORIGIN` in `backend\.env` if Vite uses a different origin. Never commit `.env` files.

## API notes

- Authentication: `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- Admin-managed accounts and skill requirements are stored in PostgreSQL.
- Admins can add associate/trainer users through `POST /api/admin/users` with an admin bearer token. Example JSON: `{ "name": "Alex Associate", "email": "alex@example.com", "password": "<12+ characters>", "role": "ASSOCIATE", "accountId": "<account UUID>", "trainerId": "<trainer UUID>" }`.
- Assessment creation is available to admins at `POST /api/admin/assessments`. Questions should use `{ "id": "q1", "text": "Question", "multipleSelect": false, "options": [{ "id": "a", "text": "Answer A" }], "correctOptions": ["a"] }`. Correct answers are not returned to associates.
- Learning resources can be added at `POST /api/admin/learning-resources` with `title`, `type`, and `difficulty` (`BEGINNER`, `INTERMEDIATE`, or `ADVANCED`); other fields are optional.
- Interview ratings use a 1–5 scale. Readiness is calculated by the API as assessment score × 0.70 plus interview rating (normalized to 100) × 0.30; an associate remains `INCOMPLETE` until both scores exist.
- The database migration is repeatable and uses `CREATE TABLE/INDEX IF NOT EXISTS`.
