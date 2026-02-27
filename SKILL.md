---
name: "Cloudflare SaaS Stack"
description: "Full-stack Next.js SaaS starter kit for Cloudflare Pages with D1 database, NextAuth authentication, Drizzle ORM, and shadcn/ui components. Use when building or deploying SaaS applications on Cloudflare, setting up authentication flows, managing D1 databases, or scaffolding new Cloudflare-based projects."
---
# Cloudflare SaaS Stack

## What This Skill Does

Provides a complete, production-ready starter kit for building and deploying SaaS applications on Cloudflare's edge platform. This stack combines Next.js, Cloudflare Pages, D1 serverless database, NextAuth authentication, Drizzle ORM, and shadcn/ui components into a batteries-included development environment that scales cost-effectively (proven to handle 20k+ users on $5/month).

## Prerequisites

- **Cloudflare Account**: Active account with API access
- **Wrangler CLI**: Installed and authenticated (`wrangler login`)
- **Bun**: Package manager (recommended) or npm/pnpm
- **Node.js**: v18+ for Next.js compatibility
- **Google OAuth Credentials**: For authentication (optional, can use other providers)

## Tech Stack Overview

> [!NOTE]
> This stack uses `@cloudflare/next-on-pages` which is the current recommended way to deploy Next.js to Cloudflare Pages. OpenNext is also an option for more complex use cases.

| Component            | Technology         | Version       | Purpose                         |
| -------------------- | ------------------ | ------------- | ------------------------------- |
| **Frontend**   | Next.js            | 15.1.7        | React framework with App Router |
| **Styling**    | TailwindCSS        | 4.0.9         | Utility-first CSS framework     |
| **Components** | shadcn/ui          | Latest        | Accessible component library    |
| **Database**   | Cloudflare D1      | -             | Serverless SQLite database      |
| **ORM**        | Drizzle ORM        | 0.39.1        | Type-safe database toolkit      |
| **Auth**       | NextAuth v5        | 5.0.0-beta.25 | Authentication framework        |
| **Hosting**    | Cloudflare Pages   | -             | Edge-deployed static sites      |
| **Runtime**    | Cloudflare Workers | -             | Serverless compute              |
| **CLI**        | Wrangler           | 3.111.0       | Cloudflare development tool     |

---

## Quick Start (5 minutes)

### 1. Clone and Install

```bash
# Clone the repository
git clone https://github.com/supermemoryai/cloudflare-saas-stack
cd cloudflare-saas-stack

# Install dependencies
npm i -g bun
bun install

# Run automated setup
bun run setup
```

The setup script will:

- Create a D1 database
- Configure `wrangler.toml` with database bindings
- Generate `.dev.vars` template for environment variables
- Initialize database schema

### 2. Configure Authentication

Create `.dev.vars` in project root:

```bash
# Generate auth secret
AUTH_SECRET=$(openssl rand -base64 32)

# Add to .dev.vars
AUTH_SECRET=your_generated_secret
AUTH_GOOGLE_ID=your_google_oauth_client_id
AUTH_GOOGLE_SECRET=your_google_oauth_client_secret
```

**Getting Google OAuth credentials**:

1. Create [OAuth consent screen](https://console.cloud.google.com/apis/credentials/consent)
2. Create [credentials](https://console.cloud.google.com/apis/credentials)
3. Add authorized origins: `http://localhost:3000`, `https://your-domain.com`
4. Add redirect URIs: `http://localhost:3000/api/auth/callback/google`, `https://your-domain.com/api/auth/callback/google`

### 3. Run Development Server

```bash
# Start Next.js dev server with local D1
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) to see your application.

---

## Database Management

### Understanding D1 Setup

Cloudflare D1 is a serverless SQLite database with two environments:

- **Local Development**: Uses SQLite files in `.wrangler/state/v3/d1/`
- **Production**: Uses Cloudflare's distributed D1 service

### Database Commands

```bash
# Generate migration files from schema changes
bun run db:generate

# Apply migrations to local database
bun run db:migrate:dev

# Apply migrations to production database
bun run db:migrate:prod

# Open Drizzle Studio for local database
bun run db:studio:dev

# Open Drizzle Studio for production database
bun run db:studio:prod
```

### Database Configuration

The `drizzle.config.ts` automatically switches between local and production:

```typescript
// Local mode: Direct SQLite file access
{
  dbCredentials: {
    url: ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/xxx.sqlite"
  }
}

// Production mode: D1 HTTP API
{
  driver: "d1-http",
  dbCredentials: {
    accountId: process.env.CLOUDFLARE_D1_ACCOUNT_ID,
    databaseId: process.env.DATABASE,
    token: process.env.CLOUDFLARE_D1_API_TOKEN
  }
}
```

### Creating Database Schema

Edit `src/server/db/schema.ts` using Drizzle syntax:

```typescript
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),
});
```

After schema changes:

1. Run `bun run db:generate` to create migration files
2. Run `bun run db:migrate:dev` to apply locally
3. Run `bun run db:migrate:prod` to apply to production

---

## Deployment

### Preview Deployment

```bash
# Build and preview locally with Wrangler
bun run preview
```

This builds the Next.js app with `@cloudflare/next-on-pages` and runs a local Pages preview.

### Production Deployment

```bash
# Build and deploy to Cloudflare Pages
bun run deploy
```

**Important**: Set production environment variables in Cloudflare Dashboard:

1. Go to Workers & Pages → Your Project → Settings → Environment Variables
2. Add `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`
3. Redeploy if variables were added after initial deployment

### Wrangler Configuration

The `wrangler.toml` defines your deployment:

```toml
name = "cloudflare-saas-stack"
compatibility_date = "2024-09-03"
compatibility_flags = ["nodejs_compat"]
pages_build_output_dir = ".vercel/output/static"

[placement]
mode = "smart"

[[d1_databases]]
binding = "DATABASE"
database_name = "your-db-name"
database_id = "your-db-id"
```

---

## Working with Cloudflare Bindings

### Accessing D1 Database

In Server Components and API Routes:

```typescript
import { getRequestContext } from "@cloudflare/next-on-pages";

export async function GET() {
  const { env } = getRequestContext();
  
  // Direct D1 query
  const result = await env.DATABASE.prepare(
    "SELECT * FROM users WHERE id = ?"
  ).bind(1).first();
  
  return Response.json(result);
}
```

With Drizzle ORM:

```typescript
import { drizzle } from "drizzle-orm/d1";
import { getRequestContext } from "@cloudflare/next-on-pages";
import * as schema from "@/server/db/schema";

export async function GET() {
  const { env } = getRequestContext();
  const db = drizzle(env.DATABASE, { schema });
  
  const users = await db.select().from(schema.users);
  return Response.json(users);
}
```

### Adding More Bindings

Edit `wrangler.toml` to add KV, R2, Queues, etc.:

```toml
# KV Namespace
[[kv_namespaces]]
binding = "KV"
id = "your-kv-id"

# R2 Bucket
[[r2_buckets]]
binding = "BUCKET"
bucket_name = "your-bucket"

# Queue
[[queues.producers]]
binding = "QUEUE"
queue = "your-queue"
```

Generate TypeScript types:

```bash
bun run cf-typegen
```

---

## File Upload with R2

### R2 CORS Configuration

Add CORS policy to your R2 bucket:

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "https://your-domain.com"
    ],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"]
  }
]
```

### Upload Implementation

```typescript
// API Route: app/api/upload/route.ts
import { getRequestContext } from "@cloudflare/next-on-pages";

export async function POST(request: Request) {
  const { env } = getRequestContext();
  const formData = await request.formData();
  const file = formData.get("file") as File;
  
  await env.BUCKET.put(file.name, file.stream());
  
  return Response.json({ success: true });
}
```

---

## Authentication with NextAuth

