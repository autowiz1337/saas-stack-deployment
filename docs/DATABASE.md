# Database Management with D1 and Drizzle

## Overview

This document provides detailed information about database management in the Cloudflare SaaS Stack, covering D1 configuration, Drizzle ORM usage, migrations, and best practices.

## D1 Architecture

### Local Development

- **Location**: `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite`
- **Access**: Direct SQLite file access via Drizzle
- **Initialization**: Automatic on first `bun run dev`
- **Persistence**: Files persist across restarts

### Production

- **Platform**: Cloudflare D1 (distributed SQLite)
- **Access**: HTTP API via Drizzle's `d1-http` driver
- **Replication**: Automatic across Cloudflare's global network
- **Backups**: Managed by Cloudflare

### Recommended: getDb() Helper Function

The stack provides a `getDb()` helper function that correctly accesses the Cloudflare D1 binding:

```typescript
// src/server/db/index.ts
import { drizzle } from "drizzle-orm/d1";
import { getRequestContext } from "@cloudflare/next-on-pages";
import * as schema from "./schema";

export function getDb() {
  const { env } = getRequestContext();
  if (!env?.DATABASE) {
    throw new Error("D1 database binding 'DATABASE' not found. Check your wrangler.toml.");
  }
  return drizzle(env.DATABASE, { schema, logger: true });
}
```

**Why this pattern?**
- Cloudflare Workers bindings are only available at request time via `getRequestContext()`.
- During Next.js 15 build time (static analysis), `getRequestContext()` may return null or an empty object, causing initialization errors if not guarded.
- Each request gets its own database instance with proper context.

### Build-Safe db Proxy (Required for Auth.js)

For NextAuth (Auth.js) DrizzleAdapter compatibility, a build-safe Proxy-based `db` export is provided in `src/server/db/index.ts`. This is necessary because Next.js 15 performs strict static analysis at build time when `getRequestContext()` is not yet available.

```typescript
export const db = new Proxy({} as any, {
  get(_target, prop) {
    const { env } = getRequestContext();
    
    // Build-time guard: Return dummy function for adapter checks during 'next build'
    if (!env?.DATABASE) {
      return () => ({}); 
    }
    
    const actualDb = drizzle(env.DATABASE, { schema });
    return actualDb[prop as keyof typeof actualDb];
  },
});
```

This pattern ensures:
1. **Build Success**: The Auth.js adapter doesn't crash during static optimization.
2. **Runtime Correctness**: Real D1 access is established as soon as the first request hits the Edge.

## Drizzle Configuration

### Development Mode

```typescript
// drizzle.config.ts
{
  dialect: "sqlite",
  dbCredentials: {
    url: getLocalD1DB() // Points to .wrangler/*.sqlite
  }
}
```

### Production Mode

```typescript
// drizzle.config.ts (NODE_ENV=production)
{
  dialect: "sqlite",
  driver: "d1-http",
  dbCredentials: {
    accountId: process.env.CLOUDFLARE_D1_ACCOUNT_ID,
    databaseId: process.env.DATABASE,
    token: process.env.CLOUDFLARE_D1_API_TOKEN
  }
}
```

## Schema Definition

### Basic Table

```typescript
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
```

### Relationships

```typescript
import { relations } from "drizzle-orm";

export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  content: text("content"),
});

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  author: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
}));
```

### Indexes

```typescript
import { index } from "drizzle-orm/sqlite-core";

export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey(),
  userId: integer("user_id").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }),
}, (table) => ({
  userIdIdx: index("user_id_idx").on(table.userId),
  createdAtIdx: index("created_at_idx").on(table.createdAt),
}));
```

## Migration Workflow

### 1. Modify Schema

Edit `src/server/db/schema.ts`:

```typescript
export const users = sqliteTable("users", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // Add new field
  avatar: text("avatar"),
});
```

### 2. Generate Migration

```bash
bun run db:generate
```

This creates a new file in `drizzle/` directory:

```sql
-- drizzle/0001_add_avatar.sql
ALTER TABLE users ADD COLUMN avatar TEXT;
```

### 3. Apply Migration

**Local**:
```bash
bun run db:migrate:dev
```

**Production**:
```bash
bun run db:migrate:prod
```

