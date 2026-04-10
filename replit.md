# Pharmacy Management System

## Overview

A full-stack Pharmacy Management System with admin login, medicine inventory, billing, and alerts. Built as a professional SaaS-style dashboard.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/pharmacy)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL (raw SQL, no ORM)
- **DB Driver**: pg (psycopg2-equivalent for Node.js — raw parameterized queries)
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle for API server)

## Architecture

- `artifacts/pharmacy/` — React + Vite frontend (dashboard, medicines, billing, alerts)
- `artifacts/api-server/` — Express backend with raw SQL via pg Pool
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API)
- `lib/api-client-react/` — Generated React Query hooks (from Orval codegen)
- `lib/api-zod/` — Generated Zod validation schemas

## Database Design (pharmacy_db)

All queries use raw parameterized SQL (no ORM). Tables:

- **admin**: id, username, password — default: admin / admin123
- **medicines**: medicine_id, name, price, quantity, expiry_date
- **sales**: sale_id, medicine_id (FK), quantity_sold, total_price, sale_date

## Backend Routes (artifacts/api-server/src/routes/)

- `POST /api/login` — Verify admin credentials (raw SQL SELECT)
- `GET /api/medicines` — List all medicines, optional ?search= filter (ILIKE)
- `POST /api/medicines` — Add medicine (INSERT)
- `GET /api/medicines/:id` — Get single medicine
- `PUT /api/medicines/:id` — Update medicine (dynamic UPDATE)
- `DELETE /api/medicines/:id` — Delete medicine
- `POST /api/sales` — Create sale with stock deduction (BEGIN/COMMIT/ROLLBACK transaction)
- `GET /api/sales` — Recent sales with JOIN
- `GET /api/alerts` — Low stock + expiring soon + expired medicines
- `GET /api/dashboard/summary` — Aggregate stats for dashboard

## Business Logic

- Low stock: quantity < 10
- Expiry alert: within 30 days
- Sale uses DB transaction: checks stock → deducts → inserts sale record
- All SQL uses parameterized queries ($1, $2, ...) to prevent SQL injection

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Default Admin Credentials

- Username: `admin`
- Password: `admin123`
