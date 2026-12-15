# CloudWaste testing and verification

Start with [final regression results](#step-54-final-comprehensive-regression-14-december-2026) and [repository readiness](#step-55-production-and-repository-readiness-14-december-2026). Earlier financial figures and screenshot names document historical builds. The original images are retained locally pending publication review.

## Backend Testing (Vitest)

Install dependencies in both packages with npm ci first. Set TEST_MONGODB_URI to a disposable test replica set. See Step 5.3.3 for database isolation safeguards and Step 5.4 for the final results. Older sections record historical behavior. From the repository root, run the following commands.

```bash
cd backend
npm test
```

### Historical Test Results (Phase 03 Complete)
- **Command:** `cd backend && npm test`
- **Status:** Passed (**11 test files passed, 65 tests passed**, duration `24.20s`)
- **Test Files:**
  - `tests/health.test.js` — `1` passed
  - `tests/models.test.js` — `4` passed
  - `tests/usageMetric.unit.test.js` — `6` passed
  - `tests/usageMetric.integration.test.js` — `2` passed
  - `tests/api.integration.test.js` — `13` passed
  - `tests/statistics.test.js` — `6` passed
  - `tests/utilizationAnalysis.test.js` — `7` passed
  - `tests/classification.test.js` — `10` passed
  - `tests/recommendation.test.js` — `4` passed
  - `tests/costOptimization.test.js` — `6` passed
  - `tests/phase3_5.integration.test.js` — `6` passed

## Frontend Build Verification

Verify the production build from `frontend/`:

```bash
cd frontend
npm run build
```

### Phase 04, Step 4.1 Frontend Verification
- **Production Build (`cd frontend && npm run build`):** Passed in `2.39s` (`dist/index.html`, `dist/assets/index-Jlw6Kl1U.css`, `dist/assets/index-Dzuv7W6o.js`).
- **Live Browser Verification (`http://localhost:5173` + `http://localhost:5000`):**
  - Landing page rendered with `0` console errors.
  - Unauthenticated `/dashboard` redirected to `/login`; invalid credentials displayed `401` error alert.
  - Registration (`POST /api/auth/register`), session restoration on reload (`GET /api/auth/me`), mobile navigation drawer (`390x844`), and Sign Out verified.
  - Screenshots saved in `docs/screenshots/` (`01-landing.png` through `05-mobile-nav.png`).

### Phase 04, Step 4.2 Dashboard Verification
- **Backend Tests (`cd backend && npm test`):** `11` test files passed, `65` tests passed (includes `GET /api/dashboard/heatmap`).
- **Frontend Build (`cd frontend && npm run build`):** Passed in `4.45s`.
- **Live Browser Verification (`http://localhost:5173/dashboard`):**
  - Empty workspace state verified for fresh user, followed by `Load Synthetic Demo Data` (`12` resources, `$839.74` monthly spend, `$293.76` est. monthly savings, `$3,525.12` est. annual savings, `8 / 12` requiring review, all 6 classifications `2` each).
  - CPU/Memory heatmap toggle, `Run Analysis` refresh, and idempotent `Load Demo Data` reload verified with `0` console errors.
  - Screenshots saved in `docs/screenshots/08-dashboard-functional.png` and `docs/screenshots/09-dashboard-functional-full.png`.

### Phase 04, Step 4.3 Resource Inventory & Details Verification
- **Frontend Build (`cd frontend && npm run build`):** Passed in `2.29s`.
- **Live Browser Verification (`1440x900`):**
  - `/resources`: Loaded all `12` demo resources with `DEMO` badges; search, provider filter, and sorting verified.
  - Resource CRUD: Created `test-vm-43`, verified `Not Analyzed`, added/deleted manual metric (`2026-12-13`), verified `409` duplicate-day rejection, ran analysis (`INSUFFICIENT_DATA`), and deleted `test-vm-43` cleanly.
  - `/resources/:id` (`[Demo] internal-api-dev`): Verified 30-day CPU/Memory charts, `UNDERUTILIZED` Analysis Inspector (`95%` confidence, `69/100` priority), Capacity Comparison (`m5.xlarge` -> `t3.large`, `$79.42/mo` savings), and `100.0%` completeness (`0` console errors).
  - Screenshots saved in `docs/screenshots/10-resource-inventory.png` and `docs/screenshots/11-resource-details.png`.

### Phase 04, Step 4.4 Optimization Center Verification
- **Frontend Build (`cd frontend && npm run build`):** Passed in `2.17s`.
- **Live Browser Verification (`1440x900`):**
  - Loaded all `12` active recommendations sorted by priority descending.
  - Verified classification filtering (`UNDERUTILIZED` → `2` rows) and simulator `Select All Eligible` (`4` actions, `$293.76/mo`, `$3,525.12/yr`, `$545.98` projected spend, `-35.0%`).
  - Verified `RecommendationDetailModal` and `Accepted` → reload persistence → `Pending` restore with `0` console errors.
  - Screenshots saved in `docs/screenshots/12-optimization-simulator.png` and `docs/screenshots/13-recommendation-modal.png`.

### Phase 04, Step 4.5 Import, Catalogue & Settings Verification
- **Frontend Build (`cd frontend && npm run build`):** Passed in `2.10s`.
- **Live Browser Verification (`1440x900`):**
  - `/import`: Verified drag-and-drop UI and `Download Template` (`cloudwaste-utilization-template.csv`).
  - `/catalogue`: Loaded `19` instances with illustrative pricing disclaimer; verified `Provider = AWS` (`7` instances) and `Price (High-Low)` sorting.
  - `/settings`: Verified Account Information, Workspace Information (`12` resources), Analysis Methodology, and Application Limitations (`0` console errors, `0` failed requests).
  - Screenshots saved in `docs/screenshots/14-data-import.png`, `docs/screenshots/15-pricing-catalogue.png`, and `docs/screenshots/16-settings.png`.

### Phase 04, Step 4.6 Final Visual & Responsive Verification
- **Frontend Build (`cd frontend && npm run build`):** Passed in `2.28s`.
- **Responsive Verification (`/dashboard`):** `1920x1080`, `1440x900`, `1280x720`, `768x1024`, and `390x844` verified with `0` horizontal overflow and `0` console errors.
- **Table Fit (`1440x900`):** All 9 columns on `/resources` and `/catalogue` fit cleanly without clipping.
- **Final Screenshots:** Saved under `docs/screenshots/final/` (`dashboard-1440x900.png`, `dashboard-mobile-390x844.png`, `resources-1440x900.png`, `optimization-1440x900.png`, `catalogue-1440x900.png`).

## Step 5.3.1 verification — 13 December 2026

The original run used a manual URI override. Step 5.3.3 supersedes that setup with automatic database isolation.

From frontend, run `npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)"` and `npm.cmd run lint`. Output was filtered for test summaries, errors, warnings and bundle sizes. Build artifacts went to a temporary directory.

| Verification | Actual result |
|---|---|
| Original suite after backend edits | 65/65 passed, 11 files, 35.30 s |
| Targeted final | 23/23 passed, 2 files, 46.42 s |
| Complete final | 88/88 passed, 13 files, 48.98 s |
| Vite production | Exit 0, 2.68 s, 2,925 modules, JS 948.10 kB (276.83 kB gzip). Existing >500 kB chunk warning remains. |
| Frontend lint | Exit 0, nine warnings, zero errors |
| Migration | Configured deployment preflight 0 duplicate groups, index absent. Applied the index. Read-only verification returned duplicateGroups 0 and indexVerified true. |

An initial targeted run passed 20/21. The clock-expiry fixture could modify an archived record because its update omitted isActive. It now targets the active row and checks modifiedCount. Two additional tests cover migration and transactional rollback.

The 15 calendar cases exercise the shared parser and actual CSV preview function. Eight integration tests cover reconciliation, HTTP races with two and four requests, database index enforcement, injected save failure after real archival, stale inputs and custom windows, simultaneous edits and analysis, both date endpoints, and demo API totals. The same suite imports the simulator eligibility and deduplication helpers. Full browser rendering, file selection, midnight timer behavior and live failover remain untested. Existing rate-limit import deprecation and frontend warnings were outside scope.

For the separate audit reproduction, use the database and concurrency probe in INDEPENDENT_AUDIT.md with the setup date changed from 2026-02-30 to 2026-03-02. The actual response sequence was 403, 201, 207 (30 inserted, one duplicate), 409 and 400. Parallel analysis returned one active record and $60.74 monthly savings. Direct zero-cost update reduced monthly and annual savings to zero. The persisted demo and separate calculation agreed with all four prior amounts.

## Step 5.3.2 - 13 December 2026

Use the isolated PowerShell setup in Step 5.3.1 above for each backend run. Install both packages' locked dependencies before testing since the suite imports the actual frontend parser and Papa Parse. The new integration file also allocates a random database and checks the connected name before dropping its fixture database.

| Command from package directory | Observed result |
|---|---|
| backend: npm.cmd test -- tests/csv.test.js | 27 passed |
| backend: npm.cmd test -- tests/csv.test.js tests/pagination.integration.test.js | 29 passed across 2 files in 14.51 s |
| backend: npm.cmd test | 117 passed, 15 files, 49.37 s. Includes all 88 previous checks and the persisted demo baseline. |
| frontend: npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)" | Exit 0, 2.60 s, 2,928 modules, JS 951.95 kB (278.65 kB gzip), existing large chunk warning |
| frontend: npm.cmd run lint | Exit 0, eight warnings, no errors |

