import pool from './db';

async function initDB() {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS logs (
      id SERIAL PRIMARY KEY,
      level VARCHAR(20) NOT NULL,
      message TEXT NOT NULL,
      resource_id VARCHAR(255) NOT NULL,
      timestamp TIMESTAMPTZ NOT NULL,
      trace_id VARCHAR(255),
      span_id VARCHAR(255),
      commit VARCHAR(255),
      metadata JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_logs_level ON logs(level)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_logs_resource_id ON logs(resource_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs(timestamp DESC)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_logs_metadata ON logs USING GIN (metadata)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_logs_level_timestamp ON logs(level, timestamp DESC)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_logs_message_trgm ON logs USING GIN (message gin_trgm_ops)`);

  console.log('Database initialized with indexes');
  process.exit(0);
}

initDB().catch(console.error);