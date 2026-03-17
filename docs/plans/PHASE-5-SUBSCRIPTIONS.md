# Phase 5: Subscriptions & Invoices (Optional)

**Prerequisites:** Phase 3 and 4 complete. Webhooks working.

---

## 5.1 Overview

Add recurring billing: products, plans, subscriptions, and invoices. Suitable for SaaS-style use cases.

---

## 5.2 New Tables

### products

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | `prod_xxx` |
| merchant_id | UUID | FK |
| name | VARCHAR | |
| description | TEXT | |
| metadata | JSONB | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### plans (pricing plans)

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | `plan_xxx` |
| product_id | UUID | FK |
| amount | INT | Price in cents |
| currency | VARCHAR(3) | |
| interval | VARCHAR | `day`, `week`, `month`, `year` |
| interval_count | INT | e.g. 1 for monthly, 3 for quarterly |
| metadata | JSONB | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### subscriptions

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | `sub_xxx` |
| customer_id | UUID | FK |
| plan_id | UUID | FK |
| status | VARCHAR | `active`, `canceled`, `past_due`, `trialing` |
| current_period_start | TIMESTAMP | |
| current_period_end | TIMESTAMP | |
| cancel_at_period_end | BOOLEAN | |
| canceled_at | TIMESTAMP | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### subscription_items (for multi-plan subs later)

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | `si_xxx` |
| subscription_id | UUID | FK |
| plan_id | UUID | FK |
| quantity | INT | Default 1 |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### invoices

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | `in_xxx` |
| customer_id | UUID | FK |
| subscription_id | UUID | FK (nullable for one-off) |
| amount_due | INT | |
| amount_paid | INT | |
| status | VARCHAR | `draft`, `open`, `paid`, `void`, `uncollectible` |
| period_start | TIMESTAMP | |
| period_end | TIMESTAMP | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### invoice_items

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | `ii_xxx` |
| invoice_id | UUID | FK |
| plan_id | UUID | FK |
| amount | INT | |
| quantity | INT | |
| created_at | TIMESTAMP | |

---

## 5.3 API Endpoints

### Products

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/products` | Create product |
| GET | `/v1/products` | List products |
| GET | `/v1/products/:id` | Get product |

### Plans

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/plans` | Create plan (linked to product) |
| GET | `/v1/plans` | List plans |
| GET | `/v1/plans/:id` | Get plan |

### Subscriptions

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/subscriptions` | Create subscription (customer + plan) |
| GET | `/v1/subscriptions` | List subscriptions |
| GET | `/v1/subscriptions/:id` | Get subscription |
| PATCH | `/v1/subscriptions/:id` | Update (e.g. cancel_at_period_end) |
| DELETE | `/v1/subscriptions/:id` | Cancel immediately or at period end |

### Invoices

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/invoices` | Create invoice (or auto-create from subscription) |
| GET | `/v1/invoices` | List invoices |
| GET | `/v1/invoices/:id` | Get invoice |
| POST | `/v1/invoices/:id/pay` | Pay invoice (creates charge, updates status) |

---

## 5.4 Billing Cycle Logic

1. **Create subscription:** Set `current_period_start = now`, `current_period_end = now + interval` (e.g. +1 month)
2. **Recurring job (cron):** Run daily
   - Find subscriptions where `current_period_end <= now` and `status = active`
   - For each: create invoice, create charge, on success:
     - Update `current_period_start` = old `current_period_end`
     - Update `current_period_end` = new start + interval
     - Emit `invoice.paid`, `subscription.updated`
   - On charge failure: set `status = past_due`, emit `invoice.payment_failed`, retry later

---

## 5.5 Webhook Events (Phase 5)

| Event | When |
|-------|------|
| `customer.subscription.created` | New subscription |
| `customer.subscription.updated` | Period renewed, plan changed |
| `customer.subscription.deleted` | Canceled |
| `invoice.created` | Invoice generated |
| `invoice.paid` | Invoice payment succeeded |
| `invoice.payment_failed` | Charge failed |

---

## 5.6 File Structure

```
src/
├── routes/v1/
│   ├── products.ts
│   ├── plans.ts
│   ├── subscriptions.ts
│   └── invoices.ts
├── services/
│   ├── productService.ts
│   ├── planService.ts
│   ├── subscriptionService.ts
│   ├── invoiceService.ts
│   └── billingCycleService.ts  # Cron logic
├── jobs/
│   └── billingCycle.ts        # Run recurring billing
└── db/migrations/
    ├── 007_create_products.sql
    ├── 008_create_plans.sql
    ├── 009_create_subscriptions.sql
    ├── 010_create_invoices.sql
    └── 011_create_invoice_items.sql
```

---

## 5.7 Execution Order

1. Migrations for all new tables
2. Product and Plan services + routes
3. Subscription service + routes (create, list, get, cancel)
4. Invoice service + routes
5. Billing cycle cron job
6. Webhook events for subscription/invoice lifecycle
7. Documentation