CSV tests cover missing, extra and duplicate columns, malformed quotes, BOM, blank physical lines, zero, invalid dates, 1,000-row limit, all-invalid reports, original line numbers, formula prefixes, quoted output, failed requests, uncertain responses, 100-row batches and bounded ID resolution. Transport, driver-style partial errors and inconsistent response indices were simulated. Real Supertest/MongoDB calls covered mixed insertion, replay and persisted freshness.

The pagination fixture creates 106 owned resources and 106 active recommendations with one stale decision plus one archive. A second account supplies an inaccessible resource. Tests check inventory paging, classification and savings ordering, search, query bounds, owner-scoped lookup, 403 on a foreign write, recommendation order and cross-page selection. Selecting every current eligible resource yielded 105 selections and $5,669 monthly, matching the dashboard.

Headless Chrome via Playwright exercised an in-memory Vite build on loopback with the real API and isolated database. The harness supplied an authenticated session and same-origin API routing. An initial build-output shape assumption and incorrect harness MIME types were corrected before the successful runs. Verified page 5, search reset, deleting six test rows to return to page 4 of 4, two simulator selections across pages totaling $107, filtered paging reset, upload, one confirmed write, two downloaded rejection records with a protected formula marker, a template download and an all-invalid preview. No uncaught page errors occurred. External resource requests were deliberately blocked and generated browser network warnings. No spreadsheet application, live network interruption, production CORS or login interaction was tested in this browser run.

