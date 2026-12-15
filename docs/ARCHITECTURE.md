# CloudWaste Architecture

> Implementation reference for the verified CloudWaste application. Phase headings trace development. See [deployment and migration](#migration-and-deployment), [API contracts](API.md) and [final regression evidence](TESTING.md#step-54-final-comprehensive-regression-14-december-2026).

## Overview

CloudWaste is a MERN-stack (MongoDB, Express.js, React.js, Node.js) Cloud Resource Waste Analyzer and Cost Optimization Platform.

## Backend Layering

- `backend/src/routes/` — Express route definitions and middleware attachment.
- `backend/src/validation/` — `express-validator` request validation schemas.
- `backend/src/controllers/` — HTTP request/response handlers.
- `backend/src/services/` — Business logic, ownership checks, and database operations.
- `backend/src/models/` — Mongoose schemas and indexes.
- `backend/src/middleware/` — JWT authentication (`auth.js`), validation (`validate.js`), rate limiting (`rateLimit.js`), and centralized error handling (`errorHandler.js`).
- `backend/src/utils/` — `AppError`, `normalizeToUtcMidnight`, and MongoDB duplicate-key helpers.

## API Endpoints

### Health
- `GET /api/health` — Returns service and database connection status.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Registers a user (`name`, `email`, `password`), hashes password with `bcrypt`, returns `{ user, token }`.
- `POST /api/auth/login` — Authenticates credentials and returns `{ user, token }`.
- `GET /api/auth/me` — Protected; returns authenticated `{ user }`.

### Resources (`/api/resources`, Protected)
- `GET /api/resources` — Lists authenticated user's resources with `page`, `limit`, `search`, `cloudProvider`, `resourceType`, and `environment` filters.
- `GET /api/resources/:id` — Returns a single owned resource.
- `POST /api/resources` — Creates a resource owned by `req.user.id` (mass-assignment protected).
- `PUT /api/resources/:id` — Updates an owned resource.
- `DELETE /api/resources/:id` — Cascade-deletes the resource along with its associated `UsageMetric` and `Recommendation` documents.

#### Resource deletion
The owner check writes the same resource document used to coordinate analysis, metric writes and status changes. One session deletes owned metrics, active and historical recommendations, then the parent sequentially. A failure rolls back the transaction. A concurrent writer either commits before the deletion or must recheck the parent on retry.

### Historical Usage Metrics (`/api/resources/:id/metrics`, Protected)
- `GET /api/resources/:id/metrics` — Lists chronological metrics with optional `startDate` and `endDate` filters (normalized to UTC midnight).
- `POST /api/resources/:id/metrics` — Creates a daily metric; returns `409` on duplicate `(resource, date)`.
- `POST /api/resources/:id/metrics/bulk` — Validates and imports up to `100` metrics (`MAX_BULK_METRICS = 100`) using transactional duplicate partitioning and `insertMany`. Reports `insertedCount`, `failedCount`, and `errors` (`201` if all succeed, `207` on partial success, `409` if all fail).
- `DELETE /api/resources/:id/metrics/:metricId` — Deletes a specific metric belonging to an owned resource.


## Phase 03, Step 3.1 – Statistical Analysis Engine

### Modules
- `backend/src/config/analysisThresholds.js` — Centralized heuristic defaults (`ANALYSIS_WINDOW_DAYS: 30`, `MIN_REQUIRED_DAYS: 7`, `LOW_CPU_THRESHOLD_PERCENT: 20`, `LOW_MEMORY_THRESHOLD_PERCENT: 30`, `HIGH_CPU_THRESHOLD_PERCENT: 80`, `HIGH_MEMORY_THRESHOLD_PERCENT: 85`, `MIN_COMPLETENESS_PERCENT: 70`).
- `backend/src/utils/statistics.js` — Pure, framework-independent statistical functions (`mean`, `min`, `max`, `percentile`, `p95`, `populationStdDev`, `percentage`).
- `backend/src/services/utilizationAnalysis.service.js` — `analyzeHistoricalUtilization(records, options)` for historical CPU and memory utilization analysis.

### Formulas & Behavior
- **Percentile / P95 Formula (Linear Interpolation):**
  - Sort values ascending: `sorted`.
  - `index = (p / 100) * (N - 1)`
  - `result = sorted[floor(index)] + (index - floor(index)) * (sorted[ceil(index)] - sorted[floor(index)])`
- **Analysis Window Boundaries:**
  - `endDate` is normalized to UTC midnight (`00:00:00.000Z`).
  - `startDate = endDate - (windowDays - 1) days` (inclusive), covering `windowDays` calendar days (default `30`).
  - Records outside `[startDate, endDate]` are excluded.
- **Completeness Formula & Missing-Data Behavior:**
  - `dataCompletenessPercent = (availableDays / expectedDays) * 100`
  - Missing days are **never** treated as `0%` utilization; they are excluded from statistical averages/percentiles and counted in `missingDays`.
  - `hasMinimumData` (`availableDays >= 7`) and `isReliableForOptimization` (`hasMinimumData && dataCompletenessPercent >= 70`) distinguish insufficient data from genuinely low utilization.


## Phase 03, Steps 3.2 & 3.3 – Classification & Recommendation Engine

### Deterministic Classification Precedence
1. `INSUFFICIENT_DATA` — `availableDays < 7` or `dataCompletenessPercent < 70%`
2. `OVERLOADED` — Sustained high CPU (`mean >= 75%` or `>= 50%` high-CPU days) or sustained high memory (`mean >= 80%` or `>= 50%` high-memory days)
3. `BURSTY` — Significant spikes (`max >= 80%` CPU / `85%` memory, `P95 >= 80%` / `85%`, `highUtilizationDays > 0`, or `stdDev >= 20%`) without sustained overload
4. `IDLE` — `mean CPU < 5%`, `mean memory < 10%`, `P95 CPU < 10%`, `P95 memory < 20%`, and `>= 90%` joint low-utilization days
5. `UNDERUTILIZED` — `mean CPU < 20%`, `mean memory < 30%`, `P95 CPU < 40%`, `P95 memory < 50%`, and `0` high-utilization days
6. `HEALTHY` — All remaining resources

### Recommendation, Confidence & Risk
- `backend/src/services/recommendation.service.js` generates advisory-only (`advisoryOnly: true`) recommendations with evidence-based explanations.
- **Heuristic Confidence Score (`0–100`):** Combines data completeness (up to `70` pts) and signal clarity (up to `30` pts); capped at `45` for `INSUFFICIENT_DATA`. It is a heuristic indicator, not a calibrated probability.
- **Risk Assessment:** `Production` environments elevate `IDLE` to `High` risk and `UNDERUTILIZED` to `Medium` risk with explicit warnings.


## Phase 03, Step 3.4 – Cost Optimization & Savings Engine

### Pricing Catalogue (`backend/src/config/pricingCatalogue.js`)
- Local illustrative demonstration catalogue covering **AWS EC2** (`us-east-1`, 7 instances), **Microsoft Azure Virtual Machines** (`eastus`, 6 instances), and **Google Cloud Compute Engine** (`us-central1`, 6 instances).
- Monthly cost = `hourlyCostUsd * 730`. Explicitly labelled as illustrative demonstration pricing (excludes storage, networking, licensing, and live provider rates).

### Rightsizing & Capacity Projection (`backend/src/services/rightsizing.service.js`)
- `projectedCpu = currentCpu * (currentVcpu / candidateVcpu)`
- `projectedMemory = currentMemory * (currentMemoryGb / candidateMemoryGb)`
- Safety limits: `projectedP95Cpu <= 70%`, `projectedP95Memory <= 75%`, `projectedMaxCpu <= 90%`, `projectedMaxMemory <= 90%`.
- Selects the lowest-cost compatible candidate in the same provider and region within the same family and CPU architecture.

### Savings, Priority Score & Effort (`backend/src/services/costOptimization.service.js`)
- `monthlySavings = max(0, currentMonthlyCost - estimatedOptimizedMonthlyCost)`
- `annualSavings = monthlySavings * 12`
- `savingsPercent = currentMonthlyCost > 0 ? (monthlySavings / currentMonthlyCost) * 100 : 0`
- **Priority Score (`0–100`):** Weighted sum of savings impact (35 pts), savings % (20 pts), confidence (25 pts), risk adjustment (+15 Low, +8 Medium, -10 High), and effort bonus (+5 Low, +2 Medium, 0 High).
- **Implementation Effort:** `Low`, `Medium`, or `High` based on classification, environment (`Production` increases effort), and instance compatibility.


## Phase 03, Step 3.5 – Analysis Orchestration, Dashboard & Demo Dataset

- **Analysis Orchestration (`analysisOrchestration.service.js`):** Connects `utilizationAnalysis`, `classification`, `recommendation`, `rightsizing`, and `costOptimization`. Repeated runs update unchanged active recommendations in-place or archive (`isActive: false`) materially changed ones before creating a new `Pending` active recommendation.
- **Dashboard Aggregation (`dashboard.service.js`):** Aggregates only `isActive: true` recommendations, separates `rightsizingMonthlySavings` from `conditionalIdleMonthlySavings`, and distinguishes estimated (`Pending`/`Accepted`) from `userMarkedImplementedMonthlyEstimate` (`Implemented`).
- **Synthetic Demo Dataset (`demoDataset.js` & `demo.service.js`):** 12 deterministic seeded resources across AWS, Azure, and GCP (2 per classification) with 30 days of relative UTC metrics (3–4 days for `INSUFFICIENT_DATA`). `POST /api/demo/seed` is idempotent per user via `demoKey` and never modifies manual resources.


## Phase 04, Step 4.1 – Frontend Design System, Layout & Authentication

- **Design Tokens & Typography:** Centralized in `frontend/src/index.css` (`#0B111C` canvas, `#101826` sidebar, `#151F2E` panels, `#263345` borders, `#56C7DF` primary cyan, `#9B8AFB` secondary, `#34D399` savings) with `IBM Plex Sans` and `IBM Plex Mono` (`tabular-nums`).
- **Authentication & JWT Storage:** `AuthContext` (`frontend/src/context/AuthContext.jsx`) + Axios interceptors (`frontend/src/services/api.js`) store the JWT in `localStorage` (`cloudwaste_token`) for session restoration via `GET /api/auth/me`.
  - **Session limitation (CW21).** Same-origin scripts can read the stored token. A copied token remains valid until expiry even after local sign-out.


## Phase 04, Step 4.2 – Functional Dashboard & Data Visualization

- **Heatmap Aggregation Endpoint (`GET /api/dashboard/heatmap`):** Added bounded (`days <= 30`, `limit <= 25`), authenticated, ownership-scoped endpoint in `dashboard.service.js` to avoid N+1 metric requests from the dashboard.
- **Dashboard Components (`frontend/src/components/dashboard/`):**
  - `KpiCards.jsx` — Monthly spending, estimated monthly/annual savings (with rightsizing vs. conditional idle breakdown), and resources requiring review.
  - `ProviderComparisonChart.jsx` — Recharts grouped bar chart for AWS, Azure, and GCP spend vs. estimated savings.
  - `ClassificationDonutChart.jsx` — Recharts donut chart with total analyzed count in the center and all 6 classifications.
  - `UtilizationHeatmap.jsx` — 30-day UTC grid with CPU/Memory toggle, keyboard-accessible tooltips, distinct `No Data` styling vs. `0%`, and click-through to `/resources/:id`.
  - `OpportunitiesTable.jsx` — Top active opportunities sorted by priority score.


## Phase 04, Step 4.3 – Resource Inventory & Detailed Resource Analysis

- **Resource Inventory (`ResourcesPage.jsx` & `ResourceFormModal.jsx`):** Full CRUD against `/api/resources`, server-side search, filtering and sorting before pagination, `DEMO` vs. manual resource distinction, `Not Analyzed` status for unanalyzed resources, and illustrative pricing catalogue quick-fill.
- **Resource Details (`ResourceDetailsPage.jsx`):**
  - `UtilizationCharts.jsx` — 30-day UTC CPU & Memory Recharts line charts with threshold reference lines and `connectNulls={false}` (missing days remain gaps).
  - `StatisticalBreakdown.jsx` — Mean, min/max, P95, population std dev, low/high days, and completeness meter.
  - `AnalysisInspector.jsx` — Classification, evidence-based explanation, heuristic confidence, risk, effort, priority score, and warnings.
  - `CapacityComparison.jsx` — Before/after instance comparison with projected P95/Max utilization and savings.
  - `ManualMetricsSection.jsx` — Add/delete daily UTC metrics with `409` duplicate-day handling and stale-analysis banner.


## Phase 04, Step 4.4 – Optimization Center & Interactive Savings Simulator

- **Optimization Center (`OptimizationPage.jsx`):** Connects to `GET /api/recommendations`, `GET /api/dashboard/summary`, `POST /api/analysis/run`, and `PATCH /api/recommendations/:id/status`. Supports filtering by resource name, provider, classification, risk, effort, and status, plus sorting by priority, savings, and analysis date.
- **Interactive Savings Simulator (`SavingsSimulatorPanel.jsx`):** Client-side advisory scenario over eligible (`Pending` / `Accepted`, `estimatedMonthlySavings > 0`) recommendations, calculating selected monthly/annual savings, rightsizing vs. conditional idle breakdown, projected monthly spend, and high-risk/production warnings.
- **Recommendation Details (`RecommendationDetailModal.jsx`):** Reuses `AnalysisInspector` and `CapacityComparison` with confirmation-gated status updates.


## Phase 04, Step 4.5 – CSV Data Import, Pricing Catalogue & Settings

- **CSV Data Import (`ImportPage.jsx`):** Uses `papaparse` to parse `resource_id,date,cpu,memory` CSVs (max `2 MB`, max `1,000` rows), validates ownership against user resources, normalizes dates to UTC, detects intra-file duplicates, and sends bounded batches (`100` records) to `POST /api/resources/:id/metrics/bulk` with `207` partial-success reporting and downloadable rejected-row CSVs.
- **Pricing Catalogue (`CataloguePage.jsx`):** Displays all `19` illustrative backend catalogue entries with search, provider/region/family/vCPU/memory filters, sorting, and one-click `ResourceFormModal` pre-fill.
- **Settings (`SettingsPage.jsx`):** Displays authenticated account info, workspace summary, analysis methodology, and application limitations.

## Phase 05 Step 5.3.1 — recommendation integrity

### Migration and deployment

Both packages import [shared/metricDate.mjs](../shared/metricDate.mjs). Run the API on a transaction-capable replica set or sharded cluster supporting the owner/resource unique key. There is no standalone fallback. The configured deployment reported a replica set with sessions. Existing indexes included _id, owner, resource, isActive and owner/actionStatus/priorityScore. None conflicted. MongoDB initially had zero duplicate active groups. The migration added the index and a second read confirmed it.

For another deployment, stop writers and take a restorable backup. From backend with the intended connection configured, run the following commands in order. Inspect the dry run before applying.

```powershell
node scripts/reconcileRecommendations.js
node scripts/reconcileRecommendations.js --apply
node scripts/reconcileRecommendations.js
```

The dry run counts duplicate groups without building indexes. Apply keeps the latest analyzedAt per owner/resource, breaking ties by descending _id, and marks surplus active rows inactive. It preserves statuses, evidence and historical rows. Each group commits independently. The command then creates the unique ascending owner/resource index filtered to isActive=true. It never drops conflicting indexes. On error keep writers stopped, inspect conflicts, resolve their cause and rerun. Require duplicateGroups 0 and indexVerified true before restarting. API startup awaits Recommendation.init(). Reanalyze legacy records through the authenticated workspace after rollout. Legacy decisions without a revision and window are excluded until refreshed.

### Transactions and freshness

Analysis acquires a write on the resource by incrementing analysisFence, reads its metrics and current decision, then saves the decision using the same session. A changed classification or suggested instance archives the old row and starts Pending. Otherwise the existing ID and action status survive. The unique index permits multiple inactive rows. A rollback leaves the previous decision intact. Each analysis in a fleet run commits separately.

Snapshot transactions use majority writes. Transient conflicts and matching duplicate keys retry with jitter, up to eight attempts, rereading inputs and the winner each time. Unknown commit results retry the same commit up to three calls. Exhaustion and unexpected errors propagate. Resource edits atomically increment inputRevision on changes. Metric creation, deletion and imports use the same resource fence and increment inputRevision in the same transaction as successful writes. Bulk processing partitions existing and repeated dates before insert to avoid a duplicate aborting the entire transaction. Demo metrics use this path too. A duplicate-only batch leaves inputRevision unchanged.

A recommendation records inputRevision and analysisPeriod with its evidence. Freshness is evaluated on reads against current ownership, revision, UTC end day and financial consistency. Missing resources, missing provenance, inconsistent costs and stale decisions cannot contribute savings. Dashboard aggregation keeps at most the latest active row per resource. The optimization view excludes stale decisions and deduplicates by resource before selection. The detail view returns the saved analysis snapshot, including a custom window. The UI refreshes on route load, relevant actions, window focus and the next UTC midnight.

This conservatively invalidates edits outside the current window. Direct database writes bypass service revision tracking, though mismatched monthly cost is checked independently. Use application mutations for all changes. Already open clients do not receive server push updates. The procedure does not infer original dates of previously rolled-over records. Compare suspect historical rows against source files before correcting them.

## Step 5.3.2 - CSV and pagination

Inventory requests 25 results at a time. Name and cost ordering use MongoDB with an ID tie-breaker. For classification filtering or savings ordering the service joins active recommendation metadata to all matching owned resources, evaluates the same freshness logic as the dashboard, then filters, sorts and slices. Stale savings contribute zero to ordering. This derived path requires memory proportional to matching resources.

The optimization center walks bounded 100-item recommendation pages, verifies totals and distinct IDs, removes stale and duplicate resources, then searches, filters and sorts globally. It displays 25 rows at a time. Selections persist by recommendation ID across pages and filters. Select All Eligible adds all qualifying rows across the filtered pages without clearing earlier selections. Refresh prunes ineligible selections. Dashboard financial totals remain workspace-wide. This trades memory and startup requests for global selection and consistent local filtering. Offset pages are not a transactional snapshot. Detected changes in totals or repeated IDs fail the load so the user can retry.

CSV processing reads the bounded file, validates raw record boundaries alongside Papa Parse, and resolves distinct plausible IDs in owner-scoped batches. Lookup failure blocks preview. The shared metricDay validator still determines UTC day identity. Preview retains source values and physical start lines separately from normalized payloads. Each row enters either preview rejection or one resource-specific request batch. The importer verifies response indices and totals before assigning dispositions, continues after failed batches and uses fixed reason strings instead of copying server messages. There is no automatic retry of uncertain writes. The existing transactional bulk service advances inputRevision on actual inserts, including 207. Rejection reports, examples and templates share one quoted, formula-protected serializer.

## Step 5.3.3 compatibility and operational safeguards

Policy version 1 requires a known compute SKU, matching source capacity, identical provider, region, architecture and family, standard CPU behavior and overlapping workload tags. The target must cost less and reduce capacity without increasing either dimension. Evaluate unrounded linear projections against inclusive CPU/memory P95 limits of 70/75% and maximums of 90/90%. Choose the cheapest passing candidate or keep the current size with exclusion reasons. Prices remain illustrative at 730 hours/month.

The current catalogue distinguishes [M5](https://aws.amazon.com/ec2/instance-types/m5/) and [R5](https://aws.amazon.com/ec2/instance-types/r5/) from credit-based [T3](https://aws.amazon.com/ec2/instance-types/t3/), [Azure B](https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/general-purpose/bv1-series) from [D](https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/general-purpose/dsv3-series) and [E](https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/memory-optimized/ev3-esv3-series), and [Google shared-core E2](https://docs.cloud.google.com/compute/docs/general-purpose-machines) micro, small and medium from standard E2 and N2. Architecture applies only to listed SKUs. Daily samples cannot establish credit balance, burst duration, surplus charges or intraday peaks. Exclude credit-based and shared-core sources and targets. Tags are a coarse screen. Review I/O, latency, software, licensing and actual demand before migration, especially in production. Confidence is a heuristic out of 100. It provides no probability or guarantee of migration success or savings.

Underutilized decisions predating this policy require reanalysis. Changes in source configuration, classification, policy or target can archive the old decision and start a new Pending decision. Legacy rows without a configuration key may also be replaced. An unchanged decision retains its status. The status transaction checks ownership, active state and freshness and coordinates with replacement through the same resource write.

Environment loading precedes origin evaluation. Startup validates the MongoDB URI scheme, secret length, token lifetime, port and explicit production origins. API responses disable caching, MIME sniffing, framing and referrer disclosure. These headers apply to the API. The frontend sends bearer credentials to the configured API origin, clears matching unauthorized sessions and propagates sign-out across tabs. Logout removes local state without revoking issued tokens. [OWASP describes the XSS risk of local storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html). Same-origin script execution can still steal tokens. Use HTTPS and consider HttpOnly cookies with CSRF protection in a future session redesign.

## Step 5.3.4 reliability and delivery

### Demo identity and analysis

The partial unique index on Resource(owner, demoKey) covers isDemo=true and string keys only. The server awaits initialization of Resource, UsageMetric and Recommendation before listening. Check for existing duplicate demo identities before deployment. Group synthetic records by owner and demoKey and review groups with count greater than one alongside linked metrics and recommendation history. Back up and reconcile any conflicts with the owner before building the index. Startup can fail with conflicts. The application never automatically merges or removes these records. Deployments disabling automatic index creation must provision and verify the index separately.

Demo seeding uses an atomic insert-only upsert and rereads the winner only on the matching unique conflict. Daily inserts and analysis retain independent transactions, resource write coordination, freshness revisions and unique constraints. Empty or partial seeds recover on replay. Manual resources cannot claim demo identity through the public resource fields.

Workspace runs enumerate owned IDs and process at most three in parallel per request. Each analysis reads only the selected date range via the resource/date index, projects the required fields and commits its own decision. Detailed views request bounded chart and manual history. Overlapping requests can repeat work. The limit applies per request, not across processes. ID enumeration and full result responses still scale with workspace size. The UI allows two minutes for seed and workspace runs. No background queue, global snapshot or cancellation of committed writes is provided.

### Browser behavior

Route components load on demand. Recharts is shared by chart routes and the CSV parser loads with import. Suspense displays progress and a route error boundary provides reload after a failed chunk. Dashboard, inventory, optimization, catalogue and detail loads guard against older responses. Resource IDs key detail state. Dialogs use the browser modal top layer with explicit Tab wrapping, accessible names and focus restoration. Busy confirmations block cancellation.

Classification slices use unrounded counts. The legend and tooltip allocate 1,000 tenths of a percentage point by largest remainder with stable class-order ties. Equal groups can differ by 0.1 displayed point. Counts and slice angles remain equal.

Session restoration accepts only the current token's verified profile. A matching 401 clears the session. Retryable failures retain the token and withhold protected routes until verification. Logout propagates across tabs. CW21 remains open. Same-origin XSS can read localStorage. Tokens expire after the configured lifetime (default seven days). Local logout cannot revoke copied tokens. A future design could use short-lived in-memory access tokens, rotating Secure HttpOnly refresh cookies, CSRF protections and server-side revocation.
