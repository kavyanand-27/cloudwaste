# CloudWaste — Cloud Resource Waste Analyzer and Cost Optimization Platform

CloudWaste is a MERN-based FinOps application for reviewing the cost of cloud compute resources. It uses historical CPU and memory observations to explain utilization patterns, identify possible savings and compare proposed actions.

**Frigga Cloud Labs · Software Developer Intern technical assessment · Kavyanand J**

## Problem statement

Low average utilization can hide short periods of heavy demand. Missing observations can also make a resource appear idle. A useful cost review needs to show what the data supports and what still requires investigation.

## Proposed solution

CloudWaste compares daily observations with configured utilization thresholds, projects demand onto compatible instance sizes and estimates the monthly impact of selected actions. It uses manually entered or imported data and an illustrative pricing catalogue. It has no live cloud account connection, makes no infrastructure changes and cannot verify billing savings.

## Key features

- Manage account-specific AWS, Azure and Google Cloud resources and daily observations.
- Preview CSV imports, identify duplicate days and download rejected or uncertain rows.
- Follow the violet and lime spend stream from current monthly spending to projected spending, rightsizing and conditional idle savings. Switch between persistent dark and light themes on public and authenticated pages. Use arrow keys in the dashboard heatmap and Enter to open the selected resource.
- Inspect utilization charts, a daily heatmap, classification reasons and capacity projections.
- Prioritize recommendations, track user decisions and simulate savings across selected resources.
- Identify outdated analyses after resource or metric changes and exclude them from opportunities.

## Application screenshots

