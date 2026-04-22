# Log Sight

A production-grade log ingestion and query system built with Node.js and PostgreSQL.

## Features

- **Log Ingestion**: POST `/logs` - Accepts structured JSON logs
- **Bulk Insert**: POST `/logs/bulk` - Batch insert multiple logs
- **Query API**: GET `/logs` - Filter, search, paginate
- **Full-text Search**: ILIKE + regex support
- **Date Range Filtering**: startTime/endTime parameters
- **Pagination**: page + limit with metadata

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
| GET | `/health` | Health check |
| POST | `/logs` | Create single log |
| POST | `/logs/bulk` | Bulk insert logs |
| GET | `/logs` | Query logs |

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

## Example

```bash
# Create a log
curl -X POST http://localhost:3000/logs \
  -H "Content-Type: application/json" \
  -d '{"level":"error","message":"Failed to connect","resourceId":"server-1","timestamp":"2023-09-15T08:00:00Z","traceId":"abc","spanId":"def","commit":"ghi"}'

# Query with filters
curl "http://localhost:3000/logs?level=error&page=1&limit=10"
```

## Response Format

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

## Tech Stack

- Node.js + Express
- PostgreSQL with JSONB
- TypeScript

## Database Schema

- `id` (SERIAL PRIMARY KEY)
- `level` (VARCHAR)
- `message` (TEXT)
- `resource_id` (VARCHAR)
- `timestamp` (TIMESTAMPTZ)
- `trace_id`, `span_id`, `commit` (VARCHAR)
- `metadata` (JSONB)

Indexes on: level, resource_id, timestamp, metadata, message (trigram)