# payment-gateway-service

A Stripe clone payment gateway API built with Express.js and PostgreSQL.

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL (optional for Phase 1; required for Phase 2+)

### Install

```bash
npm install
```

### Configure

```bash
cp .env.example .env
# Edit .env with your settings
```

### Run

```bash
# Development (with hot reload)
npm run dev

# Production build
npm run build && npm start
```

Default port is **3001** (configurable via `PORT` in `.env`).

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/ready` | Readiness (includes DB check) |

## Project Structure

```
src/
├── config/       # App config, database
├── middleware/   # Auth, error handling
├── models/       # (Phase 2+)
├── routes/       # API routes
├── services/     # (Phase 3+)
├── db/           # Migrations, seeds (Phase 2+)
├── utils/        # Helpers
├── types/        # TypeScript types
├── app.ts
└── server.ts
```

## Future Phases

Detailed plans are in [`docs/plans/`](./docs/plans/):

- **Phase 2:** Database schema, migrations, seeds
- **Phase 3:** Authentication & Core APIs (Customers, Charges, Refunds)
- **Phase 4:** Webhooks
- **Phase 5:** Subscriptions & Invoices
