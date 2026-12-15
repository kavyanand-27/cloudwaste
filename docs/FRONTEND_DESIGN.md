# CloudWaste Frontend Design Specification

## Current interface

The final interface uses violet and lime accents, IBM Plex Sans with system fallbacks and tabular monetary values. A compact application rail becomes a drawer on phones. Filters stack on narrow screens and wide tables and the daily heatmap scroll internally. Public routes and the signed-in shell share the theme preference. An inline script reads it before React loads. New sessions default to dark.

The dark spend-stream panel is retained in both themes. Its upper bar represents current monthly spend. The lower bar partitions that same amount into projected spend, rightsizing savings and conditional idle savings using the dashboard summary API. The review count and annual estimate come from that response. The simulator separately reflects selected eligible actions. Neither view verifies cloud bills.

The provider comparison and utilization plots retain distinct data colors. Classification and risk badges follow the active theme. The heatmap supports keyboard navigation, touch selection and an explicit missing-data state. See [verification](TESTING.md#final-redesign-regression).

## Historical proposal

> **Historical design plan, prepared before Phase 04.** This document preserves the original proposals. See [architecture](ARCHITECTURE.md) for the implemented interface and [testing](TESTING.md) for verified behavior.
>
> **Aesthetic:** Dark-first industrial minimalist cloud observability & FinOps console.

---

## 1. Visual Identity & Brand Concept

- **Brand Name:** CloudWaste
- **Logo Concept:** A geometric, crisp vector mark combining a minimal cloud contour with an internal stepped bar/pulse silhouette (representing utilization telemetry and rightsizing). Rendered in `#56C7DF` (primary cyan) with `#34D399` (emerald) accent on dark surfaces.
- **Design Ethos:** Information-dense, high-contrast, restrained radii (`6px`–`8px`), `1px` structural borders, zero decorative gradients or glassmorphism, and strict separation between **synthetic demo data**, **illustrative pricing**, **estimated savings**, and **realized (`Implemented`) savings**.

---

## 2. Design Tokens

### Color Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0B111C` | Main application background |
| `--bg-sidebar` | `#101826` | Compact left navigation rail & top bar |
| `--bg-panel` | `#151F2E` | Cards, tables, chart containers, drawers |
| `--border-subtle` | `#263345` | 1px panel borders, dividers, table rules |
| `--accent-primary` | `#56C7DF` | Primary actions, active nav, CPU series |
| `--accent-secondary` | `#9B8AFB` | Memory series, secondary highlights |
| `--status-savings` | `#34D399` | Estimated/realized savings, `HEALTHY` |
| `--text-primary` | `#E8EDF5` | Headings, primary metrics, body text |
| `--text-secondary` | `#94A3B8` | Labels, metadata, axis ticks |

### Semantic Classification & Risk Colors
- `IDLE`: `#94A3B8` (Slate) | `UNDERUTILIZED`: `#56C7DF` (Cyan) | `BURSTY`: `#F59E0B` (Amber)
- `HEALTHY`: `#34D399` (Emerald) | `OVERLOADED`: `#F43F5E` (Rose) | `INSUFFICIENT_DATA`: `#64748B` (Muted Slate)
- **Risk:** `Low` (`#34D399`), `Medium` (`#F59E0B`), `High` (`#F43F5E`)

### Typography
- **UI Font:** `IBM Plex Sans` (fallback: `Inter`, `system-ui`, `sans-serif`)
- **Numeric / Technical Font:** `IBM Plex Mono` (with `tabular-nums` for aligned tables, costs, percentages, and instance types)

---

## 3. Navigation Structure

- **Public Routes:** `/` (Landing), `/login`, `/register`
- **Authenticated App Shell:** Compact `220px` collapsible left sidebar (`#101826`) + `56px` top status bar (environment/demo badge, "Run Analysis" trigger, user menu):
  - **Dashboard** (`/dashboard`)
  - **Resources** (`/resources`, `/resources/:id`)
  - **Optimization** (`/optimization`)
  - **Data Import** (`/import`)
  - **Pricing Catalogue** (`/catalogue`)
  - **Settings** (`/settings`)

---

## 4. Signature Components

1. **Interactive 30-Day CPU & Memory Heatmap:** 30-column grid per metric (CPU / Memory) with hover tooltips showing exact UTC date, CPU %, Memory %, and missing-day indicators (explicitly styled as "No Data", never `0%`).
2. **Explainable Resource Analysis Inspector:** Displays classification badge, evidence-based explanation, heuristic confidence bar (`0–100`, labelled heuristic), risk badge, completeness meter, and advisory warnings.
3. **Interactive Savings Simulator:** Client-side checkboxes/toggles on `Pending`/`Accepted` recommendations in Optimization Center to preview cumulative monthly & annual savings without mutating backend state until status is updated.
4. **Before-and-After Instance Capacity Comparison:** Side-by-side table comparing current vs. suggested instance (`vCPU`, `Memory GB`, `Monthly Cost`, and projected P95/Max utilization against `70%`/`75%`/`90%` safety limits).
5. **Resource Classification Distribution:** Horizontal stacked/segmented bar + legend from `distributions.classification`.
6. **Cloud Provider Spending & Savings Breakdown:** Grouped bar chart (`spendingByProvider` vs `savingsByProvider`).
7. **Prioritized Optimization Action Queue:** Sortable table (`priorityScore`, `estimatedMonthlySavings`, `analyzedAt`) with inline status actions (`Accept`, `Dismiss`, `Mark Implemented`).
8. **CSV Import Validation Preview:** Papa Parse client-side parser for `resource_id,date,cpu,memory` showing valid vs. invalid rows before calling `POST /api/resources/:id/metrics/bulk`.

---

## 5. Page-by-Page Layout Specifications & Wireframes

### 5.1 Landing Page (`/`)
- Minimalist header (`CloudWaste` logo, `Login`, `Get Started`), concise hero explaining historical utilization analysis & explainable FinOps, 3-column capability strip, and footer noting advisory-only & illustrative pricing.

### 5.2 Login (`/login`) & Register (`/register`)
- Centered `#151F2E` panel (`max-w-md`) on `#0B111C` canvas with `1px solid #263345` border, inline validation, and JWT persistence.

### 5.3 Dashboard (`/dashboard`)
```text
+-------------------------------------------------------------------+
| Top Bar: [Run Full Analysis]  [Seed Demo Data]  [User]            |
+-------------------------------------------------------------------+
| [Current Spend] [Est. Monthly Savings] [Annual Savings] [Analyzed]|
+-----------------------------------+-------------------------------+
| Provider Spend vs Savings (Bar)   | Classification Dist. (Donut)  |
+-----------------------------------+-------------------------------+
| Top Optimization Opportunities (Table: Priority, Resource, Save)  |
+-------------------------------------------------------------------+
```
- Clearly separates `rightsizingMonthlySavings` vs. `conditionalIdleMonthlySavings` and `realizedMonthlySavings`.

### 5.4 Resource Inventory (`/resources`)
- Filter bar (`search`, `cloudProvider`, `resourceType`, `environment`), `+ Add Resource` modal, paginated table with `IBM Plex Mono` cost/spec columns and row click to `/resources/:id`.

### 5.5 Resource Details (`/resources/:id`)
- Header with resource metadata + `Analyze Resource` button.
- Left (60%): 30-day CPU & Memory Utilization Heatmap + Recharts time-series line chart (`GET /api/resources/:id/metrics`).
- Right (40%): Explainable Analysis Inspector + Before/After Instance Comparison.

### 5.6 Optimization Center (`/optimization`)
- Split layout: Left/Top **Interactive Savings Simulator** summary bar; Main **Prioritized Optimization Action Queue** with filters (`classification`, `cloudProvider`, `riskLevel`, `actionStatus`, `implementationEffort`) and `PATCH /api/recommendations/:id/status` controls.

### 5.7 Data Import (`/import`)
- Target resource selector + CSV dropzone (`resource_id,date,cpu,memory`), Papa Parse validation preview table (highlighting out-of-range `0–100` or invalid dates), and `Import` action (`POST /api/resources/:id/metrics/bulk` with `207` partial-write feedback).

### 5.8 Pricing Catalogue (`/catalogue`)
- Prominent `PRICING_DISCLAIMER` banner, provider/region filters, and dense monospace table (`GET /api/catalogue`).

### 5.9 Settings (`/settings`)
- User profile (`GET /api/auth/me`), demo data seeding trigger (`POST /api/demo/seed`), and documentation links.

---

## 6. Responsive, States & Accessibility

- **Responsive:** Desktop (`>=1280px` 12-col grid + `220px` sidebar), Tablet (`768–1279px` collapsed `64px` icon rail), Mobile (`<768px` drawer nav + single-column stacked panels).
- **States:** Skeleton loaders matching panel dimensions; explicit empty states (e.g., "No resources yet — Add Resource or Seed Demo Data"); inline API error banners with retry.
- **Accessibility:** WCAG AA contrast (`#E8EDF5` on `#151F2E` > 11:1), keyboard-navigable tables/modals, `aria-label` on icon buttons, and color + text/icon pairing for all status badges.

---

## 7. Backend API Mapping & Proposed Minor Enhancements

- **Direct Mapping:** All 10 pages map directly to existing endpoints in `docs/API.md` (`auth`, `resources`, `metrics`, `analysis`, `dashboard`, `recommendations`, `catalogue`, `demo`).
- **Unsupported Reference Features Excluded:** Storage analysis, 6-month spending history, and composite efficiency scores are **not** fabricated.
- **Proposed Minor Enhancement (Optional for Phase 04):**
  - `GET /api/dashboard/summary` could optionally return a 30-day aggregated fleet utilization trend if a fleet-wide sparkline is desired; otherwise, per-resource charts use `GET /api/resources/:id/metrics` directly.


---

## 8. Visual Foundation Refinement (Post-Step 4.1)

- **Border & Surface Contrast:** Refined `--border-subtle` to `#1F2D42` on `#151F2E` panels over `#0B111C` canvas for cleaner separation without heavy outlines.
- **Sidebar & Header:** Updated `AppShell` active navigation to use a subtle `2px` `#56C7DF` left accent bar and removed redundant header badges.
- **Dashboard Preview (`DashboardPreviewPage.jsx`):** Implemented the 3-row analytical grid (4 KPI cards, 8/4 Provider Comparison + Classification Distribution, 7/5 Prioritized Opportunities + 30-Day Heatmap) using skeletons and empty states, verified at `1440x900` and `1920x1080` with `0` console errors.


---

## 9. Final UI Polish (Step 4.6)

- **KPI Numerical Hierarchy:** Upgraded KPI card values to `28px` bold `IBM Plex Mono` (`tabular-nums`) with proportional progress bars.
- **Compact Table Proportions:** Tightened cell padding on `/resources` and `/catalogue` so all 9 columns (including `Actions` and `+ Use`) fit cleanly within `1440x900` without horizontal clipping.
- **Responsive Verification:** Verified `1920x1080`, `1440x900`, `1280x720`, `768x1024`, and `390x844` with `0` unintended horizontal overflow and `0` console errors.
