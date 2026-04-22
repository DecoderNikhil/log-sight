import pool from './db';

async function initDB() {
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

  const indexExists = await pool.query(`
    SELECT 1 FROM pg_indexes WHERE indexname = 'idx_logs_level'
  `);

  if (indexExists.rows.length === 0) {
    await pool.query(`CREATE INDEX idx_logs_level ON logs(level)`);
    await pool.query(`CREATE INDEX idx_logs_resource_id ON logs(resource_id)`);
    await pool.query(`CREATE INDEX idx_logs_timestamp ON logs(timestamp)`);
  }

  console.log('Database initialized');
  process.exit(0);
}

initDB().catch(console.error);