### 4. Verify Migration

```bash
# Local
bun run db:studio:dev

# Production
bun run db:studio:prod
```

## Querying with Drizzle

### Using getDb() in API Routes

```typescript
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export const runtime = "edge";

export async function GET() {
  const db = getDb();

  // Select all
  const allUsers = await db.select().from(users);

  // Select with conditions
  const user = await db
    .select()
    .from(users)
    .where(eq(users.email, "user@example.com"))
    .limit(1);

  // Select specific fields
  const names = await db
    .select({ name: users.name })
    .from(users);

  return Response.json({ allUsers, user, names });
}
```

### Using getDb() in Server Components

```typescript
import { getDb } from "@/server/db";
  import { users } from "@/server/db/schema";
import { sql } from "drizzle-orm";

export const runtime = "edge";

export default async function Page() {
  const db = getDb();
  
  const userCount = await db
    .select({
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(users);

  return <div>Total users: {userCount[0].count}</div>;
}
```

### Joins

```typescript
const postsWithAuthors = await db
  .select({
    postId: schema.posts.id,
    postTitle: schema.posts.title,
    authorName: schema.users.name,
  })
  .from(schema.posts)
  .leftJoin(schema.users, eq(schema.posts.userId, schema.users.id));
```

### Transactions

```typescript
await db.transaction(async (tx) => {
  const user = await tx.insert(schema.users).values({
    name: "John Doe",
    email: "john@example.com",
  }).returning();

  await tx.insert(schema.posts).values({
    userId: user[0].id,
    title: "First Post",
  });
});
```

### Prepared Statements

```typescript
const getUserByEmail = db
  .select()
  .from(schema.users)
  .where(eq(schema.users.email, placeholder("email")))
  .prepare();

const user = await getUserByEmail.execute({ email: "user@example.com" });
```

## Direct D1 API

For cases where you need raw SQL:

```typescript
import { getRequestContext } from "@cloudflare/next-on-pages";

export async function GET() {
  const { env } = getRequestContext();

  // Single query
  const result = await env.DATABASE
    .prepare("SELECT * FROM users WHERE id = ?")
    .bind(1)
    .first();

  // Batch queries
  const batch = await env.DATABASE.batch([
    env.DATABASE.prepare("SELECT * FROM users"),
    env.DATABASE.prepare("SELECT * FROM posts"),
  ]);

  return Response.json({ result, batch });
}
```

## Performance Optimization

### Connection Pooling

D1 handles connection pooling automatically. No configuration needed.

### Query Optimization

1. **Use indexes** for frequently queried columns
2. **Limit results** with `.limit()` and `.offset()`
3. **Select only needed fields** instead of `SELECT *`
4. **Use prepared statements** for repeated queries
5. **Batch operations** when possible

### Example: Pagination

```typescript
const page = 1;
const pageSize = 20;

const users = await db
  .select()
  .from(schema.users)
  .limit(pageSize)
  .offset((page - 1) * pageSize);
```

## Troubleshooting

### Migration Conflicts

If migrations fail due to conflicts:

```bash
# Reset local database
rm -rf .wrangler/state/v3/d1
bun run dev  # Regenerates database
bun run db:migrate:dev
```

### Schema Drift

To check for schema drift between local and production:

```bash
# Generate a new migration
bun run db:generate

# If no changes, output will say "No schema changes detected"
```

### Type Safety Issues

Regenerate types after schema changes:

```bash
bun run cf-typegen
```

## Best Practices

1. **Always generate migrations** - Don't manually edit migration files
2. **Test migrations locally** before applying to production
3. **Use transactions** for multi-step operations
4. **Index foreign keys** and frequently queried columns
5. **Validate inputs** with Zod before database operations
6. **Use Drizzle ORM** for type safety instead of raw SQL
7. **Keep schema in sync** between environments
8. **Backup production data** before major migrations

## Resources

- [Cloudflare D1 Documentation](https://developers.cloudflare.com/d1)
- [Drizzle ORM Documentation](https://orm.drizzle.team)
- [D1 Client API Reference](https://developers.cloudflare.com/d1/build-with-d1/d1-client-api/)
- [Drizzle SQLite Column Types](https://orm.drizzle.team/docs/column-types/sqlite)
