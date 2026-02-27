/**
 * Database Compatibility Test
 * 
 * This file tests the new database pattern to ensure compatibility
 * with both NextAuth DrizzleAdapter and regular database operations.
 */

import { getDb, db } from "@/server/db";
import { users } from "@/server/db/schema";

/**
 * Test 1: Verify getDb() returns a valid Drizzle instance
 * 
 * This should work in any Cloudflare Workers context (API routes, Server Components)
 */
export async function testGetDb() {
    try {
        const database = getDb();
        const result = await database.select().from(users).limit(1);
        console.log("✅ getDb() test passed:", result);
        return true;
    } catch (error) {
        console.error("❌ getDb() test failed:", error);
        return false;
    }
}

/**
 * Test 2: Verify db Proxy works with NextAuth DrizzleAdapter
 * 
 * The Proxy should lazily initialize and forward all method calls to getDb()
 */
export async function testDbProxy() {
    try {
        // This simulates how NextAuth DrizzleAdapter uses the db instance
        const result = await db.select().from(users).limit(1);
        console.log("✅ db Proxy test passed:", result);
        return true;
    } catch (error) {
        console.error("❌ db Proxy test failed:", error);
        return false;
    }
}

/**
 * Test 3: Verify schema export works
 */
export function testSchemaExport() {
    try {
        // Verify schema is accessible via import
        if (!users) {
            throw new Error("Schema not exported correctly");
        }
        console.log("✅ Schema export test passed");
        return true;
    } catch (error) {
        console.error("❌ Schema export test failed:", error);
        return false;
    }
}

/**
 * Run all tests
 * 
 * Usage in an API route:
 * ```typescript
 * import { runAllTests } from "@/tests/db-compatibility";
 * 
 * export async function GET() {
 *   const results = await runAllTests();
 *   return Response.json(results);
 * }
 * ```
 */
export async function runAllTests() {
    console.log("🧪 Running database compatibility tests...");

    const results = {
        getDb: await testGetDb(),
        dbProxy: await testDbProxy(),
        schemaExport: testSchemaExport(),
    };

    const allPassed = Object.values(results).every(r => r === true);

    console.log(allPassed ? "✅ All tests passed!" : "❌ Some tests failed");

    return results;
}
