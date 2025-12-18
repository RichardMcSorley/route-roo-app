# Route Roo - Convex Backend

This directory contains the Convex backend functions for Route Roo, a delivery route optimization app.

## Schema Overview

The database consists of three main tables:

### Routes Table
Stores route metadata and optimization results.
```ts
{
  userId: string,
  name: string,
  status: "draft" | "optimized" | "active" | "completed",
  startLocation: { type, address?, lat?, lng? },
  endLocation: { type, address?, lat?, lng? },
  optimizedAt?: number,
  totalDistance?: number,
  estimatedDuration?: number,
  polyline?: string,
  createdAt: number,
  updatedAt: number,
}
```

### Stops Table
Stores individual stops within a route.
```ts
{
  routeId: Id<"routes">,
  userId: string,
  address: string,
  latitude: number,
  longitude: number,
  stopNumber?: number,
  type: "delivery" | "pickup",
  status: "pending" | "delivered" | "failed",
  packageCount: number,
  estimatedTimeMinutes: number,
  notes?: string,
  color?: string,
  order: number,
  createdAt: number,
  updatedAt: number,
}
```

### Users Table
Stores user profiles and preferences.
```ts
{
  clerkId: string,
  email?: string,
  name?: string,
  preferences?: {
    theme?: "light" | "dark",
    navigationApp?: string,
    defaultStopTime?: number,
    vehicleType?: string,
    stopIdFormat?: string,
  },
}
```

## Backend Files

- `schema.ts` - Database schema definition with indexes
- `routes.ts` - Route CRUD operations (create, list, update, delete)
- `stops.ts` - Stop management (add, update, remove, reorder)
- `optimization.ts` - Route optimization using Google Maps API
- `optimizationTSP.ts` - Traveling Salesman Problem solver
- `users.ts` - User profile management
- `addressExtraction.ts` - AI-powered address extraction from screenshots
- `auth.config.ts` - Clerk authentication configuration

## Key Patterns

### Authentication
All queries and mutations require authentication via Clerk JWT tokens:
```ts
const identity = await ctx.auth.getUserIdentity();
if (!identity) throw new Error("Not authenticated");
const userId = identity.subject;
```

### Row-Level Security
Users can only access their own data:
```ts
const routes = await ctx.db
  .query("routes")
  .withIndex("by_user", (q) => q.eq("userId", userId))
  .collect();
```

### Real-Time Updates
Convex automatically syncs changes to all connected clients in real-time.

## Development

```bash
# Start development server
npx convex dev

# Deploy to production
npx convex deploy

# View logs
npx convex logs
```

## Resources

- [Convex Documentation](https://docs.convex.dev)
- [Convex Functions Guide](https://docs.convex.dev/functions)
- [Schema & Indexes](https://docs.convex.dev/database/schemas)
