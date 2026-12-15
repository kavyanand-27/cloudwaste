# CloudWaste sample utilization CSVs

Use the [template](utilization-template.csv), [example](utilization-example.csv) or [sample dataset](sample-usage-metrics.csv). Replace **every** sample resource identifier with an ID from your own account. Open Resource Inventory, select a resource and copy the last segment of its details URL. Use distinct resources for distinct workloads. Adjust sample dates to fall inside the current 30-day UTC window if you want them included in analysis.

Open **Data Import**, choose the CSV, review the preview and confirm the valid rows. Download the rejection report if needed, then run analysis. See [API contracts](../docs/API.md#usage-metrics).

## Required CSV Columns
- `resource_id`: MongoDB `Resource._id` owned by your authenticated account (copy from Resource Inventory or Resource Details).
- `date`: Calendar date in `YYYY-MM-DD` or an ISO timestamp with an explicit timezone (normalized to UTC midnight).
- `cpu`: CPU utilization percentage (`0` to `100`).
- `memory`: Memory utilization percentage (`0` to `100`).

## Duplicate Handling & Limits
- Duplicate `(resource_id, date)` rows within the same CSV are flagged and skipped during import.
- Existing daily records in MongoDB are not overwritten (`409` / partial-success `207` reported accurately).
- Client-side limits: max `2 MB` file size and `1,000` rows per upload; backend batches are bounded to `100` records per request.

## Step 5.3.2 - preparing a file

Use UTF-8 with an optional BOM. Supply each of resource_id,date,cpu,memory exactly once with no extra headers. Header order may vary. Comma-separated fields may be quoted with double quotes. Double an embedded quote. Blank physical lines are ignored. The first nonblank record is the header. Empty data, ambiguous multiline quotes, invalid headers or exceeding 1,000 nonblank data records or 2 MiB blocks the file.

A row with missing or extra fields, malformed quoting confined to that row, missing or unauthorized ID, impossible date, empty utilization or a non-decimal or out-of-range value is invalid. Zero is valid. Use YYYY-MM-DD or ISO time with Z or an explicit offset. The first valid row for an ID and UTC day wins within a file.

The report header is `row_number,resource_id,date,cpu,memory,stage,outcome,reason`. Row numbers are physical starting lines, including the header and skipped blank lines. The four named source values are retained, with missing values empty. Extra fields are not exported. Report stages are preview, request, database and confirmation. All fields are quoted, embedded quotes doubled and formula-like text prefixed with an apostrophe, including hidden prefixes after whitespace or controls. Plain numeric values remain usable.

The summary counts imported, invalid, duplicate (file or database), rejected, failed and uncertain records once each. Every outcome except imported is downloadable, including all-invalid previews. Check uncertain writes against stored daily metrics before retrying. Re-select the file for a new attempt. Run analysis again after new records are inserted.
