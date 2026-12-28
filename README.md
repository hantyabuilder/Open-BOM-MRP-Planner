# Open BOM & MRP Planner (`open-bom-mrp-planner`)

An enterprise-grade, open-source alternative to NetSuite MRP, SAP PP/MRP, and MRPeasy. Built for modern manufacturers, assembly workshops, and supply chain engineering teams.

## Core Capabilities
1. **Multi-Level Bill of Materials (BOM) Builder:** Nested BOM trees (`Finished Good -> Sub-Assembly -> Raw Material / Purchased Component`) with unit quantities, scrap/shrinkage percentage allowance, UOM conversions, and version control (`DRAFT`, `ACTIVE`, `OBSOLETE`).
2. **Master Production Schedule (MPS) & Demand Forecast:** Schedule finished-product demand quantities and target delivery/production dates across planning buckets (daily/weekly), combining confirmed customer orders with demand forecasts.
3. **Time-Phased MRP Explosion & Net Requirements Engine:** Powered by `decimal.js` for exact financial and quantity calculations backward by lead times, factoring in gross requirements, on-hand stock, safety stock, scheduled receipts, and projected available balances (PAB).
4. **Automated Purchase Requisitions & Work Orders:** Actionable planned purchase orders (grouped by preferred supplier, MOQ, and lead time) and planned production work orders with one-click conversion.
5. **BOM Cost Roll-Up & Supplier Lead-Time Risk Analysis:** Rolled-up standard material costs per finished unit and sub-assembly, highlighting stockout risks and long-lead bottlenecks.
6. **RBAC & Immutable Audit Logs:** Roles for `ADMIN`, `MRP_PLANNER`, and `FINANCE` with secure data masking and comprehensive action tracking.
7. **Public BOM Specification & Lead-Time Lookup:** Accessible via `/bom/:skuCode` for engineering/quality auditing without exposing supplier pricing.
8. **Document Exports:** One-click PDF costed BOM sheets and MRP action plans, plus CSV export on time-phased schedules.

## Getting Started
- Install dependencies: `pnpm install`
- Start dev server: `pnpm dev`
- Seed database: `pnpm db:seed`
