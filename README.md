# IdeaHub — CSCC Tech Department

Community idea-management platform built with Next.js, TypeScript, Tailwind CSS, Supabase, and Google AI Studio (Gemini).

## Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (optional, for containerized deployment)
- A Supabase project

### Environment Setup
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

## Running with Docker

### Development (Hot Reload)
```bash
docker compose -f docker-compose.dev.yml up
```

### Production (Standalone Build)
Pass your public environment variables as build args:
```bash
docker compose build --build-arg NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
                     --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key \
                     --build-arg NEXT_PUBLIC_SITE_URL=http://localhost:3000
docker compose up
```

## Database Migrations

Migration SQL files are located in `/supabase/migrations/`:
1. `001_extensions_and_enums.sql`
2. `002_tables.sql`
3. `003_indexes.sql`

Run these files in order in your Supabase SQL Editor.

