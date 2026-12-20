# CloudOps Incident & Service Status Tracker

A full-stack **MERN** application for small engineering and DevOps teams to register cloud services, manage incident lifecycles, publish chronological status updates, track Mean Time to Resolve (MTTR), and expose a clean read-only status page.

> Built for the **Frigga Cloud Labs — Software Developer Intern** technical assessment.

---

## Problem Statement

Early-stage engineering teams often coordinate outages through scattered chat threads and spreadsheets, making it hard to know which services are impacted, who owns mitigation, what timeline updates were shared, or how quickly incidents are resolved. **CloudOps Tracker** provides a lightweight, structured workspace that solves this without heavyweight enterprise overhead.

## Key Features

- **Operations Overview Dashboard**: Real-time KPI cards (operational services, open incidents, active P1 count, MTTR), a 14-day opened vs. resolved incident chart, and open incident severity distribution.
- **Incident Lifecycle Management (CRUD)**: Create, inspect, edit, and delete incidents (`Investigating` → `Identified` → `Monitoring` → `Resolved`) with server-side search, filtering (status, severity, service), sorting, and pagination.
- **Chronological Incident Timeline**: Slide-over detail drawer to post timestamped status updates, author attribution, and optional root-cause notes.
- **Automatic Service Health Sync**: Recomputes each affected service's operational status whenever incidents are created, updated, resolved, or deleted (`P1` → `Major Outage`, `P2` → `Partial Outage`, `P3`/`P4` → `Degraded`, none → `Operational`). Manual `Maintenance` mode is preserved when no open incidents exist.
- **Automatic MTTR Computation**: Resolving an incident automatically captures `resolvedAt` and computes `resolutionMinutes`; reopening clears them.
- **Service Catalog Management (CRUD)**: Register services with category, environment, owner team, region, SLA uptime target, and open incident counts. Protects against deleting services with active incidents.
- **Public Status Page**: Clean read-only view with overall disruption banner, component health list, and active incident announcements.
- **Validation, Security & Error Handling**: Zod request validation, Mongoose schema rules, centralized error handler (mapping `CastError`, duplicate keys, malformed JSON, and validation errors), Helmet security headers, rate limiting, strict CORS, and escaped regex search.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 7, Tailwind CSS 4, Recharts, Lucide Icons |
| **Backend** | Node.js (ESM), Express 4, Zod, Helmet, CORS, Express Rate Limit, Morgan |
| **Database** | MongoDB (Atlas or local), Mongoose 8 |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server` |

## Architecture

```mermaid
flowchart LR
    UI["React + Vite Frontend\n(Overview, Incidents, Services, Status)"]
    API["Express REST API\n(Routes -> Zod Validate -> Controllers)"]
    SYNC["Domain Utilities\n(statusSync, MTTR hook)"]
    DB[("MongoDB\n(Service & Incident collections)")]

    UI -- "JSON over HTTP (/api/*)" --> API
    API --> SYNC
    SYNC --> DB
    API --> DB
```

### Folder Structure

```text
cloudops-tracker/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/             # Centralized fetch wrapper & error parsing
│       ├── components/      # Layout, modals, drawer, badges, toasts
│       ├── pages/           # Overview, Incidents, Services, Public Status
│       └── utils/           # Formatting helpers & domain constants
├── server/                  # Express + Mongoose backend
│   ├── src/
│   │   ├── config/          # Env parsing & MongoDB connection
│   │   ├── controllers/     # Service, Incident & Metrics controllers
│   │   ├── middleware/      # Zod validator, rate limiter, error handler, 404
│   │   ├── models/          # Service & Incident Mongoose schemas
│   │   ├── routes/          # REST route definitions
│   │   ├── utils/           # ApiError, asyncHandler, statusSync
│   │   ├── validators/      # Zod schemas for body, params & query
│   │   ├── app.js           # Express app factory
│   │   ├── server.js        # Server entry & graceful shutdown
│   │   └── seed.js          # Sample DevOps services & incidents
│   └── tests/               # Automated API integration tests
├── docs/screenshots/        # Application screenshots
├── CODE0_TASKS.md           # Checklist of targeted Code0 VS Code tasks
└── package.json             # Root orchestration scripts
```

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & MongoDB connection health check |
| `GET` | `/api/metrics/overview` | Aggregated KPIs, 14-day trend, severity split & active incidents |
| `GET` | `/api/services` | List services (supports `status`, `environment`, `category`, `search`) |
| `GET` | `/api/services/:id` | Get service details and recent incidents |
| `POST` | `/api/services` | Create a cloud service |
| `PATCH` | `/api/services/:id` | Update a service |
| `DELETE` | `/api/services/:id` | Delete a service (blocked with `409` if open incidents exist) |
| `GET` | `/api/incidents` | List incidents (supports `status`, `severity`, `service`, `search`, `sort`, `page`, `limit`) |
| `GET` | `/api/incidents/:id` | Get incident details and full timeline |
| `POST` | `/api/incidents` | Create incident and sync affected service status |
| `PATCH` | `/api/incidents/:id` | Update incident fields and resync service status |
| `POST` | `/api/incidents/:id/updates` | Append timeline entry, update status & compute MTTR if resolved |
| `DELETE` | `/api/incidents/:id` | Delete incident and resync affected service status |

## Setup & Installation

### Prerequisites

- Node.js `>= 20` and npm
- A MongoDB database (MongoDB Atlas free cluster recommended, or local `mongod`)

### 1. Clone & install dependencies

```bash
git clone https://github.com/Rajeev91691/cloudops-tracker.git
cd cloudops-tracker
npm run install:all
```

### 2. Configure environment variables

Copy the example environment file and add your MongoDB connection string:

```bash
cp server/.env.example server/.env
```

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
```

