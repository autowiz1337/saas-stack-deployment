# Deployment Guide

## Overview

This guide covers deploying your Cloudflare SaaS Stack application to Cloudflare Pages, including environment configuration, custom domains, and CI/CD setup.

## Prerequisites

- Cloudflare account with Pages enabled
- Wrangler CLI installed and authenticated
- Application tested locally with `bun run preview`
- Production database created and migrated

## Deployment Methods

### Method 1: Direct Deployment (Wrangler CLI)

```bash
# Build and deploy in one command
bun run deploy
```

This command:
1. Builds the Next.js app using `next build`.
2. Uses the `@cloudflare/next-on-pages` CLI to transform the build for the Cloudflare Edge runtime.
3. Deploys the result to Cloudflare Pages.
4. Outputs the deployment URL.

### Method 2: Manual Deployment

```bash
# Build the application
bun run pages:build

# Deploy manually
wrangler pages deploy .vercel/output/static
```

### Method 3: Git Integration (Recommended for Teams)

1. Push your code to GitHub/GitLab
2. Go to Cloudflare Dashboard → Pages
3. Click "Create a project" → "Connect to Git"
4. Select your repository
5. Configure build settings:
   - **Framework preset**: `None` (Recommended to avoid preset conflicts)
   - **Build command**: `bun run pages:build`
   - **Build output directory**: `.vercel/output/static`
   - **Root directory**: `/`
6. Add Environment Variables (in "Advanced"):
   - `BUN_VERSION`: `latest` (or `1.x`)
   - `NODE_VERSION`: `20`

## Environment Variables

### Required Variables

Set these in Cloudflare Dashboard → Pages → Settings → Environment Variables:

```bash
# Authentication
AUTH_SECRET=your_generated_secret_from_openssl
AUTH_GOOGLE_ID=your_google_oauth_client_id
AUTH_GOOGLE_SECRET=your_google_oauth_client_secret

# Database (if using production mode for migrations)
CLOUDFLARE_D1_ACCOUNT_ID=your_cloudflare_account_id
DATABASE=your_d1_database_id
CLOUDFLARE_D1_API_TOKEN=your_api_token
```

### Setting Variables via Dashboard

1. Navigate to Workers & Pages → Your Project
2. Go to Settings → Environment Variables
3. Click "Add variable"
4. Choose environment: Production, Preview, or Both
5. Enter variable name and value
6. Click "Save"

### Setting Variables via Wrangler

```bash
# Set a single variable
wrangler pages secret put AUTH_SECRET

# Bulk upload from file
wrangler pages secret bulk .env.production
```

## Database Setup for Production

### 1. Create Production Database

```bash
# Create D1 database
wrangler d1 create your-production-db

# Output will show database_id - copy this
```

### 2. Update wrangler.toml

```toml
[[d1_databases]]
binding = "DATABASE"
database_name = "your-production-db"
database_id = "your-database-id-from-step-1"
```

### 3. Run Production Migrations

```bash
# Set environment variables in .env
CLOUDFLARE_D1_ACCOUNT_ID=your_account_id
DATABASE=your_database_id
CLOUDFLARE_D1_API_TOKEN=your_api_token

# Run migration
NODE_ENV=production bun run db:migrate:prod
```

### 4. Verify Database

```bash
# Open Drizzle Studio for production
NODE_ENV=production bun run db:studio:prod
```

## Custom Domains

### Adding a Custom Domain

1. Go to Pages → Your Project → Custom domains
2. Click "Set up a custom domain"
3. Enter your domain (e.g., `app.yourdomain.com`)
4. Cloudflare will provide DNS records to add

### DNS Configuration

**If domain is on Cloudflare**:
- CNAME record is added automatically
- SSL certificate provisioned automatically

**If domain is external**:
- Add CNAME record pointing to your Pages URL
- Wait for DNS propagation (up to 48 hours)
- SSL certificate will be provisioned automatically

### Multiple Domains

You can add multiple custom domains:
- Production: `app.yourdomain.com`
- Staging: `staging.yourdomain.com`
- Preview: `preview.yourdomain.com`

## Preview Deployments

### Automatic Preview Deployments

When using Git integration, Cloudflare automatically creates preview deployments for:
- Pull requests
- Non-production branches

Each preview gets a unique URL:
```
https://abc123.your-project.pages.dev
```

### Preview Environment Variables

Set preview-specific variables:
1. Go to Settings → Environment Variables
2. Select "Preview" environment
3. Add variables (can differ from production)

## Build Configuration

### Next.js Configuration

Ensure `next.config.mjs` is optimized for Cloudflare:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cloudflare Pages with Edge Runtime does NOT use 'output: export'
  // Pages are rendered on the Edge using Workers/Functions.
  
  // Optional: Image optimization
  images: {
    unoptimized: true, // Recommended if not using Cloudflare Images
  },
};

export default nextConfig;
```

### Wrangler Configuration

Optimize `wrangler.toml` for production:

```toml
name = "your-app-name"
compatibility_date = "2024-09-03"
compatibility_flags = ["nodejs_compat"]
pages_build_output_dir = ".vercel/output/static"

# Smart placement for optimal routing
[placement]
mode = "smart"

# Production database
[[d1_databases]]
binding = "DATABASE"
database_name = "production-db"
database_id = "your-db-id"

