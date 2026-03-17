import { Pool } from 'pg';
import { config } from './index';

/**
 * PostgreSQL connection pool.
 * Will be initialized when Phase 2 (Database Setup) is implemented.
 */
export const pool = new Pool({
  connectionString: config.database.url,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * Test database connection.
 * Call this on startup to verify DB is reachable.
 */
export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return true;
  } catch {
    return false;
  }
}
