# PulseOps — CloudOps Incident & Runbook Tracker

PulseOps is a full-stack MERN application built for engineering and DevOps teams to track production incidents, enforce structured incident-resolution workflows, compute Mean Time to Resolution (MTTR), and link actionable runbooks directly to affected services.

---

## Live Deployment

- **Frontend (Vercel):** https://pulseops-incident-tracker-mu.vercel.app
- **Backend API Health (Render):** https://pulseops-api-ij9u.onrender.com/api/health
- *(Note: The backend runs on Render's free tier and spins down when idle, so the first request after inactivity may take ~30–50 seconds to wake up.)*

---

## Problem Statement

During production outages, small engineering teams often lose visibility across scattered chat threads and ad-hoc spreadsheets. PulseOps centralizes incident lifecycle tracking, enforces valid status transitions on the server, calculates MTTR from resolved incidents, and dynamically computes service health (`Healthy`, `Degraded`, `Outage`) from active incidents.

---

## Features & Functionality

- **Operational Dashboard & Metrics:** Real-time KPI summary cards (`Open Incidents`, `Active SEV-1`, `MTTR`, `Services Impacted`) with search and multi-criteria filtering (`status`, `severity`, `serviceId`).
- **Incident Lifecycle State Machine:** Server-enforced state transitions (`Open` → `Investigating` → `Mitigated` → `Resolved`) with automatic `resolvedAt` timestamps and mandatory `rootCause` validation on resolution.
- **Chronological Activity Timeline:** Automatically logs status transitions and supports posting timestamped engineering investigation updates.
- **Service & Runbook Registry:** Manage monitored services with criticality tier (`Tier-1`–`Tier-3`), owner team, runbook URL, and interactive step-by-step runbook checklists shown right inside the incident detail view.
- **Dynamic Service Health Rollup & Delete Guard:** Computes `Outage` (`SEV-1` active), `Degraded` (other open incidents), or `Healthy`, and blocks deleting services that still have active incidents (`409 Conflict`).
- **Validation & Error Handling:** Zod schema validation, MongoDB `CastError` (`400`) and duplicate-key (`409`) handling, and dismissible frontend error alerts.

---

## Technologies Used

- **Frontend:** React.js (Vite), React Router, Axios, CSS
- **Backend:** Node.js, Express.js, Zod, Helmet, CORS, Morgan
- **Database:** MongoDB Atlas, Mongoose ODM
- **Testing:** Jest, Supertest, `mongodb-memory-server`
- **AI Development Tool:** Code0 VS Code Extension (`frigga.code0`)

---

## Application Architecture

The backend follows a layered **`Routes → Controllers → Services → Models`** architecture to keep HTTP handling decoupled from business rules (state-machine transitions, MTTR math, and dynamic service health calculation).

```mermaid
flowchart LR
    UI["React Frontend (Vite)"] -->|REST JSON / Axios| API["Express API"]
    API --> VAL["Zod Validation & Error Middleware"]
    VAL --> CTRL["Controllers"]
    CTRL --> SVC["Service Layer (State Machine & MTTR)"]
    SVC --> DB[("MongoDB Atlas via Mongoose")]
```

### Folder Structure
```text
pulseops-incident-tracker/
├── backend/
│   ├── src/
│   │   ├── config/        # MongoDB connection & DNS SRV handling
│   │   ├── models/        # Service & Incident Mongoose schemas
│   │   ├── validators/    # Zod payload schemas
│   │   ├── middleware/    # Validation & centralized error middleware
│   │   ├── services/      # Incident state machine, MTTR & service health rollup
│   │   ├── controllers/   # Request/response handlers
│   │   ├── routes/        # Express REST routes
│   │   ├── seed/          # Sample data seeder
│   │   ├── app.js         # Express app configuration
│   │   └── server.js      # DB connection & HTTP server bootstrap
│   └── tests/             # Jest + Supertest integration tests
├── frontend/
│   └── src/
│       ├── api/           # Axios client & error parser
│       ├── components/    # Navbar, Badges, IncidentModal, ServiceModal
│       └── pages/         # DashboardPage, IncidentDetailPage, ServicesPage
└── docs/
    └── screenshots/       # Application, test & Code0 screenshots
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | API and MongoDB connection health check |
| `GET` | `/api/services` | List services with computed `healthStatus` and active incident count |
| `POST` | `/api/services` | Register a new service and runbook steps |
| `PATCH` | `/api/services/:id` | Update service details or runbook |
| `DELETE` | `/api/services/:id` | Delete service (returns `409` if non-resolved incidents exist) |
| `GET` | `/api/incidents` | Filter/search paginated incidents |
| `GET` | `/api/incidents/metrics` | Get open counts, `SEV-1` count, impacted services, and MTTR |
| `GET` | `/api/incidents/:id` | Get incident details, timeline, and linked service runbook |
| `POST` | `/api/incidents` | Create a new incident (`INC-xxx`) |
| `PATCH` | `/api/incidents/:id/status` | Transition incident status with state-machine & root-cause validation |
| `POST` | `/api/incidents/:id/timeline` | Append a timestamped update note to the timeline |

---

## Setup & Installation Instructions

### Prerequisites
- Node.js `v18+` and `npm`
- MongoDB Atlas URI or local MongoDB instance

### 1. Clone the Repository
```bash
git clone https://github.com/amilinenisrinath-lab/pulseops-incident-tracker.git
cd pulseops-incident-tracker
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set MONGO_URI, PORT=5000, CORS_ORIGIN=http://localhost:5173
```

### 3. Seed Sample Data (Recommended)
```bash
npm run seed
```

### 4. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api
```

---

## Running the Application & Tests

### Start Backend (Port 5000)
```bash
cd backend
npm run dev
```

### Start Frontend (Port 5173)
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

### Run Automated API Tests
```bash
cd backend
npm test
```

---

## Screenshots & Demonstration

### 1. Incident Operations Dashboard & Metrics
![Operational Dashboard](./docs/screenshots/03-dashboard.png)

### 2. Incident Detail, Timeline & Linked Runbook
![Incident Detail](./docs/screenshots/04-incident-detail.png)

### 3. Services Health Rollup
![Services Health](./docs/screenshots/05-services-health.png)

### 4. Automated API Integration Tests Passing
![API Tests Passing](./docs/screenshots/02-api-tests-passing.jpg)

---

## Testing & Debugging Notes

- **Automated Integration Suite (`npm test`):** 5 Jest + Supertest integration tests running against `mongodb-memory-server` verifying health check, duplicate service rejection (`409`), active-incident delete guard (`409`), state-machine transitions (`400` on invalid jump / missing `rootCause`), MTTR metrics, and invalid ObjectId (`400`).
- **Issues Identified & Resolved:**
  1. **Mongoose `9.13.x` + Jest CommonJS Handshake Error:** `MongoServerSelectionError: Missing required sub-document 'driver'` occurred because the MongoDB driver performs a dynamic `import('os')` blocked under default Jest CommonJS. Fixed by running Jest with `node --experimental-vm-modules node_modules/jest/bin/jest.js`.
  2. **MongoDB Atlas SRV DNS Lookup (`querySrv ECONNREFUSED`):** Resolved in `backend/src/config/db.js` by configuring `dns.setServers(['8.8.8.8', '1.1.1.1'])` for `mongodb+srv://` URIs.
  3. **Dismissible Error Alerts:** Added close (`×`) buttons to error banners in `ServicesPage.jsx` and `IncidentDetailPage.jsx` so conflict/validation alerts can be dismissed without refreshing.

### Known Limitations
- Single-workspace scope (authentication and role-based access control are omitted to keep the workflow streamlined).
- Updates use request/refetch rather than WebSockets/SSE real-time push.
- Timeline entries are append-only audit logs (no edit/delete on historical entries).

---

## AI Development Experience (Code0)

During development in VS Code, I used the **Code0 (`frigga.code0`)** extension (`asks first` planning mode) and independently verified each change via manual testing and integration tests.

![Code0 Usage in VS Code](./docs/screenshots/01-code0-vscode.jpg)

### Specific Development Activities Using Code0

1. **Incident & Service Schemas + Transition Guard (`Service.js`, `Incident.js`, `incident.service.js`)**
   - **How Code0 helped:** Generated and verified the Mongoose schemas, embedded `timeline` subdocuments, `ALLOWED_TRANSITIONS` state map, and safe `calculateMTTR` helper.
   - **Independent verification:** Reviewed enum constraints, `rootCause` conditional requirement on `Resolved`, and verified zero-resolved-incidents handling returns `0` instead of `NaN`.
   - **Outcome:** Server-enforced incident lifecycle and accurate MTTR calculation.

2. **Backend Validation & Service Layer Planning (`AppError.js`, `db.js`, `service.validator.js`)**
   - **How Code0 helped:** Assisted in planning the `AppError` structure, DB connection helper, and Zod `ServiceSchema` / `ServiceUpdateSchema` definitions.
   - **Independent verification:** Verified `AppError` parameter ordering and aligned Zod v4 error handling (`result.error.issues`) in `validate.middleware.js`.
   - **Outcome:** Consistent JSON error responses across `400`, `404`, and `409` cases.

3. **Backend Search & Status Validation Edge-Case Fixes (`backend/src/services/incident.service.js`)**
   - **How Code0 helped:** Audited `listIncidents` and `updateIncidentStatus`, identified unescaped regex metacharacters in keyword search, and added a `typeof nextStatus !== 'string' || !nextStatus.trim()` guard plus regex escaping (`search.trim().replace(...)`).
   - **Independent verification:** Reviewed the diff via `git diff` and re-ran `npm test` (5/5 integration tests passing) to confirm status transitions and search queries work safely.
   - **Outcome:** Eliminated potential `500 Invalid regular expression` crashes on special-character searches like `[` or `(`.

4. **Frontend UX, Debounced Search & Busy-State Review (`DashboardPage.jsx`, `IncidentDetailPage.jsx`, `index.css`)**
   - **How Code0 helped:** Suggested debounced search (`300ms`), loading-disabled Search button, separate `transitionBusy`/`commentBusy` button states, empty timeline fallback, and `.input-error` highlight styling.
   - **Independent verification:** Checked `git diff` and ran `npm run build`, caught a partial JSX edit in `DashboardPage.jsx` where the AI hit the daily API cap mid-edit, fixed the JSX and `busy` state references, and verified `vite build` (`958ms`) succeeded cleanly.
   - **Outcome:** Clean production build with improved loading states, validation feedback, and debounced search.