Update `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/cloudops-tracker?retryWrites=true&w=majority
CORS_ORIGIN=http://localhost:5173
```

### 3. Seed sample data (optional)

Populates 6 realistic cloud services and 7 incidents spanning the past 14 days:

```bash
npm run seed
```

### 4. Run the application

Start both the Express API (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`) together:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:server
npm run dev:client
```

### 5. Build frontend for production

```bash
npm run build
```

## Testing

Two test suites are included using Node's built-in test runner (`node --test`) and Supertest:

```bash
# Fast unit, validation, middleware, security header & schema tests (< 1s)
npm test

# Full MongoDB CRUD + statusSync + MTTR integration tests
# Option A: Fast against a test database
TEST_MONGODB_URI="mongodb+srv://.../cloudops-test" npm run test:integration

# Option B: Isolated in-memory MongoDB (downloads ~600MB binary once)
npm run test:integration
```

Covered workflows:
- Health endpoint and MongoDB connection state
- Service validation, creation, duplicate slug protection (`409`), and deletion guard while open incidents exist
- Incident creation triggering automatic service status downgrade (`Major Outage`)
- Timeline status updates resolving incidents, computing MTTR, and restoring service status (`Operational`)
- Overview metrics aggregation (KPIs & 14-day series)
- Invalid ObjectId handling (`400`), unknown routes (`404`), and safe regex escaping on search queries

## Screenshots

> Add captured screenshots inside `docs/screenshots/` and link them below before submission.

- Overview Dashboard: `docs/screenshots/overview.png`
- Incidents List & Timeline Drawer: `docs/screenshots/incidents.png`
- Service Catalog: `docs/screenshots/services.png`
- Public Status Page: `docs/screenshots/public-status.png`

## AI Development Experience (Code0)

> This project is configured to use the **Code0 VS Code Extension** (`frigga.code0`). See [CODE0_TASKS.md](./CODE0_TASKS.md) for the guided 4-task workflow. Complete these tasks in VS Code with Code0 and replace the placeholders below with your actual observations and verification results before submitting.

| # | Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | Codebase understanding & architecture review (`statusSync.js` + `incidentController.js`) | _[Add your real observation]_ | _[Add what you checked manually]_ | _[Outcome]_ |
| 2 | Add CSV export feature for filtered incidents on `IncidentsPage.jsx` | _[Add your real observation]_ | _[Add what you checked manually]_ | _[Outcome]_ |
| 3 | Edge-case validation & error handling review (`incidentValidator.js` / `errorHandler.js`) | _[Add your real observation]_ | _[Add what you checked manually]_ | _[Outcome]_ |
| 4 | Expand automated tests in `server/tests/api.test.js` (e.g., reopening resolved incident & moving incident across services) | _[Add your real observation]_ | _[Add what you checked manually]_ | _[Outcome]_ |

## Known Limitations

- **No authentication / RBAC yet**: Intended as a single-team internal console for the scope of this assessment. Production deployment should add JWT/OAuth authentication and role-based access control.
- **Polling / manual refresh instead of WebSockets**: Dashboard updates on user actions and manual refresh; Socket.IO or SSE would enable live multi-user updates.
- **Single region / no automated uptime probes**: Incident logging is manual; integrating scheduled HTTP health checks or webhook alerts (PagerDuty/Grafana) is a natural next step.
- **Seed script resets existing data**: `npm run seed` clears `Service` and `Incident` collections before inserting sample records, so avoid running it against production data.

## Author

**Damarla Rajeev Nandan**  
GitHub: [@Rajeev91691](https://github.com/Rajeev91691) • Portfolio: [rajeevnandan.rweb.site](https://rajeevnandan.rweb.site)