## Step 5.3.3 verification, 14 December 2026

Run from backend with TEST_MONGODB_URI pointing to an isolated transaction-capable deployment. If absent, the test helper uses MONGODB_URI for the deployment only. Every integration suite overrides dbName with cw_test_ and 24 random hex characters, rejects configured database names, checks the connected name and verifies the leased database handle before dropping it. Vitest uses an ephemeral JWT secret. The application connector rejects test execution. No shared index synchronization is needed. Use credentials restricted to disposable databases. An interrupted worker may leave a temporary database.

The hosted connection failed TLS negotiation during initial setup (86 passed, 31 skipped, five file setup failures). Final checks used a temporary MongoDB 7.0.24 single-member replica set on loopback with real indexes and transactions. The server was stopped after verification.

| Directory | Command | Final result |
|---|---|---|
| backend | `npm.cmd test -- tests/security.test.js tests/compatibility.test.js tests/reliability.integration.test.js` | 33/33 across 3 files in 11.41 s |
| backend | `npm.cmd test` | 150/150 across 18 files in 20.59 s including all 117 previous cases |
| frontend | `npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)"` | Passed in 4.51 s, 2,928 modules, JS 953.10 kB (278.97 kB gzip), chunk warning |
| frontend | `npm.cmd run lint` | Exit 0, eight warnings |
| both separately | `npm.cmd audit` and `npm.cmd audit --omit=dev` | Zero reported in all four final audits |
| backend | `npm.cmd install --save-dev --save-exact nodemon@3.1.11 --ignore-scripts --no-fund`, `npm.cmd ls minimatch`, `npm.cmd run dev -- --version` | nodemon 3.1.11 with minimatch 3.1.5 |

A Node stdin watcher probe initially ran into sandbox restart and Windows cleanup limitations. Outside the sandbox nodemon detected an edit and restarted a running disposable fixture with a new process ID. No live application database was used.

Headless Chrome via Playwright used a production Vite build in memory, same-origin loopback API, random account and separate test database. Registration, sign-out, login, seeding, dashboard estimates, Select All Eligible, both new targets, credit and safety explanations, marking internal-api-dev Implemented ($70.08 user estimate, $192.37 outstanding) and deleting it (11 remaining) passed with no uncaught page errors. External requests were blocked. Cross-origin preflight and denial were tested through HTTP in a fresh production-mode process. External fonts, cross-tab interaction, hosted deployment and live provider behavior were not verified.

## Step 5.3.4 verification, 14 December 2026

Node 24.12.0 and Windows PowerShell. Integration tests used TEST_MONGODB_URI injected by a temporary loopback MongoDB 7.0.24 single-member replica set. The launcher used a cached mongodb-memory-server-core installation outside the project. Each suite retained its guarded random database. An earlier synchronous launcher stalled with database setup timeouts and was stopped. The final launcher drained child output asynchronously and stopped its server on completion. No hosted records were used.

| Directory | Command | Result |
|---|---|---|
| backend | `npm.cmd test -- tests/delivery.test.js tests/reliability.integration.test.js` | 23 passed in 2 files, 5.10 s |
| backend | `npm.cmd test` | 162 passed in 19 files, 6.95 s. All 150 prior cases plus 12 new cases. Zero failed or skipped. |
| frontend | `npm.cmd run lint` | Oxlint exit 0, zero warnings and errors, down from eight warnings. No rule suppression. |
| frontend | `npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)"` | Exit 0, Vite 8.4.2, 2,933 modules, 1.11 s. Size check repeated in 4.66 s. No large chunk warning. Temporary output paths can trigger Vite's external directory notice. |
| both, separately | `npm.cmd audit` | Both reported zero vulnerabilities. |
| temporary source copy | `npm.cmd ci --no-audit --no-fund --ignore-scripts` in each package | 192 backend and 111 frontend packages installed. Backend app and bcrypt imported. Frontend production build passed in 889 ms. No .env or existing node_modules copied. Temporary copy removed. |

The older pagination fixture cloned a single synthetic demo key 106 times. The 106 inventory rows are now manual resources without reserved demo keys. All original pagination assertions remain.