### Configuration

NextAuth is configured in `src/server/auth.ts`:

```typescript
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
});
```

### Protecting Routes

```typescript
// app/dashboard/page.tsx
import { auth } from "@/server/auth";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  const session = await auth();
  
  if (!session) {
    redirect("/api/auth/signin");
  }
  
  return <div>Welcome {session.user.name}</div>;
}
```

### Client-Side Session

```typescript
"use client";
import { useSession } from "next-auth/react";

export function UserProfile() {
  const { data: session, status } = useSession();
  
  if (status === "loading") return <div>Loading...</div>;
  if (!session) return <div>Not signed in</div>;
  
  return <div>Signed in as {session.user.email}</div>;
}
```

---

## Using shadcn/ui Components

### Adding Components

```bash
# Add individual components
bunx shadcn@latest add button
bunx shadcn@latest add card
bunx shadcn@latest add dialog

# Components are added to src/components/ui/
```

### Component Configuration

The `components.json` defines the setup:

```json
{
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/app/globals.css",
    "baseColor": "slate",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

### Using Components

```typescript
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function MyComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome</CardTitle>
      </CardHeader>
      <CardContent>
        <Button>Click me</Button>
      </CardContent>
    </Card>
  );
}
```

---

## Project Structure

```
cloudflare-saas-stack/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   ├── (auth)/            # Auth-related pages
│   │   └── layout.tsx         # Root layout
│   ├── components/            # React components
│   │   └── ui/                # shadcn/ui components
│   ├── server/                # Server-side code
│   │   ├── auth.ts           # NextAuth configuration
│   │   └── db/               # Database schema and config
│   ├── lib/                   # Utility functions
│   └── env.mjs               # Environment validation
├── drizzle/                   # Migration files
├── scripts/                   # Setup and utility scripts
├── public/                    # Static assets
├── .wrangler/                 # Local D1 database files
├── wrangler.toml             # Cloudflare configuration
├── drizzle.config.ts         # Drizzle ORM configuration
├── components.json           # shadcn/ui configuration
└── next.config.mjs           # Next.js configuration
```

---

## Common Workflows

### Adding a New Feature

1. **Create database schema** (if needed):

   ```bash
   # Edit src/server/db/schema.ts
   bun run db:generate
   bun run db:migrate:dev
   ```
2. **Create API route**:

   ```typescript
   // src/app/api/feature/route.ts
   export async function GET() {
     // Implementation
   }
   ```
3. **Create UI components**:

   ```bash
   bunx shadcn@latest add [component]
   ```
4. **Test locally**:

   ```bash
   bun run dev
   ```
5. **Deploy**:

   ```bash
   bun run deploy
   ```

### Switching Database Providers

While D1 is the default, you can switch to other providers:

**Turso (LibSQL)**:

```typescript
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  driver: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});
```

**PostgreSQL (via Neon/Supabase)**:

```typescript
export default defineConfig({
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
```

---

## Troubleshooting

### Issue: Database not found during development

**Symptoms**: `Error: .sqlite file not found in .wrangler`

**Solution**: Run `bun run dev` first to generate local D1 files, then run database commands.

### Issue: TypeScript error "Cannot find type definition file for @cloudflare/workers-types"

**Symptoms**: Red squiggly lines in `tsconfig.json` or type errors in files using `CloudflareEnv`.

**Solution**: This is usually a false positive before dependencies are installed.

1. Run `bun install` to install all dependencies including `@cloudflare/workers-types`.
2. Restart your IDE or TypeScript server.

### Issue: "No D1 database found" when using `getDb()`

**Symptoms**: Error thrown: `Error: No D1 database found in Cloudflare Workers environment`

**Solution**:

1. Ensure your `wrangler.toml` has a valid `[[d1_databases]]` binding named `DATABASE`.
2. If running locally, ensure you're using `bun run dev` (which uses `next-on-pages` setup) instead of `next dev`.
3. If in production, verify the database binding exists in Cloudflare Dashboard.

### Issue: Authentication not working in production

**Symptoms**: OAuth redirect fails or session not persisting

**Solution**:

1. Verify environment variables are set in Cloudflare Dashboard
2. Check authorized redirect URIs include production domain
3. Ensure `AUTH_SECRET` is set and matches between environments

### Issue: Build fails with "Module not found"

**Symptoms**: `@cloudflare/next-on-pages` build errors

**Solution**:

1. Check `next.config.mjs` has proper configuration
2. Verify all imports use correct path aliases (`@/`)
3. Ensure `nodejs_compat` flag is enabled in `wrangler.toml`

### Issue: Database migrations fail in production

**Symptoms**: Migration commands hang or fail with auth errors

**Solution**:

1. Set required environment variables in `.env`:
   ```bash
   CLOUDFLARE_D1_ACCOUNT_ID=your-account-id
   DATABASE=your-database-id
   CLOUDFLARE_D1_API_TOKEN=your-api-token
   ```
2. Generate API token with D1 edit permissions
3. Run `NODE_ENV=production bun run db:migrate:prod`

---

## Best Practices

### Environment Variables

- **Never commit** `.dev.vars` or `.env` files
- Use Cloudflare Dashboard for production secrets
- Validate environment variables with `@t3-oss/env-nextjs` (see `src/env.mjs`)

### Database Queries

- **Use Drizzle ORM** for type safety instead of raw SQL
- **Prepare statements** for repeated queries
- **Use transactions** for multi-step operations
- **Index frequently queried columns**

### Performance

- **Enable Smart Placement** in `wrangler.toml` for optimal routing
- **Use Edge Caching** for static assets
- **Minimize database round-trips** with batched queries
- **Leverage Cloudflare's CDN** for global distribution

### Security

- **Validate all inputs** with Zod schemas
- **Use CSRF protection** (built into NextAuth)
- **Sanitize user-generated content**
- **Set proper CORS policies** on R2 buckets
- **Rotate API tokens** regularly

---

## Integration with Other Skills

This skill works alongside:

- **@cloudflare**: For advanced Cloudflare platform features (Workers AI, Vectorize, KV, etc.)
- **@shadcn/ui**: For adding and customizing UI components
- **@nextauth**: For advanced authentication patterns
- **@cloudflare-assistant**: For querying Cloudflare documentation and troubleshooting

---

## Resources

- **Cloudflare D1 Docs**: [developers.cloudflare.com/d1](https://developers.cloudflare.com/d1)
- Use the available skills when working with cloudflare: .agent\skills\cloudflare and .agent\skills\cloudflare-assistant
- **Next.js on Pages**: [developers.cloudflare.com/pages/framework-guides/nextjs](https://developers.cloudflare.com/pages/framework-guides/nextjs)
- Use the available skills when working with cloudflare: .agent\skills\cloudflare and .agent\skills\cloudflare-assistant
- **Drizzle ORM**: [orm.drizzle.team](https://orm.drizzle.team)
- **NextAuth.js**: [next-auth.js.org](https://next-auth.js.org)
- Use the available skills when working with NextAuth: .agent\skills\nextauth
- **shadcn/ui**: [ui.shadcn.com](https://ui.shadcn.com)
- Use the available skills when working with shadcn ui: .agent\skills\shadcnui
- In .agent\skills\cloudflare-saas-stack\docs you have addtional documentation : Database Management with D1 and Drizzle and Deployment Guide

---

## Cost Efficiency

This stack is designed for extreme cost efficiency:

- **Cloudflare Pages**: 500 builds/month free, unlimited requests
- **Cloudflare D1**: 5GB storage free, 5M reads/day, 100K writes/day
- **Cloudflare Workers**: 100K requests/day free
- **Real-world example**: Supermemory.ai serves 20k+ users on $5/month

The serverless architecture means you only pay for what you use, making it ideal for startups and side projects that need to scale cost-effectively.
