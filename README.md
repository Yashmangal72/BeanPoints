# ☕ BeanPoints

**A loyalty-points platform for cafés.** Staff record purchases, members earn points, points climb through membership tiers, and members spend them on rewards. Built full-stack with Spring Boot and React.


![Dashboard](docs/screenshots/dashboard.png)
![Staff Page](docs/screenshots/staffpage.png)
![Dark mode](docs/screenshots/darkmode.png)
![Receipt](docs/screenshots/receipt.png)
![Member profile](docs/screenshots/member.png)
![Record Purchase](docs/screenshots/purchase.png)
![Login Page](docs/screenshots/login.png)
---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [How the points system works](#how-the-points-system-works)
- [Roles and permissions](#roles-and-permissions)
- [Security](#security)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration reference](#configuration-reference)
- [API overview](#api-overview)
- [Deployment notes](#deployment-notes)
- [Roadmap](#roadmap)
- [Screenshots](#screenshots)

---

## Features

**For the café team**

- **Dashboard** – member and points totals, a points-activity chart with a selectable range, a membership-tier breakdown, recent activity and top redeemed rewards.
- **Members** – searchable, filterable list (by tier, sorted by name or points); add and edit members; a profile page with balance, lifetime points, tier progress, and purchase, redemption and points histories.
- **Record purchase** – pick a member, enter the amount, and see the points they will earn (including their tier multiplier) before saving.
- **Purchases and redemptions history** – paginated tables of everything recorded.
- **Rewards catalogue** – create, edit, activate or deactivate and delete rewards, with images. A reward that has already been redeemed cannot be deleted, so history stays intact.
- **Redeem a reward** – choose a member and a reward; rewards the member cannot yet afford are shown as locked.
- **Transactions ledger** – every point movement (earned, redeemed, expired, adjusted) with filters for type, date range and search.
- **Printable receipts** – for any purchase or redemption, with a print-friendly layout.
- **Global search** in the top bar to jump straight to a member by name, phone or email.
- **Dark mode** – remembers your choice and follows the device setting by default.

**Accounts and access**

- Staff sign-in with short-lived access tokens and a refresh cookie.
- **Invite-only registration**: the Owner generates one-time invite codes (`XXXX-XXXX-XXXX`) and chooses the role each code grants.
- **Staff management** (Owner): change roles, deactivate or reactivate accounts, create and revoke invites.
- **Profile page** with password change; accounts flagged with a temporary password are forced to set a new one first.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot 4.1, Spring Web MVC, Spring Data JPA (Hibernate), Spring Security, Bean Validation |
| Authentication | JWT access tokens ([jjwt](https://github.com/jwtk/jjwt)), rotating refresh tokens in an `httpOnly` cookie, BCrypt password hashing |
| Database | MySQL 8 (Hibernate `ddl-auto=update` builds the schema) |
| Frontend | React 19, Vite, React Router 7, Axios, plain CSS (CSS variables for light and dark themes, no UI framework) |
| Build tools | Maven (wrapper included), npm |

---

## How the points system works

All values below are defaults, defined in `application.properties`.

| Rule | Value |
| --- | --- |
| Minimum purchase to earn points | ₹99 |
| Base earning rate | 10 points per ₹100 spent (rounded down) |
| Welcome bonus | 50 points when a member joins |
| Points validity | 90 days from the day they are earned |

**Tiers** are based on *lifetime* points earned, and a higher tier earns a multiplier on every purchase:

| Tier | Lifetime points needed | Earning multiplier |
| --- | --- | --- |
| Bronze | 0 | 1.0× |
| Silver | 500 | 1.2× |
| Gold | 2,000 | 1.5× |
| Platinum | 5,000 | 1.8× |

- A purchase is calculated at the member's tier **before** that purchase. If it moves them up a tier, the new multiplier starts with their next purchase.
- Tiers only ever move up. Spending or losing points never lowers a tier.

**Expiry and redemption**

- Every earning creates a *point lot* with its own expiry date.
- Redeeming spends points **first-in, first-out**: the lots closest to expiring are used first.
- A daily job (02:00, Asia/Kolkata) expires old lots and records them in the ledger. Expired lots are also cleaned up at the moment of a redemption, so a member's usable balance is always accurate.
- Every change to a balance is written to an append-only **ledger** with its type, amount and description.
- Purchases, redemptions and balance changes run inside database transactions, and member rows are locked while points move, so two simultaneous redemptions cannot spend the same points.

---

## Roles and permissions

| Capability | Staff | Manager | Owner |
| --- | :---: | :---: | :---: |
| View dashboard, members, purchases, redemptions, rewards, transactions | ✅ | ✅ | ✅ |
| Add / edit members, record purchases, redeem rewards | ✅ | ✅ | ✅ |
| Create / edit / delete rewards | ❌ | ✅ | ✅ |
| Manage staff accounts, roles and invite codes | ❌ | ❌ | ✅ |

Permissions are enforced by the backend (`SecurityConfig`); the UI also hides actions a role cannot use.

---

## Security

- **Passwords**: BCrypt (strength 12). Rule: 10–128 characters with at least one letter and one number.
- **Access token**: JWT, valid for 15 minutes, kept in memory by the frontend (never in `localStorage`).
- **Refresh token**: random 256-bit value in an `httpOnly` cookie, valid for 7 days. Only its SHA-256 hash is stored. It is **rotated on every use**, and presenting an already-used token revokes all of that account's sessions (token-reuse detection).
- **CSRF**: the refresh and logout calls require a custom `X-Requested-With` header, and the cookie uses `SameSite`.
- **Brute-force protection**: an account locks for 15 minutes after 5 failed logins.
- **Changing a password** signs out every other session.
- **Invite codes** are shown once and stored only as SHA-256 hashes; each can be used once and can expire or be revoked.
- **Secrets** (database password, JWT secret) come from environment variables and are never committed.
- **Errors** return a consistent JSON shape and never expose stack traces.

---

## Project structure

```
BeanPoints/
├── backend/                       Spring Boot API
│   └── src/main/java/com/beanpoints/
│       ├── controller/            REST endpoints
│       ├── service/               Business logic (points rules, redemptions, auth, expiry jobs)
│       ├── repository/            Spring Data JPA repositories
│       ├── entity/                JPA entities (Member, PointLot, PointTransaction, ...)
│       ├── dto/                   Request and response records
│       ├── security/              JWT filter, SecurityConfig, token hashing
│       ├── exception/             Custom exceptions and global error handler
│       └── mapper/                Entity to DTO mappers
└── frontend/                      React app
    └── src/
        ├── api/                   Axios client and API functions (silent token refresh)
        ├── components/            Reusable UI (modals, tables, pickers, charts, layout)
        ├── context/               Auth state
        ├── hooks/                 useDebounce, useTheme, ...
        ├── pages/                 One component per screen
        ├── styles/                Plain CSS per feature, plus the dark theme
        └── utils/                 Formatting, error handling, points maths
```

---

## Getting started

### Prerequisites

- **Java 21** (JDK)
- **MySQL 8** running locally
- **Node.js 20+** and npm

Maven does not need to be installed; the project includes the Maven wrapper.

### 1. Create the database

```sql
CREATE DATABASE beanpoints CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The tables are created automatically the first time the backend starts.

### 2. Set the backend environment variables

| Variable | Required | Purpose |
| --- | :---: | --- |
| `DB_PASSWORD` | ✅ | MySQL password |
| `JWT_SECRET` | ✅ | Token signing key, **at least 32 characters** |
| `BOOTSTRAP_OWNER_EMAIL` | first run | Email for the first Owner account |
| `BOOTSTRAP_OWNER_PASSWORD` | first run | Its password (**at least 12 characters**) |
| `BOOTSTRAP_OWNER_NAME` | | Display name (default `Owner`) |
| `DB_USERNAME` | | Defaults to `root` |
| `DB_URL` | | Defaults to `jdbc:mysql://localhost:3306/beanpoints` |

Windows PowerShell example (valid for that window only):

```powershell
$env:DB_PASSWORD = "your-mysql-password"
$env:JWT_SECRET = "a-long-random-string-of-at-least-32-characters"
$env:BOOTSTRAP_OWNER_EMAIL = "owner@example.com"
$env:BOOTSTRAP_OWNER_PASSWORD = "choose-a-strong-password"
```

macOS / Linux:

```bash
export DB_PASSWORD="your-mysql-password"
export JWT_SECRET="a-long-random-string-of-at-least-32-characters"
export BOOTSTRAP_OWNER_EMAIL="owner@example.com"
export BOOTSTRAP_OWNER_PASSWORD="choose-a-strong-password"
```

In IntelliJ you can instead add them under **Run → Edit Configurations → Environment variables**.

### 3. Start the backend

```bash
cd backend
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

The API runs on <http://localhost:8080>. On the first start with the bootstrap variables set, the **Owner account is created**. After that you can remove the `BOOTSTRAP_OWNER_*` variables.

### 4. Start the frontend

```bash
cd frontend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run dev
```

Open <http://localhost:5173> and sign in with the Owner account. From **Staff → Create Invite** you can generate codes for other team members, who then sign up on the register page.

### Production build of the frontend

```bash
cd frontend
npm run build                 # output in frontend/dist
```

---

## Configuration reference

Business settings live in `backend/src/main/resources/application.properties` and can be changed without touching code.

```properties
# Points rules
beanpoints.points.min-purchase-amount=99
beanpoints.points.amount-per-block=100
beanpoints.points.points-per-block=10
beanpoints.points.welcome-bonus=50
beanpoints.points.expiry-days=90
beanpoints.points.expiry.cron=0 0 2 * * *

# Tier thresholds (lifetime points) and earning multipliers
beanpoints.tiers.silver=500
beanpoints.tiers.gold=2000
beanpoints.tiers.platinum=5000
beanpoints.multipliers.bronze=1.0
beanpoints.multipliers.silver=1.2
beanpoints.multipliers.gold=1.5
beanpoints.multipliers.platinum=1.8

# Authentication
beanpoints.jwt.access-token-minutes=15
beanpoints.jwt.refresh-token-days=7
```

Deployment-related variables:

| Variable | Default | Notes |
| --- | --- | --- |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Comma-separated list of frontend origins |
| `COOKIE_SECURE` | `false` | Set `true` over HTTPS |
| `COOKIE_SAME_SITE` | `Lax` | Use `None` when the frontend and API are on different domains |

Frontend (`frontend/.env`):

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | Base URL of the backend |

---

## API overview

All routes sit under `/api` and require a valid access token, except the public auth routes.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login` · `POST /auth/register` · `POST /auth/refresh` · `POST /auth/logout` · `GET /auth/me` · `POST /auth/change-password` |
| Members | `GET /members` · `GET /members/{id}` · `POST /members` · `PUT /members/{id}` · `GET /members/tier-counts` · `GET /members/{id}/overview` · `/purchases` · `/redemptions` · `/transactions` |
| Purchases | `GET /purchases` · `POST /purchases` · `GET /purchases/earning-rules` |
| Rewards | `GET /rewards` · `GET /rewards/{id}` · `POST` · `PUT /rewards/{id}` · `DELETE /rewards/{id}` *(Owner/Manager for changes)* |
| Redemptions | `GET /redemptions` · `POST /redemptions` |
| Transactions | `GET /transactions` (filters: type, search, date range) |
| Dashboard | `GET /dashboard` · `GET /dashboard/points-activity` |
| Staff *(Owner only)* | `GET /staff` · `PATCH /staff/{id}/role` · `PATCH /staff/{id}/activate` · `PATCH /staff/{id}/deactivate` · `GET/POST /staff/invites` · `DELETE /staff/invites/{id}` |

List endpoints are paginated (`page`, `size`, with a maximum page size).

---

## Deployment notes

The project is designed to be hosted as a Spring Boot service, a MySQL-compatible database and a static frontend, for example **Render** (API), **TiDB Cloud** (database) and **Vercel** (frontend). When the frontend and API are on different domains:

- set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=None` on the backend,
- set `CORS_ALLOWED_ORIGINS` to the exact frontend URL,
- set `VITE_API_URL` to the API URL at frontend build time,
- run the JVM in a known time zone, because the expiry job is scheduled for Asia/Kolkata.

---

## Roadmap

Planned or under consideration:

- Point adjustments by Owner/Manager with a required reason
- Voiding a purchase
- Export to CSV
- Dashboard extras (expiring points, top members)
- Expiring-points reminders and a notification bell
- Member-facing balance lookup
- Automated tests, an audit log and a deployment pipeline

---

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)
![Staff Page](docs/screenshots/staffpage.png)
![Dark mode](docs/screenshots/darkmode.png)
![Receipt](docs/screenshots/receipt.png)
![Member profile](docs/screenshots/member.png)
![Record Purchase](docs/screenshots/purchase.png)
![Login Page](docs/screenshots/login.png)

---

## Author

Built by **Yash Mangal** · [GitHub](https://github.com/<your-username>)
