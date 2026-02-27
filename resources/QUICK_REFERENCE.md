# Cloudflare SaaS Stack Skill - Quick Reference

## Installation & Setup

```bash
# Clone and install
git clone https://github.com/supermemoryai/cloudflare-saas-stack
cd cloudflare-saas-stack
npm i -g bun
bun install
bun run setup
```

## Essential Commands

| Command | Purpose |
|---------|---------|
| `bun run dev` | Start development server |
| `bun run preview` | Preview production build locally |
| `bun run deploy` | Deploy to Cloudflare Pages |
| `bun run db:generate` | Generate migration files |
| `bun run db:migrate:dev` | Apply migrations locally |
| `bun run db:migrate:prod` | Apply migrations to production |
| `bun run db:studio:dev` | Open Drizzle Studio (local) |
| `bun run db:studio:prod` | Open Drizzle Studio (production) |

## Environment Variables

### .dev.vars (Local Development)
```bash
AUTH_SECRET=your_secret_from_openssl_rand
AUTH_GOOGLE_ID=your_google_oauth_client_id
AUTH_GOOGLE_SECRET=your_google_oauth_client_secret
```

### .env (Production Migrations)
```bash
CLOUDFLARE_D1_ACCOUNT_ID=your_account_id
DATABASE=your_database_id
CLOUDFLARE_D1_API_TOKEN=your_api_token
```

## Quick Patterns

### API Route with D1
```typescript
import { getRequestContext } from "@cloudflare/next-on-pages";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/server/db/schema";

export async function GET() {
  const { env } = getRequestContext();
  const db = drizzle(env.DATABASE, { schema });
  const users = await db.select().from(schema.users);
  return Response.json({ users });
}
```

### Protected Route
```typescript
import { auth } from "@/server/auth";
import { redirect } from "next/navigation";

export default async function ProtectedPage() {
  const session = await auth();
  if (!session) redirect("/api/auth/signin");
  return <div>Protected Content</div>;
}
```

### Database Schema
```typescript
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
});
```

## File Structure
```
src/
├── app/              # Next.js App Router
├── components/ui/    # shadcn/ui components
├── server/
│   ├── auth.ts      # NextAuth config
│   └── db/          # Database schema
└── lib/             # Utilities

wrangler.toml        # Cloudflare config
drizzle.config.ts    # Drizzle config
```

## Deployment Checklist

- [ ] Test locally with `bun run preview`
- [ ] Run production migrations
- [ ] Set environment variables in Cloudflare Dashboard
- [ ] Update `wrangler.toml` with production database ID
- [ ] Deploy with `bun run deploy`
- [ ] Verify deployment at provided URL
- [ ] Set up custom domain (optional)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Database not found | Run `bun run dev` first to generate local DB |
| Auth not working | Check environment variables are set |
| Build fails | Test with `bun run pages:build` locally |
| Migration fails | Verify database ID and API token |

## Resources

- [Full Documentation](./SKILL.md)
- [Database Guide](./docs/DATABASE.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)
- [API Examples](./examples/)
