import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT ?? '3001', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  database: {
    url: process.env.DATABASE_URL ?? 'postgresql://localhost:5432/payment_gateway',
  },
  api: {
    secretKey: process.env.API_SECRET_KEY ?? '',
    webhookSecret: process.env.WEBHOOK_SECRET ?? '',
  },
} as const;
