// Example API Route: app/api/users/route.ts
// Demonstrates D1 database access, Drizzle ORM, and NextAuth integration

import { NextRequest } from "next/server";
import { getRequestContext } from "@cloudflare/next-on-pages";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import { auth } from "@/server/auth";
import * as schema from "@/server/db/schema";

// GET /api/users - List all users (protected)
export async function GET(request: NextRequest) {
    // Check authentication
    const session = await auth();
    if (!session) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get Cloudflare environment bindings
    const { env } = getRequestContext();

    // Initialize Drizzle with D1 binding
    const db = drizzle(env.DATABASE, { schema });

    // Query users
    const users = await db.select().from(schema.users);

    return Response.json({ users });
}

// POST /api/users - Create a new user (protected)
export async function POST(request: NextRequest) {
    // Check authentication
    const session = await auth();
    if (!session) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse request body
    const body = (await request.json()) as { name: string; email: string };
    const { name, email } = body;

    // Validate input
    if (!name || !email) {
        return Response.json(
            { error: "Name and email are required" },
            { status: 400 }
        );
    }

    // Get Cloudflare environment bindings
    const { env } = getRequestContext();
    const db = drizzle(env.DATABASE, { schema });

    try {
        // Insert new user
        const newUser = await db
            .insert(schema.users)
            .values({
                name,
                email,
            })
            .returning();

        return Response.json({ user: newUser[0] }, { status: 201 });
    } catch (error) {
        // Handle unique constraint violation
        if (error instanceof Error && error.message.includes("UNIQUE")) {
            return Response.json(
                { error: "Email already exists" },
                { status: 409 }
            );
        }

        return Response.json(
            { error: "Failed to create user" },
            { status: 500 }
        );
    }
}

// PUT /api/users/[id] - Update a user
export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { env } = getRequestContext();
    const db = drizzle(env.DATABASE, { schema });

    const body = (await request.json()) as { name: string; email: string };
    const { name, email } = body;

    const updatedUser = await db
        .update(schema.users)
        .set({ name, email })
        .where(eq(schema.users.id, params.id))
        .returning();

    if (!updatedUser.length) {
        return Response.json({ error: "User not found" }, { status: 404 });
    }

    return Response.json({ user: updatedUser[0] });
}

// DELETE /api/users/[id] - Delete a user
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { env } = getRequestContext();
    const db = drizzle(env.DATABASE, { schema });

    const deletedUser = await db
        .delete(schema.users)
        .where(eq(schema.users.id, params.id))
        .returning();

    if (!deletedUser.length) {
        return Response.json({ error: "User not found" }, { status: 404 });
    }

    return Response.json({ message: "User deleted successfully" });
}