### Production JavaScript

Decimal kB using Vite's printed sizes. Totals sum rounded per-file output. The original entry was the only JS bundle. The landing page now loads the entry, LandingPage and arrow-right. Route-level imports defer charts, CSV parsing and other pages.

| Measure | Step 5.3.3 raw / gzip | Step 5.3.4 raw / gzip |
|---|---|---|
| Entry | 953.10 / 278.97 | 347.19 / 113.15 |
| Initial landing load | 953.10 / 278.97 | 354.13 / 115.66 |
| Largest single chunk | 953.10 / 278.97 | 400.63 / 114.12 (CartesianChart) |
| All JavaScript | 953.10 / 278.97 | 969.38 / 300.16 (28 files) |

Cumulative size rose with additional behavior, loader code and separate compression. A direct file count gave 969,526 bytes before compression. The chart dependency remains substantial on dashboard and detail pages. No warning threshold was changed.

### MongoDB and browser evidence

Node stdin probes used the local replica set. Starting `node src/server.js` with an ephemeral port and fresh database produced HTTP 200 and database.connected=true on GET /api/health. Listing indexes verified unique owner/demoKey and owner/resource partial indexes and the unique resource/date index. Two simultaneous full runs over 106 manual resources with 3,180 daily observations took 765 ms combined in one local service probe. Each reported 106 successes and zero failures, leaving 106 active decisions. This timing is environment-specific.

The separate read-only Atlas probe disabled automatic collection and index creation, preserved TLS verification and attempted connection with an eight-second selection timeout. MongooseServerSelectionError reported ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR on all three hosts. Startup, health, transaction capabilities and indexes on Atlas remain unverified. Check cluster availability, the approved client IP list, SRV DNS resolution, outbound connectivity, local clock and certificate trust, VPN or proxy TLS interception and client compatibility. Retry from an approved network before checking hello, health and listIndexes. No network rule or certificate setting changed.

Headless Chrome with Playwright used an in-memory production build, loopback API, disposable database and random account. The final run passed with zero uncaught page errors. External requests were blocked. Checks included:

- Landing, 404, login, registration, dashboard, inventory, valid and invalid resource links, detail refresh, optimization, import, catalogue and settings. Repeated seed reported zero new and 12 existing. Double-clicking analysis sent one workspace request. Individual analysis succeeded.
- All six legend items, counts, 100.0% total and no horizontal document overflow at 1440, 390 and 320 pixels. A real pointer hover verified tooltip percentage at desktop width. An earlier narrow heatmap overflow was fixed by wrapping the key.
- Mobile drawer Escape, focus entry, Shift+Tab and Tab wrapping, create/edit forms, deletion confirmation, nested status confirmation, topmost Escape, blocked Escape during a delayed PATCH and opener restoration.
- Reversed inventory replies, failed resource and metric deletion, failed recommendation PATCH, catalogue and Settings retry, offline and 503 session restoration without protected content, 401 logout, login and cross-tab logout. Intercepted HTTP errors used synthetic responses.
- No physical mobile hardware, screen reader certification, hosted browser deployment or live billing verification. The browser harness was an ad hoc verification run. Automated unit and integration cases remain in the repository.

## Step 5.4 final comprehensive regression, 14 December 2026

Application source and package versions stayed frozen. These results supersede the earlier Atlas connectivity outcome. The previous reports remain historical records.

### Environment and commands

Windows PowerShell and Node 24. Probes and browser checks ran through `node --input-type=module -` from backend using temporary stdin harnesses. The API startup probe imported src/server.js with Mongoose autoCreate and autoIndex disabled and bound the HTTP listener to an ephemeral loopback port. The configured Atlas connection succeeded with TLS verification enabled. GET /api/health returned 200 and database.connected=true. The hello response confirmed replica-set membership and sessions. A snapshot transaction read only an ID projection and was explicitly aborted. Listing existing indexes confirmed all three unique keys.

| Collection | Key | Partial filter |
|---|---|---|
| resources | owner + demoKey | isDemo true, string demoKey |
| recommendations | owner + resource | isActive true |
| usagemetrics | resource + date | None |

No Atlas settings, indexes or application records were changed by the probe. No application write tests were performed on Atlas.

All integration and browser writes used disposable MongoDB 7.0.24 single-member replica sets on loopback, started by the cached external mongodb-memory-server-core helper. TEST_MONGODB_URI pointed to the temporary server. Each test suite or browser run used a randomly named database with guarded cleanup. The browser harness generated separate account and signing credentials. No new project dependency was needed.

| Directory | Command | Actual result |
|---|---|---|
| backend | `npm.cmd test` | 162 passed across 19 files in 10.10 s, zero failures and zero skips |
| frontend | `npm.cmd run lint` | Oxlint exit 0, zero errors and zero warnings |
| frontend | `npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)"` | Production build exit 0, 1.63 s, 2,933 modules. Entry 347.19 kB and largest JS chunk 400.63 kB |
| backend | `npm.cmd audit` and `npm.cmd audit --omit=dev` | Zero reported vulnerabilities in each |
| frontend | `npm.cmd audit` and `npm.cmd audit --omit=dev` | Zero reported vulnerabilities in each |

