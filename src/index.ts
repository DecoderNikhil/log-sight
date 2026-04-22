import express, { Request, Response } from 'express';

const app = express();
const PORT = 3000;

app.use(express.json());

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

const logs: LogEntry[] = [];

const requiredFields = ['level', 'message', 'resourceId', 'timestamp', 'traceId', 'spanId', 'commit'];

function validateLog(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Invalid body';
  const obj = body as Record<string, unknown>;
  for (const field of requiredFields) {
    if (!(field in obj)) return `Missing field: ${field}`;
  }
  return null;
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/logs', (req: Request, res: Response) => {
  const error = validateLog(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  const log = req.body as LogEntry;
  logs.push(log);
  res.status(201).json({ id: logs.length - 1, ...log });
});

app.get('/logs', (_req: Request, res: Response) => {
  res.json(logs);
});

app.listen(PORT, () => {
  console.log(`Log Sight server running on port ${PORT}`);
});

export default app;