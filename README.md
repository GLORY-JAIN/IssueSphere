# IssueSphere

**IssueSphere** is a full-stack MERN project and issue tracking platform built for software development teams to manage projects, assign tasks, track bug and feature lifecycles, and monitor workspace progress.

---

## Architecture & Tech Stack

### Frontend (`client/`)
- **React 19 + Vite** (JavaScript SPA)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router v7** (protected routing & nested layouts)
- **Axios** (`withCredentials: true` + `401` session handling)
- **Lucide React** (UI icons)
- **Vitest + React Testing Library** (component & workflow tests)

### Backend (`server/`)
- **Node.js + Express.js** (layered `Routes -> Middlewares -> Controllers -> Services -> Models`)
- **MongoDB + Mongoose** (indexed schemas & `$facet` dashboard aggregations)
- **JWT + `HttpOnly` Cookies** (stateless authentication without `localStorage` token exposure)
- **bcrypt** (password hashing with configurable salt rounds)
- **Zod** (strict request `body`, `params`, and `query` validation)
- **Helmet, CORS, Rate Limiting & Morgan** (security headers, origin allowlist, brute-force protection)
- **Jest + Supertest + `mongodb-memory-server`** (unit & API integration tests)

---

## Security & Role Model

### Authentication Design
- Passwords are hashed via `bcrypt` in Mongoose `pre('save')` hooks and excluded by default (`select: false`).
- Signed JWTs (`sub`, `role`, configurable `JWT_EXPIRES_IN`) are stored exclusively in **`HttpOnly`, `SameSite=Lax`** cookies (`Secure` enabled in production) and are **never** returned in JSON response bodies or stored in `localStorage`.
- Dedicated rate limiters protect `/api/v1/auth/login` and `/api/v1/auth/register`.

### Consistent Role Convention
- **System Roles (`User.role`)**: `admin`, `member`
- **Project Roles (`Project.members[].role`)**: `owner`, `lead`, `member`
  - `owner`: Full project control, member management, and project deletion (cascades project issues).
  - `lead`: Update project details, add/remove `member`s, manage/delete any project issue.
  - `member`: View project, create/update/assign issues, delete own reported issues.

---

## Directory Structure

```text
IssueSphere/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── api/                    # Axios client & domain API modules
│   │   ├── components/             # Reusable common, layout, project, issue & dashboard UI
│   │   ├── context/                # AuthContext
│   │   ├── hooks/                  # useAuth, useDebounce
│   │   ├── pages/                  # Route pages
│   │   ├── utils/                  # Shared constants & formatters
│   │   └── __tests__/              # Vitest + RTL tests
│   └── .env.example
├── server/                         # Node.js + Express REST API
│   ├── src/
│   │   ├── config/                 # Env validation & Mongoose DB connection
│   │   ├── controllers/            # HTTP request/response handlers
│   │   ├── middlewares/            # Auth, Zod validation, rate-limit, error handler
│   │   ├── models/                 # User, Project, Issue schemas
│   │   ├── routes/                 # /api/v1 route modules
│   │   ├── services/               # Business logic & MongoDB aggregations
│   │   ├── utils/                  # ApiError, ApiResponse, permissions, constants
│   │   └── validators/             # Zod schemas
│   └── tests/
│       ├── unit/                   # Unit tests
│       ├── integration/            # Supertest + mongodb-memory-server tests
│       └── postman/                # Postman API collection
├── docs/
│   └── screenshots/                # Application screenshots
├── CODE0_ACTIVITY_LOG.md           # Development & verification activity log
└── README.md
```

---

## Setup & Local Execution

### Prerequisites
- Node.js `v20+` (verified on `v22.11.0`)
- npm `v10+`
- MongoDB running locally (or MongoDB Atlas connection URI)

### 1. Configure Environment Variables

**Backend (`server/.env`)** — copy from [server/.env.example](server/.env.example):
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/issuesphere
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
BCRYPT_SALT_ROUNDS=12
```

**Frontend (`client/.env`)** — copy from [client/.env.example](client/.env.example):
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

> Never commit `.env` files or secrets to version control. Both `.env` and `node_modules/` are excluded via `.gitignore`.

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Run the Application

```bash
# Terminal 1 — Start Backend API (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Start Frontend SPA (http://localhost:5173)
cd client && npm run dev
```

---

## Testing & Build Commands

```bash
# Backend unit + Supertest integration tests
cd server && npm test

# Frontend Vitest + React Testing Library tests
cd client && npm test

# Production frontend bundle
cd client && npm run build
```

---

## REST API Overview (`/api/v1`)

| Domain | Endpoints |
|---|---|
| **Health** | `GET /health` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| **Users** | `GET /users?search=` |
| **Projects** | `GET /projects`, `POST /projects`, `GET /projects/:projectId`, `PATCH /projects/:projectId`, `DELETE /projects/:projectId`, `POST /projects/:projectId/members`, `DELETE /projects/:projectId/members/:userId` |
| **Issues** | `GET /projects/:projectId/issues`, `POST /projects/:projectId/issues`, `GET /issues/my`, `GET /issues/:issueId`, `PATCH /issues/:issueId`, `DELETE /issues/:issueId` |
| **Dashboard** | `GET /dashboard/summary` |

Import [server/tests/postman/IssueSphere.postman_collection.json](server/tests/postman/IssueSphere.postman_collection.json) into Postman to exercise all endpoints (Postman handles `HttpOnly` cookies automatically via its cookie jar).

---

## Application Screenshots

### Login (with Accessible Password Visibility Toggle)
![IssueSphere Login](docs/screenshots/login.png)

### Workspace Dashboard
![IssueSphere Dashboard](docs/screenshots/dashboard.png)

### Project Issues Board View
![IssueSphere Project Board](docs/screenshots/project-board.png)