[View all 15 screenshots](#screenshots). To explore the same workflow locally, load the demo, open **Resource Inventory**, inspect **internal-api-dev**, then choose **Select All Eligible** in **Optimization Center**.

## Technology stack

| Layer | Technologies |
|---|---|
| Web | React, React Router, Vite, Tailwind CSS, Axios, Recharts, Papa Parse |
| API | Node.js, Express, express-validator, bcrypt, JSON Web Tokens |
| Storage | MongoDB, Mongoose |
| Verification | Vitest, Supertest, Oxlint, Playwright for browser checks |

## System architecture

The React client calls one Express API. The analysis engines are modules in the backend process.

```mermaid
flowchart TD
    UI["React frontend"] -->|Axios HTTP requests| API["Express REST API"]
    API --> MW["Authentication and validation middleware"]
    MW --> CT["Route controllers"]
    CT --> R["Resource and utilization services"]
    CT --> A["Analysis orchestration"]
    CT --> M["Recommendation management and dashboard"]
    A --> S["Statistical analysis"]
    S --> C["Classification"]
    C --> O["Rightsizing and cost optimization"]
    O --> P["Recommendation generation and persistence"]
    R --> DB[("MongoDB via Mongoose")]
    A --> DB
    P --> DB
    M --> DB
    V["Shared UTC metric date validation"] -.-> UI
    V -.-> MW
    V -.-> R
```

## Analysis methodology

1. **Measure demand.** The default window covers 30 UTC calendar days. Missing days lower completeness and never count as zero. CPU and memory summaries include mean, minimum, maximum, interpolated P95 and population standard deviation.
2. **Classify the resource.** Thresholds evaluate coverage, low and high utilization days, sustained demand and variability. The first matching class wins.
3. **Check capacity.** Scale observed P95 and peak demand by the ratio of current to proposed capacity. Candidates must be cheaper, smaller, compatible and in the same provider, region, architecture and family. Daily observations cannot establish CPU credit safety.
4. **Estimate and prioritize.** Separate rightsizing estimates from conditional idle shutdown savings. Priority combines potential savings, confidence, risk and implementation effort. Confidence is a heuristic score out of 100 and gives no probability of migration success.

| Classification in evaluation order | Interpretation |
|---|---|
| Insufficient Data | Too few observed days or inadequate coverage |
| Overloaded | Sustained high CPU or memory demand |
| Bursty | Spikes or substantial variability |
| Idle | Consistently minimal demand across both metrics |
| Underutilized | Low demand with headroom worth investigating |
| Healthy | No other rule matched |

See [architecture and thresholds](docs/ARCHITECTURE.md) for exact rules and workload limitations.

## Demonstration results

The synthetic dataset covers **3 providers**, **12 resources** and **307 daily observations**, with two resources in each of six classifications. The catalogue contains **19 illustrative instance prices**.

| Monthly scenario | USD |
|---|---:|
| Current spending | $839.74 |
| Rightsizing savings | $140.97 |
| Conditional idle savings | $121.48 |
| **Estimated monthly savings** | **$262.45** |
| Projected monthly spending | $577.29 |

Selecting all four eligible actions gives an estimated **31.25% reduction** and **$3,149.40 annual savings** if repeated for 12 months. Idle savings assume the workloads can safely be stopped. These figures describe the synthetic scenario only.

## Project directory structure

```text
backend/       Express API, models, analysis services, migration scripts and tests
frontend/      React application and Vite configuration
shared/        UTC calendar validation used by both packages
sample-data/   CSV template, examples and import instructions
docs/          Architecture, API, testing, independent audit and AI activity records
```

## Prerequisites

- Node.js 24 and npm. Tested with Node.js 24.12.0 and npm 11.6.2.
- MongoDB Atlas or a transaction-capable replica set or sharded cluster supporting the required unique indexes. Standalone MongoDB cannot run the transactional write paths.
- Clone the **entire repository**. Both packages import [shared/metricDate.mjs](shared/metricDate.mjs). Run the commands below from the repository root unless indicated otherwise.

## Installation and configuration

Install both locked dependency trees and create the backend environment file once.

```sh
cd backend
npm ci
[ -f .env ] || cp .env.example .env
cd ../frontend
npm ci
cd ..
```

In Windows PowerShell, replace the copy line with `if (-not (Test-Path .env)) { Copy-Item .env.example .env }`. Use `npm.cmd` if PowerShell restricts `npm`.

Edit `backend/.env` using the [backend example](backend/.env.example).

| Variable | Configuration |
|---|---|
| `MONGODB_URI` | Use your connection string with a database name. For Atlas, authorize your client IP and use a database user with the required permissions. |
| `JWT_SECRET` | Generate a private random value of at least 32 bytes. Never commit it. |
| `JWT_EXPIRES_IN` | Defaults to `7d`. Use a positive integer followed by `s`, `m`, `h` or `d`. |
| `PORT`, `NODE_ENV` | Use `5000` and `development` locally. |
| `CORS_ORIGIN` | Use `http://localhost:5173` for development. Multiple origins must be comma-separated, exact and free of paths or wildcards. |

For an existing database, review the [index and reconciliation instructions](docs/ARCHITECTURE.md) before starting. A fresh evaluator database is simplest.

## Running the application

Start the API and frontend in separate terminals from the repository root.

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

1. Check [API health](http://localhost:5000/api/health) and confirm `database.connected` is true.
2. Open [CloudWaste locally](http://localhost:5173), select **Get Started** and register.
3. Select **Load Synthetic Demo Data** on the empty dashboard. To use your own data, create a resource and follow the [CSV guide](sample-data/README.md).

## Production build and preview

For public hosting, follow the [Vercel, Render and MongoDB Atlas deployment guide](DEPLOYMENT.md). The commands below cover local preview.

For a local production-mode check, set `NODE_ENV=production` and `CORS_ORIGIN=http://127.0.0.1:4173` in the backend environment. Restart the backend with the production command.

```sh
cd backend
npm start
```

The frontend defaults to `http://localhost:5000/api`. For a different endpoint, copy [frontend/.env.example](frontend/.env.example) to `frontend/.env` and set `VITE_API_URL` before building. Vite embeds this public value in the browser bundle.

```sh
cd frontend
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local preview](http://127.0.0.1:4173). For hosting, serve `frontend/dist`, route API requests separately and fall back to `index.html` for React Router paths. Set the actual frontend origin in the API environment. This project has been verified locally. No public deployment is provided.

## API overview

Routes use the `/api` prefix. Health, registration and login are public. Other endpoints require a bearer token.

| Routes | Purpose |
|---|---|
| `/health`, `/auth` | Health, registration, sign-in and session verification |
| `/resources`, `/resources/:id/metrics` | Inventory and daily utilization, including bulk writes |
| `/analysis/run`, `/analysis/resources/:id` | Workspace and individual analysis |
| `/dashboard`, `/recommendations` | Summaries, heatmap and recommendation decisions |
| `/catalogue`, `/demo/seed` | Illustrative pricing and synthetic data |

See the [REST API reference](docs/API.md) for methods, payloads and partial-success responses.

## Automated testing and verification

After installing both packages, set `TEST_MONGODB_URI` in `backend/.env` to a disposable transaction-capable deployment with permission to create and drop isolated databases. Run `npm test` from `backend/`. Run `npm run lint` and `npm run build` from `frontend/`. Run `npm audit` and `npm audit --omit=dev` in each package.

| Final regression check | Recorded result |
|---|---|
| Automated suite | 162 passed across 19 files, zero failed or skipped |
| Browser journey | Final redesign verified with isolated synthetic workflows and six viewport sizes in both themes |
| Browser errors | Zero unexpected API failures or uncaught exceptions in the final run |
| Build, lint and dependencies | Build passed, zero lint errors or warnings, zero vulnerabilities reported by all four audits |
| MongoDB Atlas | Final read-only startup check passed with HTTP 200, replica-set sessions and the three required unique indexes. |
| Independent audit | 23 findings resolved, two mitigated with residual risk |

The [final regression](docs/TESTING.md#final-redesign-regression) used isolated local replica sets for all integration and browser writes. Atlas access was read-only. See [test evidence](docs/TESTING.md) and the [independent audit](docs/INDEPENDENT_AUDIT.md). These checks do not establish complete security or production-scale performance.

## AI-assisted development experience

| Tool | Contribution |
|---|---|
| ChatGPT | Planning, architecture discussion, implementation tasks, report review and submission preparation |
| Antigravity | Primary backend and frontend implementation, feature integration and initial browser verification |
| Code0 | Five VS Code activities covering consultation, test execution, source review and direct edits |
| Codex | Independent audit, defect remediation, security and database reliability improvements, regression testing and final verification |

Suggestions were checked against source code, worked examples and database behavior. For example, the existing P95 formula survived independent calculation, while concurrent analysis required a new database constraint and rollback tests.

## Code0 development activities

1. Reviewed duplicate daily observations and UTC date normalization.
2. Checked P95 interpolation on small datasets.
3. Reviewed concurrent recommendation persistence and database uniqueness.
4. Ran 115 non-integration tests across 13 files before and after replacing deprecated synchronous Mongoose assertions in two test files.
5. Reviewed frontend code, adjusted CSV download cleanup and dashboard refresh error handling, and reported rerunning build and lint.

The [five-activity record](docs/CODE0_USAGE.md) distinguishes the owner's account of Code0 work from [independent Codex verification](docs/TESTING.md#independent-verification-of-code0-activities-4-and-5). Codex ran the complete 162-test suite across 19 files on an isolated replica set and checked the frontend changes in Chrome.

## Security and data integrity

Account ownership checks protect resources and recommendations. Passwords are hashed with bcrypt and limited to 72 UTF-8 bytes. Unique indexes guard daily observations, active decisions and demo identity. Transactions coordinate related writes and deletion. Changes to analysis inputs invalidate stale estimates until reanalysis.

## Limitations and future improvements

- **Session exposure (CW21).** Same-origin XSS can read a token in localStorage. Logout clears local state without revoking copied tokens. A future session design could add short-lived access tokens and revocable HttpOnly refresh cookies with CSRF protection.
- **Workspace scale (CW23).** Three workers per request bound analysis concurrency. Overlapping requests can repeat work and result size grows with inventory. Larger deployments would benefit from workload measurements and incremental processing.
- **Workload evidence.** Daily samples can miss intraday peaks. Validate latency, I/O, credit behavior and actual provider pricing before acting on any recommendation.

## Supporting documentation

[Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Testing](docs/TESTING.md) · [Independent audit](docs/INDEPENDENT_AUDIT.md) · [Code0](docs/CODE0_USAGE.md) · [Frontend design and history](docs/FRONTEND_DESIGN.md) · [Frontend setup](frontend/README.md) · [Sample data](sample-data/README.md)

## Author

**Kavyanand J**


## Screenshots

| View | Theme | Preview |
| :--- | :--- | :--- |
| Landing Page | Dark | [01-landing-dark.png](docs/screenshots/public/01-landing-dark.png) |
| Landing Page | Light | [02-landing-light.png](docs/screenshots/public/02-landing-light.png) |
| Login | Dark | [03-login-dark.png](docs/screenshots/public/03-login-dark.png) |
| Register | Dark | [04-register-dark.png](docs/screenshots/public/04-register-dark.png) |
| Dashboard | Dark | [05-dashboard-dark.png](docs/screenshots/public/05-dashboard-dark.png) |
| Dashboard | Light | [06-dashboard-light.png](docs/screenshots/public/06-dashboard-light.png) |
| Resource Inventory | Dark | [07-resources-dark.png](docs/screenshots/public/07-resources-dark.png) |
| Resource Analysis | Dark | [08-resource-analysis-dark.png](docs/screenshots/public/08-resource-analysis-dark.png) |
| Optimization Center | Dark | [09-optimization-dark.png](docs/screenshots/public/09-optimization-dark.png) |
| Savings Simulator | Dark | [10-savings-simulator-dark.png](docs/screenshots/public/10-savings-simulator-dark.png) |
| Recommendation Inspector | Light | [11-recommendation-inspector-light.png](docs/screenshots/public/11-recommendation-inspector-light.png) |
| Settings | Light | [12-settings-light.png](docs/screenshots/public/12-settings-light.png) |
| CSV Import | Dark | [13-csv-import-dark.png](docs/screenshots/public/13-csv-import-dark.png) |
| Pricing Catalogue | Dark | [14-pricing-catalogue-dark.png](docs/screenshots/public/14-pricing-catalogue-dark.png) |
| Mobile Dashboard (474 × 1024 PNG) | Dark | [15-mobile-dashboard-dark.png](docs/screenshots/public/15-mobile-dashboard-dark.png) |
