# CloudWaste Code0 activity record

The project owner used the Code0 VS Code extension for five activities. The first three were consultations. Activities 4 and 5 included direct edits and checks reported by the owner. Antigravity handled initial implementation. Codex independently reviewed the current files and ran the verification described below. The prompts are recorded separately from summaries of the work.

## Activity 1 — One utilization record per resource per UTC day

**Context and question (Phase 02).** The original record summarizes the question as whether the `UsageMetric` Mongoose schema could store daily CPU and memory observations without duplicates. Exact prompt wording was not recorded. The metric write API was still planned at the time.

**Code0 review.** A unique compound key on resource and date only compares the stored timestamps. Code0 recommended normalizing dates to UTC midnight, checking the deployed index in MongoDB Atlas and handling duplicate-key errors.

**Independent check.** The same resource can have different timestamps on the same calendar day. Mapping both to `00:00:00.000Z` makes the database key represent the intended daily identity.

**Implementation.** The initial implementation introduced [UTC normalization](../backend/src/utils/date.js), a [schema setter and update hooks](../backend/src/models/UsageMetric.js) for creates, saves, bulk inserts, updates and upserts, and [duplicate-key helpers](../backend/src/utils/dbErrors.js). CPU and memory retained their 0–100 bounds. The unique key remained `{ resource: 1, date: 1 }`. Strict calendar validation was strengthened later during independent remediation.

**Evidence.** The original Atlas check verified the unique index. The second insert for the same resource at `2026-12-10T03:30:00.000Z` and `2026-12-10T21:45:00.000Z` was rejected with code 11000. The activity record lists six [unit tests](../backend/tests/usageMetric.unit.test.js) and two [integration tests](../backend/tests/usageMetric.integration.test.js). The full suite at that stage passed 13 tests in four files.

## Activity 2 — P95 on small datasets

**Context and recorded prompt (Phase 03).** The statistical engine needed a predictable percentile definition for sparse utilization histories.

> Is the P95 calculation in `statistics.js` correct for small datasets?

**Code0 review.** The existing R-7 linear interpolation agreed with Excel’s `PERCENTILE.INC`. A singleton returns its own value. For two observations of 10 and 20, interpolation gives 19.5 while nearest rank gives 20. Small samples provide limited evidence about the upper tail.

**Independent check.** For sorted values `[10, 20]`, the zero-based index is `0.95 × (2 − 1) = 0.95`. Interpolation gives `10 + 0.95 × (20 − 10) = 19.5`.

**Implementation and evidence.** The initial implementation retained [percentile and P95](../backend/src/utils/statistics.js). [Regression tests](../backend/tests/statistics.test.js) assert 19.5 for both `[10, 20]` and `[20, 10]`. Daily P95 cannot reveal intraday peaks absent from the measurements.

## Activity 3 — Concurrent active recommendations

**Context and manually entered prompt (Phase 05, Step 5.2).** The independent audit reproduced duplicate active recommendations and inflated savings when two analyses ran together.

> How can I prevent duplicate active recommendations when two analysis requests run at the same time in MongoDB?

**Code0 review.** The recorded consultation identified the race in `persistRecommendation()`. Code0 recommended reconciling existing duplicates, adding a partial unique owner/resource index for active decisions, using transactions with bounded retries and rereading the winning record. Transactions require a replica set or sharded cluster.

**Independent evaluation.** Codex found no existing index enforcing the active-record rule. The configured deployment supported sessions and replica-set transactions. A preflight aggregation found zero duplicate active groups. The unique index enforces cardinality. A transaction also protects the previous recommendation if replacement fails.

**Implementation (Step 5.3.1).** Codex added the [active-only index](../backend/src/models/Recommendation.js), [dry-run and apply migration](../backend/scripts/reconcileRecommendations.js), [transaction retries](../backend/src/utils/transaction.js), [per-resource analysis coordination](../backend/src/services/analysisOrchestration.service.js), input revisions and defensive savings aggregation. Related strict calendar validation was independent remediation. Code0 did not perform these changes.

**Evidence.** The deployed index was read back. [Database regressions](../backend/tests/remediation.integration.test.js) rejected a second active insertion with code 11000, retained inactive history, preserved Accepted on unchanged decisions, reset a material replacement to Pending and rolled back an injected failure. Two and four overlapping requests each produced one winning ID per run. The migration fixture retained all four records and a second run found no duplicate groups. The combined CW01–CW03 checks passed 23/23.

See the [independent audit](INDEPENDENT_AUDIT.md) and [final regression results](TESTING.md#step-54-final-comprehensive-regression-14-december-2026) for the distinction between historical checks, read-only Atlas verification and isolated database writes.

## Activity 4 — Backend testing and maintenance

### Prompts entered by the project owner

1. Can you check my backend test cases and run them to see if everything works correctly?
2. Why is the validateSync warning coming? Is it something we need to fix in our code?
3. Okay, fix those deprecated validateSync calls in the test files without changing the application logic. Run the tests again and check if the warnings are gone.

### Code0 execution and direct test edits

The owner reports that Code0 ran 115 tests across 13 non-integration files twice. It excluded integration tests because it could not establish that the database was disposable. Both runs passed. Code0 traced Mongoose validateSync deprecations to tests and replaced the calls with awaited validate() assertions in [models.test.js](../backend/tests/models.test.js) and [usageMetric.unit.test.js](../backend/tests/usageMetric.unit.test.js). It reported no further deprecation warnings.

### Independent Codex verification

The two files retain positive validation and field-specific rejection checks for users, resources, daily metrics and recommendations. Zero utilization, invalid dates, UTC normalization, index shape, default status and duplicate-key handling are covered. Codex reproduced 115 passes, then ran all 162 tests across 19 files on a disposable replica set. Neither run emitted a validateSync warning. The full run belongs to Codex alone.

## Activity 5 — Frontend testing and bug fixes

### Prompts entered by the project owner

1. Can you check my frontend code for any bugs or issues and run the build and lint checks?
2. Okay, fix both issues without changing my frontend design or existing functionality. Make sure the dashboard still shows the previous data when refreshing fails, and check the build and lint again.

### Code0 source review and direct frontend edits

The owner reports that Code0 identified a potential download timing problem and a rendering condition that hid the previous dashboard snapshot after a refresh error. In [ImportPage.jsx](../frontend/src/pages/ImportPage.jsx) it attached the link before clicking, removed it afterward and deferred Blob URL revocation. In [DashboardPage.jsx](../frontend/src/pages/DashboardPage.jsx) it allowed an error message to coexist with the previous populated or empty state. The owner also reports Code0 ran frontend build and lint checks.

### Independent Codex verification

Chrome downloaded all four unsuccessful records from a five-row import. The dashboard distinguished an initial failure from a failed refresh, retained the previous populated or empty state and recovered on retry. Build and lint passed. See the [test record](TESTING.md#independent-verification-of-code0-activities-4-and-5) for the controlled failures and evidence limits. No further source correction was necessary.
