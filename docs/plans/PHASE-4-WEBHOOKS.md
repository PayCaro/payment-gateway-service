# Phase 4: Webhooks

**Prerequisites:** Phase 3 complete. Charges and refunds create/update correctly.

---

## 4.1 Overview

Webhooks notify merchant applications when events occur (e.g. `charge.succeeded`, `refund.created`). The API signs payloads so consumers can verify authenticity.

---

## 4.2 Events to Support

| Event | When triggered |
|-------|----------------|
| `charge.succeeded` | Charge status becomes `succeeded` |
| `charge.failed` | Charge status becomes `failed` |
| `charge.refunded` | Full refund completed on charge |
| `refund.created` | Refund record created |
| `refund.succeeded` | Refund status becomes `succeeded` |

---

## 4.3 Database: webhook_events

**Table: `webhook_events`**

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| merchant_id | UUID | FK to merchants |
| event_type | VARCHAR | e.g. `charge.succeeded` |
| payload | JSONB | Full event payload |
| status | VARCHAR | `pending`, `delivered`, `failed` |
| attempts | INT | Retry count |
| last_attempt_at | TIMESTAMP | |
| next_retry_at | TIMESTAMP | For retry backoff |
| created_at | TIMESTAMP | |

**Indexes:** `merchant_id`, `status`, `next_retry_at`

---

## 4.4 Signing Payloads

Use `WEBHOOK_SECRET` (from env) + HMAC-SHA256:

```
stripe-signature: t=1234567890,v1=base64_hmac_signature
```

- `t` = Unix timestamp
- `v1` = HMAC of `timestamp.payload` (JSON string of payload)
- Merchant verifies: recompute HMAC, compare with `v1`; check `t` is within tolerance (e.g. 5 min) to prevent replay

**Helper:** `src/utils/webhookSigning.ts`

- `signPayload(payload: object): string` → full header value
- `verifySignature(payload: string, signature: string): boolean` → for merchant-side docs

---

## 4.5 Delivery Flow

```mermaid
flowchart LR
    Event[Charge/Refund Event] --> Queue[Insert webhook_events]
    Queue --> Worker[Delivery Worker]
    Worker --> HTTP[POST merchant.webhook_url]
    HTTP --> Success{HTTP 2xx?}
    Success -->|Yes| UpdateOK[status=delivered]
    Success -->|No| Retry[Increment attempts, set next_retry_at]
    Retry --> Worker
```

### Implementation options

1. **Inline (simple):** After charge/refund creation, await HTTP POST to `merchant.webhook_url`. Retry with backoff in same process.
2. **Background job:** Use `node-cron` or `bull` (Redis) to poll `webhook_events` where `status=pending` and `next_retry_at <= now`. Better for production.

### Idempotency

- Include `id` in payload (e.g. `evt_xxx`)
- Merchant can dedupe by `id` to avoid double-processing

---

## 4.6 Payload Format

```json
{
  "id": "evt_xxx",
  "object": "event",
  "type": "charge.succeeded",
  "created": 1234567890,
  "data": {
    "object": {
      "id": "ch_xxx",
      "object": "charge",
      "amount": 1000,
      "currency": "usd",
      "status": "succeeded",
      ...
    }
  }
}
```

---

## 4.7 Merchant Configuration

- `merchants.webhook_url` - URL to POST events
- Optional: `merchants.webhook_secret` - per-merchant secret override (fallback: global `WEBHOOK_SECRET`)

---

## 4.8 Retry Policy

- Max attempts: 5
- Backoff: 1min, 5min, 30min, 2hr, 24hr (or exponential)
- After max: set `status=failed`, stop retrying

---

## 4.9 Files to Create

| File | Purpose |
|------|---------|
| `src/db/migrations/006_create_webhook_events.sql` | Table migration |
| `src/utils/webhookSigning.ts` | HMAC sign/verify |
| `src/services/webhookService.ts` | Create event, queue delivery, retry logic |
| `src/jobs/webhookDelivery.ts` | Cron or worker to process pending events |
| `docs/WEBHOOKS.md` | Consumer docs: how to verify, payload format |

---

## 4.10 Integration Points

In `chargeService.ts` and `refundService.ts`:

- After charge succeeds: `webhookService.emit('charge.succeeded', charge)`
- After charge fails: `webhookService.emit('charge.failed', charge)`
- After refund created: `webhookService.emit('refund.created', refund)`

---

## Execution Order

1. Migration for `webhook_events`
2. `webhookSigning.ts`
3. `webhookService.ts` with emit + delivery logic
4. Wire `emit()` into charge and refund services
5. Add cron/worker for retries
6. Write consumer documentation
