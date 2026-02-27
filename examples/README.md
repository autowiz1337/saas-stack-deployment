# Example Files - Important Notes

## About These Examples

The example files in this directory are **reference implementations** meant to be copied into your actual project. They are not meant to run standalone in this directory.

### TypeScript/Module Errors

You may see TypeScript errors like "Cannot find module 'next/server'" when viewing these files. This is **expected and normal** because:

1. These files are examples, not part of a running project
2. They reference project dependencies that only exist in the actual cloudflare-saas-stack project
3. They use path aliases (`@/`) that are configured in the project's `tsconfig.json`

### How to Use These Examples

1. **Copy** the relevant example into your actual project
2. **Adapt** the code to match your schema and requirements
3. **Install dependencies** if needed (they should already be in the stack)
4. **Test** in your actual project environment

### Available Examples

- **api-route-example.ts**: Complete CRUD API route with D1, Drizzle ORM, and NextAuth
- **r2-upload-example.ts**: File upload to Cloudflare R2 with validation and security

### Schema Compatibility

The examples are compatible with the default NextAuth schema that comes with the Cloudflare SaaS Stack:

- User IDs are **text-based UUIDs**, not integers
- The users table is named `"user"` (singular), not `"users"`
- Standard NextAuth fields: `id`, `name`, `email`, `emailVerified`, `image`

If you've customized your schema, adjust the examples accordingly.