The suite covers authentication, ownership, CRUD, daily metrics, statistics and six classifications, compatibility, financial aggregation, concurrent analysis, lifecycle and freshness, CSV handling, paging, transactional deletion, concurrent demo loading and isolation. The suite reused the existing 162 tests.

`git check-ignore backend/.env` confirmed exclusion. A pattern scan of 151 nonignored text files found no matching credentialed MongoDB URI, JWT, signing-secret assignment or private-key header. An in-memory Vite production build checked all 30 emitted files against the configured database URI and signing secret without printing either. Neither value appeared. These scoped checks do not certify the absence of every possible secret.

### Baseline reconciliation

Fresh demo seeding produced 12 resources, 307 daily observations and 12 active decisions with two resources in each of the six classifications. A direct integer-cent sum of resource costs and active decision savings matched the dashboard API. The dashboard showed spending, rightsizing, idle, monthly and annual amounts. Selecting all four eligible actions in the simulator also verified the projection and percentage.

| Measure | USD |
|---|---:|
| Spending | 839.74 |
| Rightsizing | 140.97 |
| Conditional idle | 121.48 |
| Potential monthly savings | 262.45 |
| Potential annual savings | 3,149.40 |
| Projected monthly spending | 577.29 |

The calculated reduction is 31.2537%, or 31.25% to two decimals. The simulator displays 31.3% to one decimal. These are estimates without billing verification.

### Responsive and keyboard checks

Headless Chrome via Playwright used an in-memory production build with same-origin loopback routing to the real Express API. External requests were blocked. A fresh account was used in each independent run. Checks at 1920×1080, 1440×900, 1280×720, 768×1024, 390×844 and 320×720 passed. Desktop sidebar or mobile drawer navigation led to inventory. All six legend entries fit, chart sectors and dated heatmap cells rendered, and inventory, simulator selection, CSV upload, preview and summary were exercised. Resource creation, deletion confirmation and recommendation inspection dialogs fit. Initial focus, Shift+Tab and Tab wrapping, Escape and opener restoration were checked. No unintended document or tested dialog horizontal overflow was measured. Wide tables and heatmaps retain intentional internal scrolling. The two viewport runs observed 66 and 13 API responses respectively, with no failed requests or uncaught page errors. These are browser viewport checks without physical-device or screen-reader certification.

### Complete browser journey

1. Landing page, registration, empty dashboard, synthetic load and financial checks passed. Inventory search, provider filtering and descending cost sort passed.
2. Created a $70.08 monthly test VM. Chrome rejected 101% CPU before submission. Two manual observations succeeded and a repeat returned 409. A valid file imported 20 rows. The five-row mixed file added one row via 207. The downloaded rejection report had exactly lines 3–6, comprising one database duplicate, one preview duplicate, one impossible date and one invalid utilization. The VM held 23 observations.
3. Individual analysis and all 13 workspace resources completed. The AWS recommendation explained CPU credit limitations and showed 28.65% projected P95 CPU and 37.88% projected P95 memory. Selecting all eligible actions projected $647.37 with the additional VM. Marking internal-api-dev Implemented left $192.37 outstanding and a $70.08 user-marked estimate.
4. Editing the idle worker's monthly cost to $50 made its prior decision stale. Dashboard and simulator excluded it, leaving $131.63. Individual reanalysis brought the outstanding amount to $181.63 with zero stale resources. Deleting the manual VM returned the database to 12 resources and 307 observations with no linked recommendation for that VM.
5. Pricing catalogue, Settings and protected refresh passed. Sign-out cleared local credentials. Signing back in returned to Settings, the previous protected route. Navigating to the dashboard confirmed persisted $181.63 outstanding and the $70.08 user-marked estimate. After logout, direct inventory navigation redirected to login and a separate unauthenticated API request returned 401.

The first harness assumed a dashboard redirect after login. It was corrected to follow the actual return route. A fast-navigation run recorded one canceled GET. The final repeat waited for outstanding requests to settle and captured 95 browser API responses with no unexpected failures, canceled requests or uncaught page exceptions. Four GET 404 responses were the normal no-analysis state on the new VM, one POST 409 was the intentional duplicate and one POST 207 was the expected partial import. The separate unauthenticated request was outside that browser response count. No application changes were made.

## Step 5.5 production and repository readiness, 14 December 2026

Verification only. No application or database changes. Step 5.4 remains the evidence for backend startup, Atlas health and indexes, registration, demo use, 162 tests in 19 files, browser workflows, lint and dependency audits.

