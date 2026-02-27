import { drizzle } from "drizzle-orm/d1";
import { getRequestContext } from "@cloudflare/next-on-pages";

import * as schema from "./schema";

/**
 * Get a Drizzle database instance connected to Cloudflare D1.
 * 
 * This function retrieves the D1 database binding from the Cloudflare Workers
 * environment and returns a configured Drizzle ORM instance.
 * 
 * @returns Drizzle database instance with schema and logging enabled
 * @throws Error if called outside of a Cloudflare Workers context
 * 
 * @example
 * ```typescript
 * import { getDb } from "@/server/db";
 * 
 * export async function GET() {
 *   const db = getDb();
 *   const users = await db.select().from(schema.users);
 *   return Response.json(users);
 * }
 * ```
 */
export function getDb() {
    const { env } = getRequestContext();
    return drizzle(env.DATABASE, { schema, logger: true });
}

/**
 * Lazy-initialized database instance for NextAuth DrizzleAdapter.
 * 
 * This creates a Proxy that delays database initialization until first access.
 * Required for NextAuth's DrizzleAdapter which needs a database instance at
 * configuration time, before the Cloudflare Workers context is available.
 * 
 * @internal Use getDb() for regular database operations
 */
export const db = new Proxy({} as any, {
    get(_target, prop) {
        const { env } = getRequestContext();
        if (!env?.DATABASE) {
            return () => ({});
        }
        const actualDb = drizzle(env.DATABASE, { schema });
        return actualDb[prop as keyof typeof actualDb];
    },
});

// Re-export schema for convenience
export { schema };