# Optional: KV namespace
[[kv_namespaces]]
binding = "KV"
id = "your-kv-id"

# Optional: R2 bucket
[[r2_buckets]]
binding = "BUCKET"
bucket_name = "your-bucket"
```

## CI/CD Setup

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Bun
        uses: oven-sh/setup-bun@v1
        
      - name: Install dependencies
        run: bun install
        
      - name: Build
        run: bun run pages:build
        
      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: your-project-name
          directory: .vercel/output/static
          gitHubToken: ${{ secrets.GITHUB_TOKEN }}
```

### GitLab CI

Create `.gitlab-ci.yml`:

```yaml
image: oven/bun:latest

stages:
  - build
  - deploy

build:
  stage: build
  script:
    - bun install
    - bun run pages:build
  artifacts:
    paths:
      - .vercel/output/static

deploy:
  stage: deploy
  script:
    - bun install -g wrangler
    - wrangler pages deploy .vercel/output/static
  only:
    - main
```

## Monitoring and Analytics

### Cloudflare Analytics

Access built-in analytics:
1. Go to Pages → Your Project → Analytics
2. View metrics:
   - Requests per second
   - Bandwidth usage
   - Error rates
   - Geographic distribution

### Custom Analytics

Add Web Analytics to your app:

```html
<!-- In app/layout.tsx -->
<Script
  defer
  src="https://static.cloudflare.com/beacon.min.js"
  data-cf-beacon='{"token": "your-token"}'
/>
```

### Error Tracking

Integrate with Sentry or similar:

```typescript
// src/app/error.tsx
'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function Error({ error }: { error: Error }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return <div>Something went wrong!</div>;
}
```

## Rollback Strategy

### Rollback to Previous Deployment

1. Go to Pages → Your Project → Deployments
2. Find the previous successful deployment
3. Click "..." → "Rollback to this deployment"
4. Confirm rollback

### Rollback via Wrangler

```bash
# List deployments
wrangler pages deployment list

# Rollback to specific deployment
wrangler pages deployment rollback <deployment-id>
```

## Performance Optimization

### Enable Caching

```typescript
// app/api/route.ts
export async function GET() {
  return new Response(JSON.stringify({ data: "cached" }), {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'CDN-Cache-Control': 'max-age=86400',
    },
  });
}
```

### Optimize Images

Use Cloudflare Images:

```typescript
// next.config.mjs
const nextConfig = {
  images: {
    loader: 'custom',
    loaderFile: './src/lib/cloudflare-image-loader.ts',
  },
};
```

```typescript
// src/lib/cloudflare-image-loader.ts
export default function cloudflareLoader({ src, width, quality }) {
  const params = [`width=${width}`];
  if (quality) params.push(`quality=${quality}`);
  return `https://your-account.cloudflareimages.com/${src}?${params.join(',')}`;
}
```

## Troubleshooting

### Build Failures

**Issue**: Build fails with module errors

**Solution**:
1. Test build locally: `bun run pages:build`
2. Check `next.config.mjs` configuration
3. Verify all dependencies are in `package.json`
4. Clear build cache and retry

### Runtime Errors

**Issue**: App works locally but fails in production

**Solution**:
1. Check environment variables are set
2. Review Cloudflare Pages logs
3. Test with `bun run preview` before deploying
4. Verify `nodejs_compat` flag is enabled

### Database Connection Issues

**Issue**: Cannot connect to D1 in production

**Solution**:
1. Verify database binding in `wrangler.toml`
2. Check database ID matches production database
3. Ensure migrations have been run
4. Test with Drizzle Studio: `NODE_ENV=production bun run db:studio:prod`

## Best Practices

1. **Test locally** with `bun run preview` before deploying
2. **Use Git integration** for automatic deployments
3. **Set up preview environments** for testing
4. **Monitor analytics** and error rates
5. **Enable caching** for static assets
6. **Use environment-specific variables** for different stages
7. **Implement rollback strategy** for quick recovery
8. **Optimize images** with Cloudflare Images
9. **Run migrations** before deploying code changes
10. **Document deployment process** for team members

## Resources

- [Cloudflare Pages Documentation](https://developers.cloudflare.com/pages)
- [Next.js on Pages Guide](https://developers.cloudflare.com/pages/framework-guides/nextjs)
- [Wrangler CLI Reference](https://developers.cloudflare.com/workers/wrangler)
- [Pages Functions](https://developers.cloudflare.com/pages/functions)

## Troubleshooting

### Windows Build Failures (`spawn bash ENOENT`)

The `bun run pages:build` command relies on `@cloudflare/next-on-pages`, which in turn executes the Vercel CLI. This process requires a `bash` environment.

**Solutions:**
1. **Git Integration (Recommended)**: Push your code to GitHub and connect it to Cloudflare Pages via the dashboard. Cloudflare's build environment is Linux-based and handles the build perfectly.
2. **WSL2**: Run your build and deployment commands inside the Windows Subsystem for Linux.
3. **Git Bash**: Ensure Git Bash is in your System PATH.

### D1 Binding Errors

If you see `D1 binding 'DATABASE' not found` during deployment:
1. Ensure the binding is correctly named `DATABASE` (case-sensitive) in the Cloudflare Dashboard settings.
2. Check that the `database_id` in your local `wrangler.toml` matches the ID in your Cloudflare account.
3. If using Git Integration, manually add the D1 binding in **Settings -> Functions**.
