# Phase 3: Authentication & Core APIs

**Prerequisites:** Phase 2 complete. Database tables exist. Seed merchant with API key.

---

## 3.1 API Key Authentication

### Middleware: `src/middleware/auth.ts`

**Behavior**

- Extract key from `Authorization: Bearer <key>` or `x-api-key` header
- If missing: return `401 { "error": { "message": "Missing API key", "code": "unauthorized" } }`
- Hash provided key (SHA-256) and look up in `merchants`
- If not found: return `401 { "error": { "message": "Invalid API key", "code": "invalid_api_key" } }`
- Attach `req.merchant = { id, name, email }` for downstream use

**Storage format**

- Store `SHA256(api_key)` in `merchants.api_key_hash`
- API keys: `pk_test_xxxx` (test) or `pk_live_xxxx` (live)

### Apply middleware

- Mount on `/v1/*` routes only
- Exclude: `/health`, `/health/ready`, `/v1/webhooks` (webhook endpoint may use different auth)

---

## 3.2 REST API Routes

### Base path: `/v1`

### Customers API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/customers` | Create customer. Body: `{ "email", "metadata" }` |
| GET | `/v1/customers` | List customers (paginated: `limit`, `starting_after`) |
| GET | `/v1/customers/:id` | Get customer by ID |

**Response format (Stripe-like)**

```json
{
  "id": "cus_xxx",
  "object": "customer",
  "email": "user@example.com",
  "metadata": {},
  "created": 1234567890
}
```

### Payment Methods API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/payment_methods` | Attach to customer. Body: `{ "customer", "type": "card", "card": { "number", "exp_month", "exp_year", "cvc" } }` (simulated - no real processing) |
| GET | `/v1/customers/:id/payment_methods` | List payment methods for customer |
| DELETE | `/v1/payment_methods/:id` | Detach payment method |

**Simulated card handling**

- For learning: accept card details, store last4 + brand only (never store full number)
- Validate format (Luhn optional), expiry
- Return `pm_xxx` ID

### Charges API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/charges` | Create charge. Body: `{ "amount", "currency", "customer", "payment_method", "metadata" }` |

**Flow**

1. Validate amount (positive, in cents), currency (3-letter)
2. Verify customer + payment_method belong to same merchant
3. Insert charge with `status: pending`
4. Simulate processing: set `status: succeeded` (or `failed` with `failure_code` for testing)
5. Return charge object
6. (Phase 4) Trigger webhook `charge.succeeded` / `charge.failed`

### Refunds API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/v1/refunds` | Create refund. Body: `{ "charge", "amount" (optional - full refund if omitted), "reason" }` |
| GET | `/v1/refunds/:id` | Get refund |

**Validation**

- Charge must exist and have `status: succeeded`
- Refund amount cannot exceed charge amount
- Partial refunds: track remaining refundable amount

---

## 3.3 File Structure

```
src/
├── routes/
│   ├── v1/
│   │   ├── index.ts      # Mount all v1 routes, apply auth
│   │   ├── customers.ts
│   │   ├── paymentMethods.ts
│   │   ├── charges.ts
│   │   └── refunds.ts
├── services/
│   ├── customerService.ts
│   ├── paymentMethodService.ts
│   ├── chargeService.ts
│   └── refundService.ts
├── middleware/
│   └── auth.ts
└── utils/
    └── ids.ts           # Generate cus_xxx, pm_xxx, etc.
```

---

## 3.4 Validation

- Use `zod` or `express-validator` for request body validation
- Return `400` with field errors for invalid input
- Stripe-style error format: `{ "error": { "message": "...", "code": "invalid_request_error", "param": "amount" } }`

---

## 3.5 Pagination

For list endpoints: `limit` (default 10, max 100), `starting_after` (cursor: id of last item from previous page).

---

## Execution Order

1. Create `src/utils/ids.ts` for ID generation
2. Create `src/middleware/auth.ts`
3. Create `src/services/customerService.ts` and `src/routes/v1/customers.ts`
4. Wire routes in `src/routes/index.ts` under `/v1`
5. Repeat for payment methods, charges, refunds
