import express, { Request, Response } from 'express';
import pool from './db';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

interface LogEntry {
  level: string;
  message: string;
  resourceId: string;
  timestamp: string;
  traceId: string;
  spanId: string;
  commit: string;
  metadata?: {
    parentResourceId?: string;
  };
}

const clients: Response[] = [];

const requiredFields = ['level', 'message', 'resourceId', 'timestamp', 'traceId', 'spanId', 'commit'];

function validateLog(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Invalid body';
  const obj = body as Record<string, unknown>;
  for (const field of requiredFields) {
    if (!(field in obj)) return `Missing field: ${field}`;
  }
  return null;
}

app.get('/health', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch {
    res.json({ status: 'ok', database: 'disconnected', timestamp: new Date().toISOString() });
  }
});

app.get('/logs/stream', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  clients.push(res);

  _req.on('close', () => {
    const index = clients.indexOf(res);
    if (index > -1) {
      clients.splice(index, 1);
    }
  });
});

function broadcastLog(log: unknown) {
  const data = `data: ${JSON.stringify(log)}\n\n`;
  clients.forEach(client => {
    client.write(data);
  });
}

app.post('/logs', async (req: Request, res: Response) => {
  const error = validateLog(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { level, message, resourceId, timestamp, traceId, spanId, commit, metadata } = req.body as LogEntry;

  const result = await pool.query(
    `INSERT INTO logs (level, message, resource_id, timestamp, trace_id, span_id, commit, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, level, message, resource_id as "resourceId", timestamp, trace_id as "traceId", span_id as "spanId", commit, metadata`,
    [level, message, resourceId, timestamp, traceId, spanId, commit, metadata ? JSON.stringify(metadata) : null]
  );

  res.status(201).json(result.rows[0]);
  broadcastLog(result.rows[0]);
});

app.get('/logs', async (req: Request, res: Response) => {
  const { level, message, resourceId, traceId, spanId, commit, parentResourceId, page, limit, startTime, endTime, regex } = req.query;

  const pageNum = Math.max(1, parseInt(page as string) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit as string) || 50));
  const offset = (pageNum - 1) * limitNum;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (level) {
    conditions.push(`level = $${paramIndex++}`);
    values.push(level);
  }
  if (resourceId) {
    conditions.push(`resource_id = $${paramIndex++}`);
    values.push(resourceId);
  }
  if (traceId) {
    conditions.push(`trace_id = $${paramIndex++}`);
    values.push(traceId);
  }
  if (spanId) {
    conditions.push(`span_id = $${paramIndex++}`);
    values.push(spanId);
  }
  if (commit) {
    conditions.push(`commit = $${paramIndex++}`);
    values.push(commit);
  }
  if (message) {
    conditions.push(`message ILIKE $${paramIndex++}`);
    values.push(`%${message}%`);
  }
  if (parentResourceId) {
    conditions.push(`metadata->>'parentResourceId' = $${paramIndex++}`);
    values.push(parentResourceId);
  }
  if (startTime) {
    conditions.push(`timestamp >= $${paramIndex++}`);
    values.push(startTime);
  }
  if (endTime) {
    conditions.push(`timestamp <= $${paramIndex++}`);
    values.push(endTime);
  }
  if (regex) {
    conditions.push(`message ~ $${paramIndex++}`);
    values.push(regex);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countQuery = `SELECT COUNT(*) FROM logs ${whereClause}`;

  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count);

  const query = `SELECT id, level, message, resource_id as "resourceId", timestamp, trace_id as "traceId", span_id as "spanId", commit, metadata FROM logs ${whereClause} ORDER BY timestamp DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;

  const result = await pool.query(query, [...values, limitNum, offset]);

  res.json({
    data: result.rows,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    }
  });
});

app.post('/logs/bulk', async (req: Request, res: Response) => {
  const logs = req.body as LogEntry[];
  if (!Array.isArray(logs)) {
    return res.status(400).json({ error: 'Expected array of logs' });
  }

  const validLogs = logs.filter(log => !validateLog(log));
  if (validLogs.length === 0) {
    return res.status(400).json({ error: 'No valid logs provided' });
  }

  const values: unknown[] = [];
  const placeholders: string[] = [];

  validLogs.forEach((log, index) => {
    const offset = index * 8;
    placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7}, $${offset + 8})`);
    values.push(
      log.level,
      log.message,
      log.resourceId,
      log.timestamp,
      log.traceId,
      log.spanId,
      log.commit,
      log.metadata ? JSON.stringify(log.metadata) : null
    );
  });

  const query = `
    INSERT INTO logs (level, message, resource_id, timestamp, trace_id, span_id, commit, metadata)
    VALUES ${placeholders.join(', ')}
  `;

  await pool.query(query, values);
  const insertedCount = validLogs.length;
  res.status(201).json({ inserted: insertedCount });

  validLogs.forEach(log => broadcastLog(log));
});

app.listen(PORT, () => {
  console.log(`Log Sight server running on port ${PORT}`);
});

export default app;