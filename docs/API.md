# CloudWaste REST API Reference

See [setup instructions](../README.md#installation-and-configuration) for the API origin and environment. All endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require `Authorization: Bearer <token>`.

## Health
- `GET /api/health` — Service and MongoDB connection status.

## Authentication
- `POST /api/auth/register` — `{ name, email, password }` → `201 { user, token }`
- `POST /api/auth/login` — `{ email, password }` → `200 { user, token }`
- `GET /api/auth/me` — `200 { user }`

## Resources

- `POST /api/resources/lookup` — Send `{ ids: [...] }` to resolve owned resources for CSV validation.
- `GET /api/resources` — Query: `page`, `limit`, `search`, `cloudProvider`, `resourceType`, `environment`
- `GET /api/resources/:id` — `200 { resource }`
- `POST /api/resources` — `201 { resource }`
- `PUT /api/resources/:id` — `200 { resource }`
- `DELETE /api/resources/:id` — `200 { deletedResourceId, deletedMetricsCount, deletedRecommendationsCount }`

## Usage Metrics
- `GET /api/resources/:id/metrics` — Query: `startDate`, `endDate` (chronological)
- `POST /api/resources/:id/metrics` — `{ date, cpuUtilizationPercent, memoryUtilizationPercent }` → `201 { metric }` (`409` on duplicate day)
- `POST /api/resources/:id/metrics/bulk` — `{ metrics: [...] }` (max `100` items) → `201` / `207` / `409`
- `DELETE /api/resources/:id/metrics/:metricId` — `200 { deletedMetricId }`

### Sample CSV Format (`sample-data/sample-usage-metrics.csv`)
```csv
resource_id,date,cpu,memory
REPLACE_WITH_YOUR_RESOURCE_ID,2026-12-01,12.5,22.0
```
Replace each sample identifier with the MongoDB `_id` of an owned resource. The frontend resolves these IDs before sending JSON batches. See [CSV examples](../sample-data/README.md).

## Analysis
- `POST /api/analysis/run` — Optional `{ windowDays }` → analyzes all user resources.
- `POST /api/analysis/resources/:id` — Optional `{ windowDays }` → analyzes a single resource.
- `GET /api/analysis/resources/:id` — Returns latest active analysis for a resource.

## Dashboard
- `GET /api/dashboard/summary` — Returns `totalResources`, `analyzedResources`, `resourcesRequiringOptimization`, `spending`, `distributions`, `topOptimizationOpportunities`, and `recentAnalyses`.
- `GET /api/dashboard/heatmap` — Query: `days` (max `30`), `limit` (max `25`) → Returns bounded 30-day UTC utilization grid for owned resources.

## Recommendations
- `GET /api/recommendations` — Query: `classification`, `cloudProvider`, `riskLevel`, `actionStatus`, `implementationEffort`, `sortBy` (`priorityScore` | `estimatedMonthlySavings` | `analyzedAt`), `order` (`asc` | `desc`), `page`, `limit`.
- `GET /api/recommendations/:id` — `200 { recommendation }`
- `PATCH /api/recommendations/:id/status` — `{ actionStatus: "Pending" | "Accepted" | "Dismissed" | "Implemented" }`

## Pricing Catalogue & Demo
- `GET /api/catalogue` — Query: `cloudProvider`, `region` → `{ disclaimer, count, items }`
- `POST /api/demo/seed` — Idempotently seeds 12 synthetic demo resources, historical metrics, and recommendations for the authenticated user.

## Phase 05 Step 5.3.1 — input and freshness contract

- Send metric dates and date filters as `YYYY-MM-DD` or a calendar-valid ISO timestamp with uppercase T and Z or an explicit ±HH:MM offset up to ±14:00. Time uses 00–23 hours, minutes and optional seconds 00–59, with optional 1–9 fractional digits after seconds. Local timestamps, impossible days and rollover times return 400. Source calendar validation precedes conversion to a UTC day. For example, `2026-03-01T00:15:00+05:30` belongs to February 28 UTC.
- Invalid input rejects the whole request before writes. Bulk insertion returns 201 for all new rows, 207 for a mix and 409 for all duplicates. Error indices are zero-based. Only batches inserting rows advance the input revision.
- Resource inputRevision is server managed. Recommendations include inputRevision, analysisPeriod and computed isStale. Latest analysis GET returns the saved period, statistics, completeness, recommendation and top-level isStale. Legacy snapshots may lack period or evidence. Show a reanalysis prompt when stale. Use the existing analysis POST routes to refresh.
- The active recommendation list includes stale rows for inspection. An active stale status change returns 409. Dashboard summary adds staleResources. Only current, distinct resources contribute to analyzed totals, opportunities and estimates. The simulator accepts current positive Pending/Accepted estimates only.

## Step 5.3.2 - bounded list and CSV requests

- GET /api/resources supports page (1-based), limit (1-100, default 20), search (literal name, instance or region), cloudProvider, environment and resourceType. Order by resourceName, monthlyCostUsd, savings or createdAt with sortBy and order=asc/desc. The default remains newest first. The inventory uses inventory=1 to include classification and savings. Filter classification by the six analysis classes, STALE or NOT_ANALYZED. Derived filters and savings ordering run before paging.
- GET /api/recommendations returns owner-scoped active rows with freshness flags. Both list endpoints return items and pagination with page, limit, total and totalPages (minimum 1). Page range is 1 through 100000000. Recommendation sort keys include priorityScore, estimatedMonthlySavings and analyzedAt, with priority and savings aliases. Invalid bounds, unknown sort values, provider, classification, risk, status or effort filters return 400. Ties use ascending document ID.
- POST /api/resources/lookup accepts authenticated JSON `{"ids":["<24-hex-resource-id>"]}` with 1-100 IDs. Only matching owned resources appear in items, each with _id and resourceName. Foreign and missing IDs are indistinguishable. Invalid shapes return 400. The bulk write still checks ownership independently.
- Bulk confirmation uses HTTP status, insertedCount, failedCount and errors indexed relative to the request batch. A 207 must reconcile exactly. A structured 409 with code 11000 marks duplicate records. Unconfirmed results must be reconciled against stored metrics before retry.

## Step 5.3.3 contract changes

- Registration requires at least eight characters including an ASCII letter and digit. Registration and login reject malformed Unicode and inputs over [bcrypt's 72 UTF-8 byte limit](https://github.com/kelektiv/node.bcrypt.js#security-issues-and-concerns) with 400. There is no silent truncation. Legacy users with longer passwords need a trusted password reset. The discarded suffix cannot be recovered or verified from a hash. No self-service reset endpoint is provided.
- Use expiring HS256 bearer tokens. JWT_EXPIRES_IN accepts a positive integer with s, m, h or d and defaults to 7d. Invalid or expired credentials return 401. Authentication throttling returns 429. CORS_ORIGIN accepts comma-separated exact HTTP(S) origins without paths, trailing slashes or wildcards. Development defaults to http://localhost:5173. Production requires explicit configuration. Disallowed origins receive 403. Requests without Origin still undergo normal authentication.
- PATCH status returns 409 for archived or stale decisions, 403 for another owner and 404 for missing IDs. Reload after a conflict and reanalyze stale inputs. Resource deletion atomically removes owned metrics and recommendations including archives.
- Dashboard summary replaces realizedMonthlySavings with userMarkedImplementedMonthlyEstimate. This is the estimated monthly value of current actions marked Implemented by users. No billing data is verified. Only current Pending and Accepted recommendations contribute to outstanding estimates. Dismissed, archived, stale and implemented rows are excluded from opportunities. Reanalyze old UNDERUTILIZED decisions before relying on totals. Confidence scores are heuristic points out of 100.

## Step 5.3.4 reliability contract

- GET /api/resources/:id/metrics?view=details returns a chronological union of the current 30 UTC days and the latest 15 stored observations. Dates are deduplicated. Omit startDate and endDate in this mode. Invalid view or mixed filters return 400. Omitting view preserves the original history endpoint.
- POST /api/analysis/run returns analyzedCount, results, failedCount and failures. Each failure has a resourceId and a safe message. HTTP 200 indicates that all enumerated resources succeeded, including an empty workspace. HTTP 207 means at least one resource failed, possibly all. Each success committed independently. Check failedCount even with an HTTP client that resolves 207. A request-level failure before enumeration uses normal HTTP errors. After a timeout, refresh before retrying because committed work persists.
- POST /api/demo/seed returns 201 and counts for this call. Concurrent requests may divide newly created resources and metrics between them. Replaying the same day fills missing rows and preserves existing values. A later UTC day can add new historical days. Retry interrupted loads to complete the dataset.
