# Log Sight

A production-grade log ingestion and query system built with Node.js and PostgreSQL.

## Features

- **Log Ingestion**: POST `/logs` - Single log ingestion
- **Bulk Insert**: POST `/logs/bulk` - Batch insert optimized for high volumes
- **Real-time Streaming**: GET `/logs/stream` - SSE live log tailing
- **Query API**: GET `/logs` - Filter, search, paginate
- **Full-text Search**: ILIKE + regex support
- **Date Range Filtering**: startTime/endTime parameters
- **Pagination**: page + limit with metadata
- **Health Check**: Database connectivity monitoring

## Quick Start

```bash
# Install dependencies
npm install

# Initialize database
npm run db:init

# Start server
npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check with DB status |
| POST | `/logs` | Create single log |
| POST | `/logs/bulk` | Bulk insert (batch VALUES) |
| GET | `/logs` | Query logs |
| GET | `/logs/stream` | Real-time log streaming (SSE) |

## Query Parameters

| Param | Type | Description |
|-------|------|-------------|
| `level` | string | Filter by log level |
| `message` | string | Search in message (ILIKE) |
| `resourceId` | string | Filter by resource |
| `traceId` | string | Filter by trace |
| `spanId` | string | Filter by span |
| `commit` | string | Filter by commit |
| `parentResourceId` | string | Filter metadata |
| `startTime` | ISO8601 | Start of date range |
| `endTime` | ISO8601 | End of date range |
| `regex` | string | Regex pattern |
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (max: 100) |

## Example Usage

```bash
# Create a log
curl -X POST http://localhost:3000/logs \
  -H "Content-Type: application/json" \
  -d '{"level":"error","message":"Failed to connect","resourceId":"server-1","timestamp":"2023-09-15T08:00:00Z","traceId":"abc","spanId":"def","commit":"ghi"}'

# Bulk insert (high volume)
curl -X POST http://localhost:3000/logs/bulk \
  -H "Content-Type: application/json" \
  -d '[{"level":"error","message":"Error 1","resourceId":"s1","timestamp":"2023-09-15T08:00:00Z","traceId":"t1","spanId":"sp1","commit":"c1"},{"level":"info","message":"Info 1","resourceId":"s2","timestamp":"2023-09-15T09:00:00Z","traceId":"t2","spanId":"sp2","commit":"c2"}]'

# Query with filters
curl "http://localhost:3000/logs?level=error&page=1&limit=10"

# Date range filter
curl "http://localhost:3000/logs?startTime=2023-09-15T08:00:00Z&endTime=2023-09-15T23:59:59Z"

# Real-time streaming (JavaScript)
const es = new EventSource('http://localhost:3000/logs/stream');
es.onmessage = (e) => console.log(JSON.parse(e.data));
```

## Response Format

Query response:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 100,
    "totalPages": 2
  }
}
```

Health response:
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2023-09-15T10:00:00Z"
}
```

## Performance

- **Bulk Insert**: Single PostgreSQL VALUES statement (~10x faster than sequential)
- **Full-text Search**: Trigram GIN index for ILIKE queries
- **Real-time**: Server-Sent Events (SSE) for live tailing
- **Pagination**: Capped at 100 results per request

## Tech Stack

- Node.js + Express
- PostgreSQL with JSONB
- TypeScript
- pg_trgm extension for text search

## Database Schema

- `id` (SERIAL PRIMARY KEY)
- `level` (VARCHAR)
- `message` (TEXT)
- `resource_id` (VARCHAR)
- `timestamp` (TIMESTAMPTZ)
- `trace_id`, `span_id`, `commit` (VARCHAR)
- `metadata` (JSONB)

Indexes: level, resource_id, timestamp (B-tree), metadata (GIN), message (GIN trigram)