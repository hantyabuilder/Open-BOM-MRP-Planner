# Contributing to Open BOM & MRP Planner

Thank you for your interest in contributing to `open-bom-mrp-planner`! We welcome bug reports, pull requests, and feature suggestions to build the world's best open-source MRP engine.

## Development Workflow
1. Fork and clone the repository.
2. Install dependencies: `pnpm install`
3. Start development server: `pnpm dev`
4. Run tests: `pnpm test`

## Code Standards
- Use TypeScript with strict typing.
- Use `decimal.js` for all financial, currency, cost roll-up, and inventory quantity calculations.
- Maintain RBAC permissions and audit logging for all transactional changes (BOM modifications, MRP runs, PO/WO releases).
