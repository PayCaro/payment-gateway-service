# Phase 2: Database Setup

**Prerequisites:** Phase 1 complete. PostgreSQL installed locally or via Docker.

---

## 2.1 PostgreSQL Connection

### Tasks

1. **Verify connection in `src/config/database.ts`**
   - Already scaffolded; ensure connection pool works
   - Add retry logic for startup (optional)
   - Log connection errors clearly

2. **Graceful shutdown**
   - Already in `src/server.ts` via `pool.end()`
   - Ensure no hanging connections

### Files to modify

- [src/config/database.ts](src/config/database.ts) - Add connection retry, improve error messages

---

## 2.2 Schema Design

### Tables

| Table | Columns | Notes |
|-------|---------|-------|
| `merchants` | `id` (UUID PK), `name`, `email`, `api_key_hash`, `webhook_url`, `created_at`, `updated_at` | API key owners |
| `customers` | `id` (UUID PK), `merchant_id` (FK), `email`, `metadata` (JSONB), `created_at`, `updated_at` | Customer IDs: `cus_xxx` |
| `payment_methods` | `id` (UUID PK), `customer_id` (FK), `type` (VARCHAR), `card_last4`, `card_brand`, `card_exp_month`, `card_exp_year`, `created_at` | IDs: `pm_xxx` |
| `charges` | `id` (UUID PK), `customer_id` (FK), `payment_method_id` (FK), `amount` (INT cents), `currency` (VARCHAR 3), `status` (succeeded/failed/pending), `metadata` (JSONB), `failure_code`, `created_at` | IDs: `ch_xxx` |
| `refunds` | `id` (UUID PK), `charge_id` (FK), `amount` (INT), `status`, `reason`, `created_at` | IDs: `re_xxx` |

### SQL migrations to create

Create files in `src/db/migrations/`:

- `001_create_merchants.sql`
- `002_create_customers.sql`
- `003_create_payment_methods.sql`
- `004_create_charges.sql`
- `005_create_refunds.sql`

### Migration runner

Options:

1. **node-pg-migrate** - Already in scripts; add config in `migrate-config.js`
2. **Raw SQL + simple runner** - Custom script that runs `*.sql` files in order
3. **Prisma** - Migrate to Prisma for schema-as-code (larger refactor)

### Indexes

- `customers.merchant_id` (for scoping)
- `charges.customer_id`, `charges.status`, `charges.created_at`
- `payment_methods.customer_id`
- `refunds.charge_id`

---

## 2.3 Seed Data

Create `src/db/seeds/001_merchant.ts`:

- Insert a test merchant with known API key
- Use SHA-256 hash for `api_key_hash` (e.g. `pk_test_xxxx` -> hashed)

---

## 2.4 ID Prefix Convention

| Entity | Prefix | Example |
|--------|--------|---------|
| Customer | `cus_` | `cus_abc123...` |
| Payment Method | `pm_` | `pm_xyz789...` |
| Charge | `ch_` | `ch_def456...` |
| Refund | `re_` | `re_ghi789...` |

Use `uuid` + base64url encode, or short random string. Helper in `src/utils/ids.ts`.

---

## Execution Order

1. Create migration files
2. Add migration runner script
3. Run migrations
4. Create seed script
5. Update `testConnection()` to verify tables exist (optional)