- `git ls-files -co --exclude-standard` listed 174 eligible files, zero tracked. The index was empty and no remote was configured. Both package manifests and locks, backend/.env.example, shared/metricDate.mjs, 19 test files, the recommendation reconciliation script, three sample CSVs and required documentation were present. Relative import checks found no missing project modules. Keep the complete root layout. The frontend uses an optional public VITE_API_URL and has no separate environment template.
- With Node 24.12.0 and npm 11.6.2, copied only those 174 files into a fresh temporary directory. Ran `npm.cmd ci --no-audit --no-fund` separately in backend and frontend (192 and 111 packages). The API and bcrypt imported successfully. Frontend `npm.cmd run build` passed in 1.62 s. Local Vite development and preview servers started via the Vite API on ephemeral loopback ports. GET /, /resources and /settings returned the HTML shell with HTTP 200 in both modes. No database connection was needed. Removed the temporary copy. No public deployment or remote clone was attempted.
- `git status --ignored --short` and `git check-ignore -v` confirmed exclusion of actual environment, dependencies, generated build output, logs and common editor files. Generic temporary, local database and agent paths are not comprehensively ignored. None appeared in the candidate list. No configured secret value matched any candidate file. Scoped patterns found no credential hits in 153 text files. Local OCR on 21 PNGs is incomplete. Review 16-settings.png for an account email before publication.
- Production checklist for handoff: use `npm start` in backend with NODE_ENV=production, an explicit CORS_ORIGIN, a private JWT secret of at least 32 bytes and transaction-capable MongoDB. Default API port 5000, UI development port 5173. Set VITE_API_URL before building. For a local preview use `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` after building and allow http://127.0.0.1:4173 in backend CORS. A production web host needs an index.html fallback for browser routes and separate API routing.
- Preserve historical figures in prior audit and testing records. Refresh the presentation copies of screenshots 08, 09, 12 and final/dashboard-1440x900.png, final/dashboard-mobile-390x844.png and final/optimization-1440x900.png. Review 11 and 13 for earlier rightsizing and confidence wording. The current estimate remains $262.45 monthly, $3,149.40 annually and $577.29 projected spend. The architecture status header still says Phase 02. FRONTEND_DESIGN.md is a historical plan. Public repository publication and a real clone check remain pending.

## Step 6.2.3 post-refinement verification

14 December 2026. Independent retest of the current working tree. Earlier results remain historical.

|Directory|Command|Observed result|
|---|---|---|
|backend|npm run dev|Nodemon started. Configured Atlas connection failed before HTTP listen.|
|frontend|npm run dev|Vite started on localhost port 5173.|
|backend|npm test|162 tests passed across 19 files in 21.29 seconds using TEST_MONGODB_URI on a temporary local replica set.|
|frontend|npm run lint|Exit 0, zero errors and warnings after separating the context export.|
|frontend|npm run build|Passed in 21.29 seconds. A repeat with a separate temporary output directory passed in 2.29 seconds.|
|backend and frontend separately|npm audit and npm audit --omit=dev|All four registry checks exited 0 with zero reported vulnerabilities after retrying outside the network sandbox.|

### Environment boundary

Two additional read-only Mongoose attempts with automatic collection and index creation disabled returned ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR on three Atlas hosts. No certificate checks were relaxed. Earlier Step 5.4 Atlas success does not establish current connectivity. Recheck cluster availability, approved network access and TLS path, then rerun backend startup and GET /api/health before relying on the hosted configuration.

The local Express application returned HTTP 200 with database.connected true. Temporary Node stdin probes used Playwright with headless Chrome and routed the Vite client's API calls to that loopback application. Each run used a fresh synthetic account and random cw_test_ database on a disposable MongoDB 7.0.24 replica set. Tests used the existing database isolation safeguards. No hosted writes or publication screenshots. External fonts were blocked for browser automation.

### Browser results

- Dark and light at 1920 × 1080, 1440 × 900, 1280 × 720, 768 × 1024, 390 × 844 and 320 × 720. Checked landing, login, registration, dashboard, inventory, optimization, import, pricing and settings. Resource analysis had its own chart matrix. No document-level horizontal overflow detected. Tables retain internal scrolling.
- Resized desktop to phone and back after theme changes and refreshes on dashboard and resource detail. Checked 48 geometry samples per full pass including repeated endpoints, normal motion in light and reduced motion in dark. Required two positive-size containers per page, six nonzero provider bars and six donut sectors on overview, and two nonzero curves on detail. No chart warnings or uncaught exceptions in completed runs. A separate SVG check matched bar proportions to AWS, Azure and GCP spending ($393.33, $231.27, $215.14) and savings ($130.82, $60.74, $70.89), verified six equal sector path lengths and checked all 60 CPU and memory point positions against the relative changes in 30 stored daily observations for internal-api-dev.
- Verified default dark with light OS preference, explicit switching and reload persistence. Tab entered and exited the heatmap once. Checked all arrows, selected-cell ring and accessible label, 440px internal scroll at 320px, tap selection, Enter navigation and persistent CPU/memory readout. A manual zero-CPU, 50% memory day remained distinct from an absent day.
- Registration, demo seed, login, logout and protected route redirect passed. At 320px tested creation dialog focus wrap and return, resource creation, metric entry, analysis, inspector projections, nested confirmation Escape, implementation, edit, stale exclusion, reanalysis and deletion. The estimate changed to $192.37 after implementation, $131.63 after invalidation and $181.63 after reanalysis. Deleting the added VM restored the 307 metric count.
- Five CSV records yielded one insertion, one existing-day conflict and three preview exclusions. The downloaded rejection file contained exactly row numbers 3 through 6. The workflow recorded three expected 404 responses during the new resource's pre-analysis stage and a bulk 207. No unexpected API error or uncaught page exception observed.
- Reached inventory page five of five with six rows after expanding to 106 resources. Ran analysis on 106 and reached recommendation page two. Tested mobile search, edit, inspection, checkboxes, all-eligible simulation and drawer open/Escape. Physical devices, full screen-reader validation, other engines and every interaction at every breakpoint were outside scope.
- Database sums matched API cents for 12 resources, 307 observations, six classifications, $839.74 spend, $140.97 rightsizing and $121.48 conditional idle. Dashboard showed $262.45 monthly and $3,149.40 annual potential. All eligible selections projected $577.29 monthly, a 31.2537% reduction displayed as 31.3%. Estimates only.

