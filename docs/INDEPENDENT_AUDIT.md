# CloudWaste independent technical audit

Phase 05 · Step 5.1 · 13 December 2026

> **Historical baseline.** The original decision and command transcripts below describe the pre-remediation build. Read the [final implementation status](#step-534-outcomes-and-final-implementation-status-14-december-2026) and [final regression review](#step-54-final-regression-review-14-december-2026) for the current disposition.

## Executive decision

**Hold submission for accuracy fixes.** The 12-resource demo reconciles to the cent and the backend suite passes. In a separate database, two concurrent analyses doubled the savings on one resource. After its cost changed to zero the dashboard still offered $121.48. These two reproducible defects directly affect the platform's main output. No critical defect or cross-account data disclosure was confirmed.

This is a review of the local working tree. Git had zero commits and zero tracked files. No application edits, upgrades, commits or pushes were made. Build output went to temporary directories. Test data was isolated by randomly named databases. Test cleanup removed test documents on successful runs. Empty databases and indexes may remain.

## Architecture and scope

Reviewed README, architecture, API, testing, Code0 usage history, frontend design and both manifests against the file tree, implementation and test assertions. Existing screenshots and prior reports are historical evidence only. The root contains backend, frontend, docs and sample-data. The API uses Express 5 routers, request validators, thin controllers, Mongoose services and pure analysis modules. React 19 uses Vite, nested protected routes, Axios, context, Recharts and Papa Parse. Names generally track responsibilities. The pure modules are easy to exercise independently. Persistence, snapshot consistency and client pagination are the weakest boundaries.

User has a unique normalized email. Resource indexes owner/provider/environment. Metric ownership follows its resource. A UTC setter and service normalization precede the unique resource/day index. Recommendation stores evidence and projections as Mixed objects, with owner/status/priority indexing. Changes to classification or target archive the prior recommendation and create Pending. Otherwise updates preserve status. List and dashboard exclude inactive records. Direct lookups enforce ownership but include archives.

## Verification record

Node v24.12.0, installed dependencies, PowerShell. Exact test, build and probe commands appear below. No dependency installation or automated repair.

| Check | Observed |
|---|---|
| Backend npm.cmd test | **11/11 files, 65/65 tests passed**, 25.93 s. First sandbox attempt timed out in integration hooks, 44 passed and 21 skipped. Network retry used a database name exceeding the host's 38-byte limit, again 44 passed and 21 skipped. Shortening the random prefix resolved it. |
| Frontend production | Exit 0, Vite 8.4.2, 2,921 modules, 2.67 s on repeat. JS 946.67 kB, gzip 276.28 kB. CSS 33.79 kB. Vite warned above 500 kB. |
| Frontend npm.cmd run lint | Exit 0, nine warnings. Seven effect state updates and two Fast Refresh export warnings. |
| npm.cmd audit --audit-level=low in each package | Initial registry DNS failure. Connected retry reported frontend 0 and backend 2 moderate findings on one development dependency chain. Backend npm.cmd audit --omit=dev reported 0. |
| MongoDB + Supertest probes | Two fresh accounts per probe. Foreign bulk 403. Zero accepted, duplicate replay 409, 101 rows 400. Simultaneous same-day writes gave one 201 and one 409. Two simultaneous service analyses produced two active records. |
| Import handler harness | Actual source slices, synchronous CSV text adapter, React state substitutes, Supertest transport, captured download text. Initial harness omitted a closing brace and failed before parsing. Corrected run below. No live browser or actual download verification. |

The suite asserts numeric fixtures, index existence and collision behavior, auth, resource CRUD, cross-owner denial, 207 counts, chronological reads, cleanup, six classes, heatmap dimensions and sequential reseeding. api.integration.test.js:208–231 checks 2 successes and 1 failure. phase3_5.integration.test.js:88–94,111–152 checks sequential counts and positive annualized savings, without exact demo totals or overlapping runs. Missing automated coverage includes simultaneous analysis, lifecycle totals, archive immutability, failure recovery, CSV end-to-end, browser accessibility and session races. No coverage percentage was measured.

## Analysis and savings

statistics.js:17–68 uses arithmetic mean, extrema, sorted R-7 interpolation at 0.95(n−1) and population variance divided by n. Independent checks agree with test fixtures. For 10,20,30,40,50 the mean is 30, range 10–50 and P95 48. Two samples 10,20 give 19.5. The eight-value standard deviation fixture gives 2. Empty summaries are null, singleton deviation zero.

utilizationAnalysis.service.js:68–170 uses inclusive UTC end minus 29 days through end. Last input wins per normalized day in memory. Missing dates reduce completeness without contributing zeros. Low days use strict CPU <20 and memory <30 separately, joint requires both. High days use ≥80 and ≥85. Day percentages use observed days. Completeness uses expected days. Missing chart values remain gaps and heatmap nulls retain No Data.

Classification order and thresholds matched configuration and architecture. Below 7 days or 70% is insufficient. Mean CPU ≥75, memory ≥80 or either high-day share ≥50% overloads before spike or deviation ≥20 rules. Idle requires both means below 5/10, P95 below 10/20 and joint low ≥90%. Underutilized requires means below 20/30, P95 below 40/50 and no high days. Healthy is the fallback. Independent constant-series probes gave insufficient at 20/30 even at 90/90, underutilized at 21/30 with 5/9, healthy at 20/30 utilization with 21 observations, overloaded at either mean boundary and idle at 7/7 zeros versus insufficient at 6/7. Each of the six classes occurred twice in the generated demo.

| Recalculation from buildSyntheticDemoDataset on 2026-12-13 | USD |
|---|---:|
| Sum of 12 monthly resource costs | 839.74 |
| AWS 140.16 − 60.74 | 79.42 |
| GCP 141.77 − 48.91 | 92.86 |
| Rightsizing subtotal | 172.28 |
| Conditional shutdown, two at 60.74 | 121.48 |
| Estimated monthly total | 293.76 |
| Annual at 12 identical months | 3,525.12 |
| Projected monthly | 545.98 |

All four comparison figures matched. The independent sum used integer cents and selected catalogue costs, without feeding comparison totals into the calculation. This is generated application data, not a reading of an existing user's dashboard. Without shutdown the projection is $667.46. Prices assume 730 hours and omit storage, networking, licensing and live discounts.

Provider and region match exactly. Projected utilization scales linearly by capacity ratio. Inclusive P95 CPU/memory caps are 70/75%, maximum caps 90/90%. AWS m5.xlarge (4/16) to t3.large (2/8) doubles the daily series. Projected mean CPU 22.82%, P95 28.65/37.88%, maxima 28.76/39.62%. These daily CPU figures are below the [AWS t3.large baseline of 30% per vCPU, 36 credits/hour](https://aws.amazon.com/ec2/instance-types/t3/). They do not establish intraday headroom or surplus credit costs. The demo's 95 heuristic score comes from 70 completeness points plus 25 for low variation. Priority 69 reflects dollar impact, percent, confidence, risk and effort. Production raises idle and underutilization risk. Healthy and insufficient priorities are fixed, overload uses a separate confidence/risk rule. Scores do not measure migration safety.

## Security and frontend

bcrypt cost 10, sanitized user DTOs, signed JWT subject, configurable expiry default 7d, bearer verification and 401 handling are present. Login/register share a 30 per 15-minute limiter skipped in test. JSON limit 100 KB. Protected resource, analysis, metric, demo, catalogue, dashboard and recommendation routes use authentication. Resource writes allowlist fields. Search escapes regex metacharacters. Metric deletion binds both IDs. No direct raw HTML injection or unrestricted client Mongo filter was identified in reviewed paths. Operational errors use controlled messages. The default 500 response hides the stack. Git ignores backend/.env. Filename-only pattern scan found no matching credentialed Mongo URI, private key header or JWT pattern outside excluded files. This is limited assurance. No key, URI or token was printed. No exploit testing was performed.

Landing, login, register and fallback are public. ProtectedRoute waits for /auth/me. Axios attaches bearer credentials and clears unauthorized sessions except login/register. Inventory combines resources and recommendations. Detail loads metrics and analysis, renders gaps and supports manual changes. Dashboard loads summary and heatmap together. Optimization supports status changes, filtering and advisory scenarios. Catalogue supports prefilling resources. Settings reads account and summary. Shared controls include loading, empty, retry, drawer and overflow states. Heatmap cells have focus and accessible labels. Static responsive review cannot certify viewport fit.

Pending and Accepted positive estimates feed the simulator. Dismissed and Implemented are excluded from potential savings. Classification counts still include all active statuses. The simulator splits idle and rightsizing, guards zero denominators and floors projected spending at zero. A Set protects repeated selection of the same recommendation ID only. The modal explicitly describes manual implementation as unverified.

## CSV evidence

ImportPage.jsx:12–15,70–154 enforces .csv, nonempty file, 2 MiB, 1,000 records and four required headers. Trimmed blank numbers fail, zero survives, range is 0–100. The server independently validates 1–100 items per request. Unknown IDs fail preview. Only the server decides ownership. Axios normally resolves 207. A nine-row fixture produced four valid, four invalid and one duplicate. One date already existed. The first request returned 207 with three writes and one rejection. Replay returned 409 with four rejections. A simulated request failure reported four rejected and preserved four stored records. Captured rejection CSV contained 1, 4 and 4 data rows respectively. A separate 207 returned index 0 and duplicate code 11000 with 30 successful writes. File size and 1,000-row boundaries were inspected only.

## Prioritized findings

Paths use B = backend/src, F = frontend/src, S = B/services. Service names below include their actual suffix. Each row describes evidence and reproduction, intended behavior, correction and regression coverage. Confirmed includes deterministic source findings. Runtime observations are identified explicitly.

### Confirmed defects and limitations

| ID · severity · category | Location | Observed behavior and reproduction | Expected behavior, fix and regression test |
|---|---|---|---|
| CW01 High · concurrency | S/analysisOrchestration.service.js:10–62, B/models/Recommendation.js:99–102,148, S/dashboard.service.js:17–21,46–86, F/pages/OptimizationPage.jsx:114–131, F/components/optimization/SavingsSimulatorPanel.jsx:25–39 | Concurrent first runs both created active recommendations. One $60.74 resource yielded $121.48 monthly and $1,457.76 annual. Simulator also sums distinct IDs for the same resource by inspection. | Require one active record per owner/resource. Reconcile duplicates before adding a partial unique index. Use atomic updates and transactional replacement with retry. Deduplicate reads and selections by resource. Race first and changed analyses and assert one contribution. |
| CW02 High · freshness | S/resource.service.js:91–96, S/metric.service.js:24–47,78–90, S/analysisOrchestration.service.js:111–134, F/pages/ResourceDetailsPage.jsx:35–52 | After direct cost update to zero the summary still returned $121.48. Normal service updates also leave recommendations intact. GET recalculates default-window statistics beside an old decision. Reload clears the local stale flag. | Persist analysis window and input revision. Invalidate on resource or metric changes and window expiry. Exclude stale records from totals and return consistent snapshots. Test edits, deletes, import, midnight rollover and 7-day POST followed by GET. |
| CW03 High · import integrity | F/pages/ImportPage.jsx:17–27, B/utils/date.js:5–17, B/validation/metric.validation.js:6–8 | 2026-02-30 passed preview and direct bulk returned 201. Mongo held March 2 with zero CPU. | Validate calendar components before UTC conversion on both sides. Test leap days, impossible dates, offsets and collision with a real March 2. |
| CW04 Medium · compatibility | S/rightsizing.service.js:99–106,130–137, S/recommendation.service.js:91–98, B/config/pricingCatalogue.js:37–39 | General-purpose overlap admits burstable T3. Unknown source defaults compatible. Noncompute type only warns. Cheapest wins before family preference. No credit, hardware or workload gate. | Require known compute compatibility, assess baseline and credit mode, flag family changes and withhold unsupported savings. Test an unknown SKU, noncompute type and steady 19% m5 CPU projecting to 38% T3. Actual demo throttling is unproven. |
| CW05 Medium · CSV parsing | F/pages/ImportPage.jsx:91–101,117–154 | A five-field row under four headers passed and was stored because parse errors are ignored when data exists. | Reject malformed rows by parser index or fail ambiguous files. Test mixed field counts and broken quotes. |
| CW06 Medium · import reporting | F/pages/ImportPage.jsx:178–191,203–212,264–273,306–315 | Nine input rows produced a summary of three inserted and one rejected. Five skipped rows were missing from the export. All-invalid files have no report. | Show separate preview and server outcomes with one final disposition per row. Test nine-row reconciliation and all-invalid export. |
| CW07 Medium · pagination | F/pages/ResourcesPage.jsx:41–43, F/pages/OptimizationPage.jsx:48–58, F/pages/ImportPage.jsx:55–67 | First 100 only. Resource 101 can be labeled unauthorized, totals can exceed the visible queue. Failed lookup silently becomes an empty map. | Paginate or resolve owned IDs on demand. Block validation until ready and surface errors. Test 101 resources, delayed lookup and failed fetch. |
| CW08 Medium · lifecycle | S/recommendationManagement.service.js:58–75, S/analysisOrchestration.service.js:45–57 | Owner can PATCH an archived ID. Reanalysis preserves action state on cost, environment or source changes if class and target match. | Make archive history immutable and define material input changes. Test old-ID PATCH after replacement and moving an accepted resource into production. |
| CW09 Medium · savings semantics | S/dashboard.service.js:61–63,113–115, F/components/optimization/RecommendationDetailModal.jsx:8–12 | Mark Implemented and the API calls the estimate realized without billing evidence. Modal correctly qualifies it. | Return a self-reported estimate and reserve realized for verified billing. Test all statuses and wording. |
| CW10 Medium · configuration | B/server.js:1–5, B/app.js:15–30 | Static imports compute allowed origins before dotenv.config. A custom origin set solely in .env is ignored on normal start. Rejection uses generic error handling. | Load configuration before app evaluation. Test .env-only allowed and rejected origins in a fresh process. |
| CW11 Medium · passwords | B/validation/auth.validation.js:17–25, B/services/auth.service.js:36,54 | Registration permits 128 characters. [bcrypt uses only the first 72 bytes](https://github.com/kelektiv/node.bcrypt.js#security-issues-and-concerns). Longer inputs silently lose suffix distinctions. | Enforce a documented byte limit or migrate with versioned hashes. Test ASCII and multibyte boundary validation. |
| CW12 Medium · dependencies | backend/package-lock.json:1886–1888,2080–2090 | npm audit identified minimatch 10.2.6 via nodemon. [Glob amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4). Development scope. | Review a compatible patched dependency chain separately. Repeat both audits and dev restart tests. |
| CW13 Medium · API bounds | B/routes/recommendation.routes.js:14, S/recommendationManagement.service.js:13–22,35–43 | List passes page and limit through numeric conversion without positive integer bounds, unlike resources. | Validate bounded integers, enums and sort keys. Test negative, fractional and excessive limits with 400 responses. |
| CW14 Low · chart | F/components/dashboard/ClassificationDonutChart.jsx:81–98 | Two of twelve rounds to 17% six times, totaling 102%. Fixed two columns and truncate allow clipping of Insufficient Data. Exact viewport unverified. | Use counts or distribute integer rounding remainders and wrap labels responsively. Test six equal groups and narrow screens. |
| CW15 Low · UI errors | F/pages/OptimizationPage.jsx:154–164, F/components/optimization/RecommendationDetailModal.jsx:25–33, F/components/ui/Modal.jsx:56–61 | A failed PATCH triggers toast then rethrow. Confirmation uses finally without catch and click handler does not consume rejection. | Handle once at UI boundary. Mock failed PATCH and assert one toast, unlocked controls and no unhandled rejection. |
| CW16 Low · accessibility | F/components/ui/Modal.jsx:5–38 | Dialog has Escape and label but lacks focus entry, containment and restoration. Nested dialogs install multiple Escape listeners. | Manage topmost dialog focus and restore opener. Test Tab, Shift+Tab and nested Escape. |
| CW17 Low · session and errors | F/context/AuthContext.jsx:23–36, F/pages/SettingsPage.jsx:13–22 | Transient /me failures clear sessions. Failed summary can present as no analysis. | Separate retryable errors from definitive auth failure or empty data. Test offline restore, 401 and 503. |
| CW18 Low · handoff | README.md:19–35, F/pages/WelcomePage.jsx:5, F/App.jsx:24–44 | Phase 01 startup omits dependency installation and configuration prerequisites. WelcomePage has no route or import. | Document npm ci, runtime and test isolation. Review unused starter assets and page. Verify clean-clone startup and lint. |

### Potential risks and unverified concerns

| ID · severity · category | Location | Evidence and possible reproduction | Expected behavior, fix and regression test |
|---|---|---|---|
| CW19 Medium · consistency | S/resource.service.js:99–105, S/analysisOrchestration.service.js:56–62, S/dashboard.service.js:46–65 | Parallel child and parent deletes can partially commit. An archive save can succeed before replacement fails. Orphaned active savings can still count. No fault injected. | Make changes atomic with transactions and coordinate concurrent child writes. Reject orphan contributions. Inject failures after each write and race delete with analysis. |
| CW20 Medium · demo | S/demo.service.js:15–26,38–49, B/models/Resource.js:82 | Sequential reseed passed. Concurrent lookup/create lacks unique owner/demoKey protection. Broad bulk error catch may suppress unrelated writes. | Use partial unique demo identity and atomic upsert. Ignore only known duplicates. Test parallel seeds and nonduplicate failures, preserving manual rows. |
| CW21 Medium · session security | F/context/AuthContext.jsx:8–12,44–53, F/services/api.js:17–35, B/services/auth.service.js:16–26 | Persistent bearer token is readable by same-origin scripts throughout validity. No XSS or theft observed. | Consider short-lived in-memory access with Secure HttpOnly refresh, appropriate SameSite and CSRF controls. Review CSP and revocation. Test expiry, logout and restoration. |
| CW22 Medium · bulk errors | S/metric.service.js:56–71, F/pages/ImportPage.jsx:238–257,311, B/middleware/errorHandler.js:65–71 | Nonduplicate driver messages may reach clients and CSV. All 409s count as duplicates. Transport failures are reported rejected even if committed. Quoting alone does not neutralize spreadsheet formulas. IDs and dates normally constrained, no controllable formula demonstrated. | Map errors to safe codes, distinguish unknown outcomes, reconcile retries and escape formula-leading cells in every export field. Test synthetic driver errors, a benign formula marker and timeout after commit. |
| CW23 Medium · scale and races | S/analysisOrchestration.service.js:68,96–104,123, F/services/api.js:12–15, F/pages/ResourceDetailsPage.jsx:35–63 | Analysis reads entire histories and processes resources serially. Details also fetch full history and lack a request generation guard. Long runs may exceed 15 s and late results may overwrite new navigation. | Query indexed date ranges, bound work and cancel obsolete requests. Test large histories and reversed response order. |
| CW24 Medium · test isolation | backend/tests/api.integration.test.js:27, backend/tests/phase3_5.integration.test.js:27, backend/tests/usageMetric.integration.test.js:15, B/config/db.js:17–34 | Tests use configured URI and syncIndexes. Running with an ordinary workspace database could change unrelated indexes. No such change observed in the isolated runs. | Require a distinct disposable test database and fail closed on shared targets. Verify rejection before index operations. |
| CW25 Low · delivery | F/App.jsx:1–44, F/pages/DashboardPage.jsx:44, B/middleware/rateLimit.js:1 | Large initial bundle, lint warnings and runtime deprecated limiter import warning. No measured latency regression. | Profile route splitting, review effects and use named limiter import. Retest build size, lint and auth throttling. |

Live browser interaction, viewport-specific clipping, file picker and download, production limiter enforcement, actual cloud bills, provider credit traces, injected database failures and concurrent demo seeds remain unverified. The checks do not certify security or production readiness.

## Remediation order

1. Repair duplicate active recommendations and stale snapshot handling, including dashboard and simulator tests. Enforce test database isolation before repeating integration tests.
2. Reject impossible dates and malformed rows, reconcile reports and bound API access. Confirm all status transitions and immutable history.
3. Qualify family changes, credit assumptions and manually reported benefits. Harden configuration, credentials, session handling, dependency chain and atomic writes.
4. Verify large inventories, browser sessions, accessible dialogs, downloads, status failure and responsive charts. Repeat the full suite and review the submission from a clean checkout. Git contained no committed submission at audit time.

## Command record

PowerShell from the project root, each block in a fresh process. Random names and environment references are intentional. The database probes clean documents only inside their new isolated database. These are review transcripts. Do not run the suite against an ordinary application database.

Initial sandbox test

```powershell
Set-Location backend
$env:MONGODB_URI = node -e "const u=new URL(require('dotenv').config({quiet:true}).parsed.MONGODB_URI);u.pathname='/cw_review_'+crypto.randomUUID().replaceAll('-','');console.log(u.href)"
if (!$env:MONGODB_URI){throw 'No isolated URI'}
npm.cmd test 2>&1 | ForEach-Object {"$_" -replace 'mongodb(\+srv)?://\S+','[removed]' -replace 'host:.*','host hidden'} | Select-String 'passed|failed|skipped|Error:|Duration|ENOTFOUND|ECONN|EPERM'
```

Connected audits and first connected test

```powershell
Set-Location frontend; npm.cmd audit --audit-level=low; Set-Location ../backend; npm.cmd audit --audit-level=low; Set-Location ..; Set-Location backend
$env:MONGODB_URI = node -e "const u=new URL(require('dotenv').config({quiet:true}).parsed.MONGODB_URI);u.pathname='/cw_review_'+crypto.randomUUID().replaceAll('-','');console.log(u.href)"
if (!$env:MONGODB_URI){throw 'No isolated URI'}
npm.cmd test 2>&1 | ForEach-Object {"$_" -replace 'mongodb(\+srv)?://\S+','[removed]' -replace 'host:.*','host hidden'} | Select-String 'passed|failed|skipped|Error:|Duration|ENOTFOUND|ECONN|EPERM'
```

Successful suite and production audit

```powershell
Set-Location backend
$env:MONGODB_URI = node -e "const u=new URL(require('dotenv').config({quiet:true}).parsed.MONGODB_URI);u.pathname='/cw_'+crypto.randomUUID().replaceAll('-','');console.log(u.href)"
if (!$env:MONGODB_URI){throw 'No isolated URI'}
npm.cmd test 2>&1 | ForEach-Object {"$_" -replace 'mongodb(\+srv)?://\S+','[removed]' -replace 'host:.*','host hidden'} | Select-String 'passed|failed|skipped|Error:|Duration|ENOTFOUND|ECONN|EPERM'; npm.cmd audit --omit=dev
```

Initial frontend and audit pass

```powershell
Set-Location frontend; npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)"; npm.cmd run lint 2>&1 | Select-Object -Last 8; npm.cmd audit --audit-level=low; Set-Location ../backend; npm.cmd audit --audit-level=low
```

Build and lint confirmation

```powershell
Set-Location frontend; npm.cmd run build -- --outDir "$env:TEMP\cw-$(New-Guid)" 2>&1 | Select-String 'built in|transformed|kB'; Write-Output $LASTEXITCODE; npm.cmd run lint 2>&1 | Select-String 'warning react' | Measure-Object; Write-Output $LASTEXITCODE
```

Demo and threshold calculation

```powershell
Set-Location backend
@'
import {buildSyntheticDemoDataset as dataset} from './src/data/demoDataset.js'
import {analyzeHistoricalUtilization as analyze} from './src/services/utilizationAnalysis.service.js'
import {classifyResourceUtilization as classify} from './src/services/classification.service.js'
import {generateRecommendation as generate} from './src/services/recommendation.service.js'
const endDate='2026-12-13', totals={}
let spend=0
for(const {resource:r,metrics} of dataset(new Date(endDate))){
const a=analyze(metrics,{endDate}),c=classify(a),x=generate(c,a,r),k=c.classification
const s=k==='IDLE'?r.monthlyCostUsd:x.suggestedInstanceDetails?r.monthlyCostUsd-x.suggestedInstanceDetails.monthlyCostUsd:0
spend+=Math.round(r.monthlyCostUsd*100);totals[k]=(totals[k]||0)+Math.round(s*100)
console.log(k,r.instanceType,r.monthlyCostUsd,x.suggestedInstance,s.toFixed(2),x.potentialMonthlySavings)
if(x.suggestedInstance)console.log(a.cpu.mean,x.projectedUtilization,x.heuristicConfidenceScore,x.priorityScore)
}
let sum=Object.values(totals).reduce((a,b)=>a+b)
console.log(totals,spend,sum,sum*12,spend-sum)
for(const [n,c,m] of [[20,90,90],[21,5,9],[21,20,30],[30,75,0],[30,0,80],[7,0,0],[6,0,0]]){
let a=analyze(dataset(new Date(endDate))[0].metrics.slice(0,n).map(v=>({...v,cpuUtilizationPercent:c,memoryUtilizationPercent:m})),{endDate,windowDays:n<=7?7:30})
console.log(n,c,m,classify(a).classification,a.cpu.lowUtilizationDays,a.memory.lowUtilizationDays)}
'@ | node --input-type=module -
```

Database and concurrency probe

```powershell
Set-Location backend
@'
import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import app from './src/app.js'
import Resource from './src/models/Resource.js'
import Metric from './src/models/UsageMetric.js'
import Rec from './src/models/Recommendation.js'
import {buildSyntheticDemoDataset as dataset} from './src/data/demoDataset.js'
import {analyzeSingleResource as run} from './src/services/analysisOrchestration.service.js'
import {getDashboardSummary as summary} from './src/services/dashboard.service.js'
const dbName='cw_'+crypto.randomUUID().replaceAll('-','')
try{
await mongoose.connect(process.env.MONGODB_URI,{dbName,serverSelectionTimeoutMS:10000})
if(mongoose.connection.name!==dbName)throw Error()
await Metric.init()
const reg=async()=> (await request(app).post('/api/auth/register').send({name:'Audit',email:crypto.randomUUID()+'@example.com',password:crypto.randomUUID()+'Ab3'})).body
const a=await reg(), b=await reg(), owner=a.user.id
const data=dataset(), r=await Resource.create({...data[0].resource,owner}),id=r.id
const bulk=async(metrics,user=a)=>{let {status,body}=await request(app).post('/api/resources/'+id+'/metrics/bulk').set('Authorization','Bearer '+user.token).send({metrics});console.log(status,body.insertedCount,body.failedCount,body.errors?.map(e=>[e.index,e.code]))}
const m={date:'2026-02-30',cpuUtilizationPercent:0,memoryUtilizationPercent:0}
await bulk([m],b);await bulk([m]);await bulk([m,...data[0].metrics]);await bulk([m]);await bulk(Array(101).fill(m))
console.log('zero day',await Metric.countDocuments({resource:id,date:new Date('2026-03-02'),cpuUtilizationPercent:0}))
await Promise.all([run(id,owner),run(id,owner)])
console.log('active',await Rec.countDocuments({resource:id,isActive:true}),(await summary(owner)).spending)
await Resource.updateOne({_id:id},{monthlyCostUsd:0})
console.log('edited',(await summary(owner)).spending)
}catch(e){console.log(e.name,e.code,e.stack.split('\n').filter(l=>l.includes('[eval')).slice(-1))}
finally{if(mongoose.connection.readyState===1&&mongoose.connection.name===dbName){for(const model of Object.values(mongoose.models))await model.deleteMany({})}await mongoose.disconnect()}
'@ | node --input-type=module -
```

Corrected import harness

```powershell
Set-Location backend
@'
import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import app from './src/app.js'
import Resource from './src/models/Resource.js'
import Metric from './src/models/UsageMetric.js'
import Rec from './src/models/Recommendation.js'
import {buildSyntheticDemoDataset as dataset} from './src/data/demoDataset.js'
import {analyzeSingleResource as run} from './src/services/analysisOrchestration.service.js'
import {getDashboardSummary as summary} from './src/services/dashboard.service.js'
const dbName='cw_'+crypto.randomUUID().replaceAll('-','')
try{
await mongoose.connect(process.env.MONGODB_URI,{dbName,serverSelectionTimeoutMS:10000})
if(mongoose.connection.name!==dbName)throw Error()
await Metric.init()
const reg=async()=> (await request(app).post('/api/auth/register').send({name:'Audit',email:crypto.randomUUID()+'@example.com',password:crypto.randomUUID()+'Ab3'})).body
const a=await reg(), b=await reg(), owner=a.user.id
const data=dataset(), r=await Resource.create({...data[0].resource,owner}),id=r.id
const bulk=async(metrics,user=a)=>{let {status,body}=await request(app).post('/api/resources/'+id+'/metrics/bulk').set('Authorization','Bearer '+user.token).send({metrics});console.log(status,body.insertedCount,body.failedCount,body.errors?.map(e=>[e.index,e.code]))}
const fs=await import('node:fs'),Papa=(await import('../frontend/node_modules/papaparse/papaparse.js')).default
const lines=fs.readFileSync('../frontend/src/pages/ImportPage.jsx','utf8').split('\n'),part=(i,j)=>lines.slice(i-1,j).join('\n')
const code=[part(12,28),part(70,176),part(178,191),part(198,274),part(306,315)].join('\n')
const csv=['resource_id,date,cpu,memory',...[['2026-12-01','0'],['2026-12-02','2'],['2026-12-02','2'],['2026-12-03',''],['2026-12-04','101'],['2026-02-30','2'],['bad','2'],['2026-12-05','3,4']].map(([d,v])=>[id,d,0,v].join(',')),'unknown,2026-12-02,5,6'].join('\n')
let rows=[],importSummary,fail=false
const resourceMap=new Map([[id,r]]),setRows=v=>rows=v,setImportSummary=v=>importSummary=v,setParseError=console.log,setFileInfo=()=>{},setConfirmOpen=setFileInfo,setImporting=setFileInfo,importing=false,useMemo=f=>f(),addToast=console.log,downloadCsvFile=(n,c)=>console.log(n,c.split('\n').length-1)
const metricsApi={bulkCreate:async(i,metrics)=>{if(fail)throw Error();let {status,body}=await request(app).post('/api/resources/'+i+'/metrics/bulk').set('Authorization','Bearer '+a.token).send({metrics});console.log('HTTP',status);if(status>299)throw {response:{status,data:body}};return body}}
const file={name:'sample.csv',size:csv.length}
const parser={parse:(file,options)=>Papa.parse(csv,options)}
const exec=eval('(async (Papa)=>{'+code.replace('const counts =','processFile(file);const counts =')+';console.log(rows.map(r=>r.status));await handleBulkImport();handleDownloadRejected()})')
await bulk([{date:'2026-12-01',cpuUtilizationPercent:0,memoryUtilizationPercent:0}])
await exec(parser);await exec(parser);fail=true;await exec(parser)
console.log('stored',await Metric.countDocuments({resource:id}))
const same=[{date:'2026-12-09',cpuUtilizationPercent:5,memoryUtilizationPercent:5}]
await Promise.all([bulk(same),bulk(same)])
}catch(e){console.log(e.name,e.code,e instanceof SyntaxError?e.message:'',e.stack.split('\n').filter(l=>l.includes('[eval')).slice(-1))}
finally{if(mongoose.connection.readyState===1&&mongoose.connection.name===dbName){for(const model of Object.values(mongoose.models))await model.deleteMany({})}await mongoose.disconnect()}
'@ | node --input-type=module -
```

## Remediation addendum — Phase 05 Step 5.3.1, 13 December 2026

The original audit above remains a record of the pre-fix implementation. Its line references and temporary source-slicing harness refer to that version. Current tests and migration instructions are in TESTING.md and ARCHITECTURE.md.

| Finding | Before | Verified after remediation |
|---|---|---|
| CW01 — Resolved | Two concurrent analyses produced two active rows, $121.48 savings on $60.74 spend. | One active row, $60.74 monthly and $728.88 annual. Unique partial owner/resource index read back from the configured database. Separate database insert rejected with 11000. Tests cover status preservation, historical rows, atomic replacement and rollback. |
| CW02 — Resolved | Changing monthly cost to zero left $121.48 potential savings. Reloading lost the stale marker. | The same direct cost change left zero potential monthly and annual savings. Persisted resource and recommendation revisions, cost consistency and the UTC window determine freshness. Reanalysis at $50 restored $50 idle savings. Manual writes, deletion, 201 and 207 imports invalidate previous results. Duplicate-only 409 keeps valid results current. |
| CW03 — Resolved | February 30 rolled into March 2 during preview and persistence. | Preview rejects impossible dates. Both APIs returned 400 and persisted no records from the invalid requests. Valid February 29, 2024 and genuine March 2, 2026 were accepted. |

All 23 targeted checks passed. The isolated follow-up probe used the original concurrency and direct update sequence, substituting a genuine March 2 for the invalid date to allow fixture setup. Separate CW03 tests exercise the original invalid input. Demo seed and dashboard API assertions matched the independent integer-cent calculation at $839.74 spend, $172.28 rightsizing, $121.48 conditional idle, $293.76 total monthly, $3,525.12 annual and $545.98 projected. No thresholds or catalogue assumptions changed.

Only CW01–CW03 are closed here. Historical recommendations without provenance need reanalysis. Previous date corruption cannot be reliably inferred from normalized dates. No live browser exercise or production workload stress test was performed.

## Remediation addendum - Step 5.3.2, 13 December 2026

The original audit is retained above. The following dispositions apply to this version.

| ID | Status | Evidence |
|---|---|---|
| CW05 | Resolved | Strict header and record validation rejects the five-field row. Ambiguous malformed multiline quoting blocks the file. BOM, valid quoted fields and zero pass. |
| CW06 | Resolved | All nine original data rows have one outcome each. Eight appear in the first report, nine on replay. All-invalid previews provide downloads. |
| CW07 | Resolved | Tested 106 resources and 106 active decisions with global criteria, filtering, bounded lookup, owner isolation and cross-page simulator selection. Browser verification included last-page deletion. |
| CW13 | Resolved | Recommendation query validation rejects excessive or fractional limits, negative pages and unknown sort and status values. |
| CW22 | Resolved for import handling | Confirmed duplicates require indexed duplicate codes. Inconsistent confirmations, timeouts and server failures are labeled uncertain. Tests covered safe error mapping and formula-resistant exports. Users must check uncertain writes before retrying. |

The original nine-row fixture preinserted December 1. The initial import confirmed one new row (December 2), six invalid preview records, one intra-file duplicate and one existing daily conflict. The eight report lines correspond to physical CSV lines 2 and 4-10. The earlier three inserts included February 30 and an extra-field row. Both now fail validation. Replay inserted zero, reported six invalid rows and three duplicates, and left two records in MongoDB including the original. A 207 write invalidated the earlier recommendation.

The complete suite passed 117/117. The demo retained $839.74 spend, $293.76 monthly potential savings, $3,525.12 annual potential savings and $545.98 projected spending. See TESTING.md for execution details and ARCHITECTURE.md for pagination scaling limits. No other findings are closed in this step.

## Step 5.3.3 outcomes, 14 December 2026

Original findings above describe the audited baseline. [Verification commands and limitations](TESTING.md#step-533-verification-14-december-2026) cover 150 passing tests across 18 files and targeted Chrome checks. The 33 new tests passed separately. Database evidence comes from a disposable local replica set after hosted TLS negotiation failed.

| Finding | Outcome | Evidence |
|---|---|---|
| CW04 | Resolved for catalogue screening | Reject credit-based and shared-core candidates, mismatched family, architecture, region, provider and unsupported sources. Tested capacity limits, no candidate and old-policy staleness. Migration safety remains unverified. |
| CW08 | Resolved | Database tests cover archived and stale 409, ownership, current status updates, configuration replacement and status races. History survives replacement. |
| CW09 | Resolved | Current Implemented actions contribute only to userMarkedImplementedMonthlyEstimate. Chrome verified the estimate and corresponding reduction in outstanding savings. |
| CW10 | Resolved | Fresh process with .env-only origin passed GET and OPTIONS. Unlisted origin returned 403. Production wildcard and missing configuration rejected. |
| CW11 | Resolved for new input | ASCII and multibyte 71/72/73 byte boundaries tested. Overlength legacy passwords require trusted reset. |
| CW12 | Resolved in this lockfile | Two moderate development findings via nodemon 3.1.14 and minimatch 10.2.6. Pinned nodemon 3.1.11 using minimatch 3.1.5. Watcher restart passed. Production audit remained clean and both packages reported zero in final audits. Revisit pin when newer compatible releases are available. |
| CW19 | Resolved for application writes | Transactional deletion passed owner, rollback after child writes, concurrent metric/analysis and orphan checks. Replacement retains Step 5.3.1 transaction protection. |
| CW21 | Mitigated, open | Restricted token forwarding and session clearing. Invalid and expired JWT checks and login throttling passed. XSS can still read localStorage and logout cannot revoke a copied token. |
| CW24 | Resolved for integration suites | Generated database names and guarded cleanup across all suites. Unsafe target, changed lease name and non-test execution rejected. |

CW14–CW18, CW20, CW23 and CW25 remain open or incompletely verified. Setup and status handling received related edits without closing broader findings.

### Reanalysis of all 12 synthetic resources

Two resources remain in each classification. The six classification rules and illustrative catalogue prices are unchanged. Only two targets changed.

| Resource | Previous target and monthly saving | Current target and monthly saving | Reason |
|---|---|---|---|
| internal-api-dev (m5.xlarge) | t3.large $79.42 | m5.large $70.08 | Daily observations cannot establish T3 credit behavior. Same-family projected P95 CPU/memory 28.65/37.88%, peaks 28.76/39.62%. |
| analytics-prep-node (n2-standard-4) | e2-standard-2 $92.86 | n2-standard-2 $70.89 | Insufficient evidence for a family change. Projected P95 CPU/memory 30.98/47.21%, peaks 31.78/47.44%. |

The two idle actions still contribute $60.74 each, conditional on safe shutdown. Eight other resources contribute zero. Independent cent totals and the seeded dashboard agree. Monthly spending remains $839.74. Rightsizing falls from $172.28 to $140.97. Adding $121.48 conditional idle gives $262.45 monthly (previously $293.76), $3,149.40 annually (previously $3,525.12) and $577.29 projected spending (previously $545.98). These figures are advisory estimates.

## Step 5.3.4 outcomes and final implementation status, 14 December 2026

The original findings and prior remediation records above remain historical evidence. The table below gives the current disposition. Verified results apply to the tested application and isolated replica set. Hosted readiness is separate.

| ID | Status | Verification or residual risk |
|---|---|---|
| CW01 | Resolved and verified | Active uniqueness, concurrent writes, history and bounded financial aggregation passed. |
| CW02 | Resolved and verified | Persisted revisions and analysis window guard invalidate stale estimates across resource and metric changes. |
| CW03 | Resolved and verified | Strict UTC calendar validation passed API and CSV fixtures. |
| CW04 | Resolved and verified | Conservative family, architecture, credit and capacity checks passed. Real migration requires workload review. |
| CW05 | Resolved and verified | Structural CSV and quoted-field regressions passed. |
| CW06 | Resolved and verified | Nine-row fixture and replay reconcile all input dispositions. |
| CW07 | Resolved and verified | 106-row inventory, recommendation paging, simulator and lookup regressions passed. |
| CW08 | Resolved and verified | Stale, archived and foreign status writes rejected. Replacement races tested. |
| CW09 | Resolved and verified | User-marked implementation estimates excluded from outstanding savings. |
| CW10 | Resolved and verified | Fresh-process .env loading and origin rejection passed. |
| CW11 | Resolved and verified | ASCII and Unicode byte boundaries passed. Legacy overlength accounts can require recovery. |
| CW12 | Resolved and verified | Both npm audits reported zero findings. Prior watcher restart check retained. |
| CW13 | Resolved and verified | Invalid query bounds and sort/filter parameters rejected. |
| CW14 | Resolved and verified | Largest-remainder tenths total 100.0%. Empty and equal distributions tested. Chrome verified readable labels at 320, 390 and 1440 pixels and a desktop tooltip. |
| CW15 | Resolved and verified | Failed PATCH and deletion requests produced controlled errors. No uncaught errors in final Chrome run. Double analysis submission prevented. |
| CW16 | Resolved and verified | Native modal dialogs, keyboard wrapping, nested Escape, busy protection and focus restoration exercised in Chrome. |
| CW17 | Resolved and verified | Interrupted and 503 verification retained the token and withheld protected pages. Retry, Settings, 401 and cross-tab logout passed. |
| CW18 | Resolved and verified | Removed unreferenced starter page and assets. Direct routes, detail refresh, invalid links, clean source installation, backend imports and frontend build checked. |
| CW19 | Resolved and verified | Atomic deletion rollback, replacement, ownership and orphan checks passed. |
| CW20 | Resolved and verified | Concurrent owner-scoped upserts, same-day replay, unique index collision and recovery after interrupted insertion passed. Fresh account held 12 synthetic resources, 307 observations and two of each class. |
| CW21 | Mitigated with residual risk | Same-origin XSS can still access persistent JWTs. Expiration and local sign-out remain in place. Copied tokens lack server revocation. See architecture for alternatives. |
| CW22 | Resolved and verified | CSV reports sanitize errors, distinguish uncertain writes and protect formula-leading cells. |
| CW23 | Mitigated with residual risk | Indexed time ranges, bounded detail queries, three workers per run, 207 failures, overlapping analyses and reversed browser requests verified. Concurrent requests can repeat work and the full result set still grows with inventory size. No production load claim. |
| CW24 | Resolved and verified | Test database name and handle protections passed. All database tests ran in disposable databases. |
| CW25 | Resolved and verified | Initial landing JavaScript fell from 953.10 to 354.13 kB. Largest chunk 400.63 kB. Zero lint warnings. Cumulative JS increased to 969.38 kB. |

**23 resolved and verified, two mitigated with residual risk.** The final backend run passed 162/162 across 19 files. The new cases cover display rounding, session races, safe errors, demo integrity, bounded queries, partial failure and overlapping analyses. The production build and lint passed. See [testing evidence](TESTING.md#step-534-verification-14-december-2026).

The persisted demo retained $839.74 spending, $140.97 rightsizing, $121.48 conditional idle, $262.45 potential monthly savings, $3,149.40 annual estimate and $577.29 projected monthly spending (31.25% potential reduction). Catalogue rates and classifications were unchanged.

**Readiness** — Ready for the planned final regression review on a transaction-capable local deployment. Atlas returned a TLS internal alert during the read-only check. Hosted startup, health, transaction support and index deployment remain unverified. Review possible duplicate demo identities before deploying the new index. This step does not certify a hosted release or complete submission preparation.

## Step 5.4 final regression review, 14 December 2026

All 25 entries in the Step 5.3.4 table were reviewed against the frozen application, rerun suite and [Step 5.4 evidence](TESTING.md#step-54-final-comprehensive-regression-14-december-2026). The disposition remains **23 resolved and verified, two mitigated with residual risk**. No regression reopened CW01–CW20, CW22, CW24 or CW25. Earlier targeted checks remain supporting evidence for cases outside the final browser journey.

- CW21 remains mitigated. Logout, protected route redirects and unauthorized API rejection passed. Same-origin script execution can still read localStorage. Copied tokens lack server-side revocation before expiry.
- CW23 remains mitigated. Indexed reads, bounded analysis, partial completion and race regressions passed. Overlapping workspace requests can repeat computation and response size grows with inventory. No production-scale performance guarantee is implied.

Atlas connectivity is restored for this run. Read-only startup verification, HTTP 200 with a connected database, replica-set sessions, an aborted snapshot read transaction and the three required unique indexes passed. Atlas access settings and records were unchanged. Integration and Chrome writes ran exclusively on temporary local replica sets.

The suite passed 162/162 across 19 files in 10.10 s without skips. Production build, zero-warning lint and all four npm audits passed. The browser journey and six viewport checks passed with no unexpected API failures or uncaught exceptions in the final runs. A prior navigation cancellation did not recur after waiting for requests to finish. Demo counts and the $262.45 monthly estimate reconciled across stored data and application views.

**Recommendation** — No submission-blocking application defect was identified. Ready to proceed to submission preparation when authorized. Hosted write workflows, physical mobile devices and assistive technology certification were outside this verification. Step 5.4 changed only the two verification documents.