See [independent frontend findings](FRONTEND_REFINEMENT.md#independent-verification--step-623) for the 18 dispositions and contrast samples.

## Independent verification of Code0 activities 4 and 5

14 December 2026. Codex ran the following checks independently of the [owner-reported Code0 sessions](CODE0_USAGE.md). Both MongoDB URI variables pointed to disposable loopback MongoDB 7.0.24 replica sets. The integration helper allocated guarded random databases. No Atlas connection was needed.

|Directory|Command|Result|
|---|---|---|
|backend|`npm.cmd test -- --exclude "**/*.integration.test.js"`|115 passed in 13 files, 4.03 s|
|backend|`npm.cmd test`|162 passed in 19 files, 6.96 s|
|frontend|`npm.cmd run lint`|Exit 0, no errors or warnings|
|frontend|`npm.cmd run build`|Exit 0, 1.09 s|

Both backend runs used --trace-deprecation. Neither output stream contained validateSync or DeprecationWarning. A search of backend/src and backend/tests found no validateSync calls. The four model tests and six metric unit tests include awaited success and rejection assertions, with specific error paths for invalid fields. The complete suite count matches the preceding regression.

### Production browser probe

A temporary Playwright probe served the production bundle and routed API calls to the local Express application. It registered a synthetic user and injected three HTTP 503 responses through local middleware. No uncaught page exceptions occurred.

|Scenario|Observed result|
|---|---|
|Successful first load|Fresh account showed the empty workspace. Demo loading subsequently showed $839.74 spend and $262.45 estimated monthly savings.|
|Failed initial load|On reload, a summary 503 displayed “Dashboard unavailable” without an empty workspace or spend figure. Retry restored the empty state.|
|Failed empty refresh|A heatmap 503 on window focus preserved the empty workspace with the last-loaded-data warning. Retry cleared the warning.|
|Failed populated refresh|The probe increased one disposable resource cost by $1 directly in its test database. With the heatmap returning 503, the UI kept $839.74, all 360 cells and the same last-analysis timestamp. It showed “Refresh failed. Showing the last loaded data.” The newer $840.74 did not appear.|
|Recovery and successful refresh|Retry showed $840.74 and removed the warning. Restoring the fixture cost and firing focus returned the display to $839.74.|

The five-row CSV added one daily record, increasing the metric count from 307 to 308. Chrome downloaded cloudwaste-rejected-rows.csv. Parsing confirmed original resource ID, date, CPU and memory, a nonempty reason and exactly one entry per rejected row. Row 3 was a database duplicate, row 4 an in-file duplicate, row 5 an impossible date and row 6 invalid CPU. A browser event trace found the anchor attached at click, detached by the next microtask and the URL revoked afterward.

These checks verify current behavior. The four files had no tracked pre-edit versions for exact assertion or visual comparison. The reviewed changes concern validation, download handling and error visibility. Existing dashboard components and styling remain in use. No pixel comparison or cross-browser guarantee is implied.

## Final redesign regression

14 December 2026. Codex independently checked the violet and lime production bundle against the Express application. Previous entries describe earlier builds. The current checkout lacked a tracked pre-redesign baseline for an exhaustive source diff.

### Commands and isolation

- Backend `npm test` with deprecation tracing passed 162 of 162 tests in 19 files in 22.11 seconds. Zero failed or skipped. No validateSync or deprecation warning appeared. Coverage includes authentication and ownership, resource lifecycle, metric validation, UTC and uniqueness, statistical classification, rightsizing, concurrency, freshness, dashboard totals, seed consistency and transactional cleanup.
- Frontend `npm run lint` returned zero warnings and errors. `npm run build` passed before and after the contrast correction. The final build took 2.76 seconds. Route chunks remain separate, with no reported compilation, missing-import or bundle-size warning.
- In both packages, `npm audit` and `npm audit --omit=dev` each exited 0 with zero reported vulnerabilities. These results describe the advisory data available at verification time.
- Temporary Node stdin probes used the existing Playwright installation and disposable MongoDB 7.0.24 single-member replica sets. Both MongoDB URI variables were explicitly set to loopback. Chrome loaded the production files with API requests routed to a local Express instance. Test accounts and random test databases were isolated from Atlas.
- A separate read-only startup probe loaded the backend server with automatic collection and index creation disabled and a temporary loopback listener. The configured Atlas deployment connected with normal TLS checks. GET /api/health returned 200 and database.connected true. The hello response showed replica-set membership and logical sessions. Index metadata confirmed unique owner/demoKey, owner/resource for active recommendations, and resource/date. The previous TLS alert did not recur. No hosted write or transaction was attempted.

### Browser evidence

- Followed landing links to login and registration. Tested password visibility, weak-password rejection, registration, invalid login (401), successful return to a protected route, session reload and logout. Switched themes on all three public screens and inside the shell. Light persisted through login, reload and logout. Sampled first mounted frames after a saved-light reload showed light. The early HTML theme script runs before React. A sub-frame flash cannot be ruled out.
- Observed loading skeletons, empty state, initial summary failure and retry. Controlled 503 responses during empty and populated refreshes displayed the previous state with an explicit warning. A temporary $1 fixture increase remained hidden behind the failed refresh. The original analysis timestamp, $839.74 and 360 cells stayed visible. Retry showed $840.74. A successful focus refresh after restoring the fixture returned $839.74.
- A fresh seed produced 12 resources, 307 observations, two members per classification, eight needing review and four positive eligible actions. Stored sums in cents agreed with the summary API and visible values. $839.74 current less $140.97 rightsizing and $121.48 conditional idle equals $577.29 projected. Monthly potential was $262.45, annual $3,149.40. The spend stream displayed 31.25% reduction. Segment widths were 68.7463%, 16.7873% and 14.4664% for projected, rightsizing and idle. Provider bar proportions matched API values. All six equal-count sectors had equal path lengths.
- At 320px, exercised inventory search, provider, environment and classification filters, descending cost sort, catalogue provider filter, price sort, search and creation from m5.xlarge. Edited cost, added a zero-CPU day, confirmed duplicate HTTP 409, deleted the metric, ran analysis and deleted the resource. A new resource's pre-analysis requests returned expected 404s. Editing an idle cost triggered reanalysis required, removed the stale row from current opportunities and reduced potential to $201.71. Resource reanalysis restored $251.71 with the changed fixture cost.
- Checked detail statistics, capacity projections, CPU credit warning, two nonzero trend curves and 60 daily markers. Exercised high-risk filtering, savings ordering, inspection, status confirmation, disabled implemented selection and $192.37 outstanding potential. Single selection, all four eligible actions, monthly and annual totals, conditional estimates, projection and Clear worked. After adding 94 isolated fixtures, inventory page five contained six rows. Dashboard analysis processed 106 resources. Selection persisted on recommendation page two and selecting all there retained the three remaining eligible actions on page one.
- Downloaded the four-column template. A five-row CSV added one day and yielded a rejection file with exactly rows 3–6 for existing day, in-file duplicate, invalid date and out-of-range CPU. Original values and reasons were checked. The link was connected at click, detached by the following microtask and the Blob URL revoked afterward. Post-import analysis completed for 12 resources.

### Responsive and accessibility samples

Measured innerWidth and innerHeight at 1920 × 1080, 1440 × 900, 1280 × 720, 768 × 1024, 390 × 844 and 320 × 720. Tested landing, login, registration, dashboard, inventory, resource analysis, optimization with simulator, import, catalogue and settings in each theme. All 120 combinations passed before and after the correction. No document overflow, unintended clipping in sampled controls and text, missing chart geometry or uncaught browser exception was observed in the completed checks. Checked recommendation dialog bounds separately. Internal table scrolling remains intentional. Arrow navigation scrolled the mobile heatmap by 440px. Touch emulation selected a memory cell and Enter opened its resource. Mobile drawer navigation worked.

The redesign had reduced contrast for chart labels on white to 2.56 to 1 and white text on violet to 4.08. The narrow correction changed label, chart mark and violet surface colors. Computed colors after rebuilding yielded 7.58 for light chart labels, 5.15 for white text on violet, 14.54 for dark text on lime, 6.37 for the light warning, 7.09 for the conditional idle label on white and 7.73 for muted text on white. Light Settings Sign Out used dark rose on a pale tinted surface. Risk badges changed between light and dark palettes. The dark spend-stream panel persists in both themes.

A separate 390px light-mode check created a resource directly, verified the spend change to $909.82, deleted it and verified $839.74 again. An invalid session returned 401 from /api/auth/me, cleared the token and redirected to login.

Publication review checked 159 candidate files. The local environment paths, 59 screenshot PNGs and review PDF were ignored. No temporary PDF script appeared among candidates. Both package lockfiles and environment examples were present. A pattern scan found no obvious embedded credentials, signed tokens or private user paths in publication documentation. All five Code0 activity records remain.

External font requests were blocked in automation. The checks do not establish font delivery, physical touch behavior, cross-engine compatibility, complete accessibility or production performance. No publication screenshots were created.
