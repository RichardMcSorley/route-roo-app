import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// List all user's routes
export const list = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const userId = identity.subject;
    return await ctx.db
      .query("routes")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

// Get single route
export const get = query({
  args: { id: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) return null;

    return route;
  },
});

// Get stop count for a route
export const getStopCount = query({
  args: { routeId: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;

    const stops = await ctx.db
      .query("stops")
      .withIndex("by_route", (q) => q.eq("routeId", args.routeId))
      .collect();

    return stops.length;
  },
});

// Create new route
export const create = mutation({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const userId = identity.subject;
    const now = Date.now();

    return await ctx.db.insert("routes", {
      userId,
      name: args.name,
      status: "draft",
      startLocation: { type: "current" },
      endLocation: { type: "none" },
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Delete route
export const remove = mutation({
  args: { id: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    // Delete all stops for this route
    const stops = await ctx.db
      .query("stops")
      .withIndex("by_route", (q) => q.eq("routeId", args.id))
      .collect();

    for (const stop of stops) {
      await ctx.db.delete(stop._id);
    }

    await ctx.db.delete(args.id);
  },
});

// Update route details
export const update = mutation({
  args: {
    id: v.id("routes"),
    name: v.optional(v.string()),
    startLocation: v.optional(
      v.object({
        type: v.union(v.literal("current"), v.literal("custom")),
        address: v.optional(v.string()),
        lat: v.optional(v.number()),
        lng: v.optional(v.number()),
      })
    ),
    endLocation: v.optional(
      v.object({
        type: v.union(
          v.literal("none"),
          v.literal("start"),
          v.literal("custom")
        ),
        address: v.optional(v.string()),
        lat: v.optional(v.number()),
        lng: v.optional(v.number()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    const { id, ...updates } = args;
    await ctx.db.patch(id, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Mark route as optimized
export const markOptimized = mutation({
  args: {
    id: v.id("routes"),
    totalDistance: v.number(),
    estimatedDuration: v.number(),
    polyline: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    // Clear any completion/active timestamps when re-optimizing
    await ctx.db.patch(args.id, {
      status: "optimized",
      totalDistance: args.totalDistance,
      estimatedDuration: args.estimatedDuration,
      polyline: args.polyline,
      optimizedAt: Date.now(),
      updatedAt: Date.now(),
      startedAt: undefined,
      completedAt: undefined,
    });
  },
});

// Invalidate optimization (when stops are added/removed after optimization)
export const invalidateOptimization = mutation({
  args: { id: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    // Only invalidate if route was optimized
    if (route.status === "optimized") {
      // Clear the route optimization data
      await ctx.db.patch(args.id, {
        status: "draft",
        polyline: undefined,
        totalDistance: undefined,
        estimatedDuration: undefined,
        optimizedAt: undefined,
        updatedAt: Date.now(),
      });

      // Clear stopNumber from all stops to prevent duplicate numbering
      const stops = await ctx.db
        .query("stops")
        .withIndex("by_route", (q) => q.eq("routeId", args.id))
        .collect();

      for (const stop of stops) {
        await ctx.db.patch(stop._id, {
          stopNumber: undefined,
        });
      }
    }
  },
});

// Start route (transition from optimized to active)
export const startRoute = mutation({
  args: { id: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    if (route.status !== "optimized") {
      throw new Error("Route must be optimized before starting");
    }

    await ctx.db.patch(args.id, {
      status: "active",
      startedAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Complete route
export const completeRoute = mutation({
  args: { id: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.db.get(args.id);
    if (route?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.id, {
      status: "completed",
      completedAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Duplicate route with all stops
export const duplicateRoute = mutation({
  args: { id: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const userId = identity.subject;

    // Get original route
    const originalRoute = await ctx.db.get(args.id);
    if (!originalRoute || originalRoute.userId !== userId) {
      throw new Error("Route not found or unauthorized");
    }

    // Get all stops from original route
    const originalStops = await ctx.db
      .query("stops")
      .withIndex("by_route", (q) => q.eq("routeId", args.id))
      .order("asc")
      .collect();

    const now = Date.now();

    // Create new route
    const newRouteId = await ctx.db.insert("routes", {
      userId,
      name: `${originalRoute.name} (Copy)`,
      status: "draft",
      startLocation: originalRoute.startLocation,
      endLocation: originalRoute.endLocation,
      createdAt: now,
      updatedAt: now,
    });

    // Duplicate all stops
    for (const stop of originalStops) {
      await ctx.db.insert("stops", {
        routeId: newRouteId,
        userId,
        address: stop.address,
        latitude: stop.latitude,
        longitude: stop.longitude,
        type: stop.type,
        status: "pending",
        packageCount: stop.packageCount,
        estimatedTimeMinutes: stop.estimatedTimeMinutes,
        notes: stop.notes,
        order: stop.order,
        createdAt: now,
        updatedAt: now,
      });
    }

    return newRouteId;
  },
});

// Copy stops from another route
export const copyStopsFromRoute = mutation({
  args: {
    targetRouteId: v.id("routes"),
    sourceRouteId: v.id("routes"),
    maxStops: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const userId = identity.subject;

    // Verify both routes belong to user
    const targetRoute = await ctx.db.get(args.targetRouteId);
    const sourceRoute = await ctx.db.get(args.sourceRouteId);

    if (!targetRoute || targetRoute.userId !== userId) {
      throw new Error("Target route not found or unauthorized");
    }
    if (!sourceRoute || sourceRoute.userId !== userId) {
      throw new Error("Source route not found or unauthorized");
    }

    // Get all stops from source route
    let sourceStops = await ctx.db
      .query("stops")
      .withIndex("by_route", (q) => q.eq("routeId", args.sourceRouteId))
      .order("asc")
      .collect();

    // Limit stops if maxStops is specified
    if (args.maxStops !== undefined && sourceStops.length > args.maxStops) {
      sourceStops = sourceStops.slice(0, args.maxStops);
    }

    const now = Date.now();

    // Copy stops to target route
    for (const stop of sourceStops) {
      await ctx.db.insert("stops", {
        routeId: args.targetRouteId,
        userId,
        address: stop.address,
        latitude: stop.latitude,
        longitude: stop.longitude,
        type: stop.type,
        status: "pending",
        packageCount: stop.packageCount,
        estimatedTimeMinutes: stop.estimatedTimeMinutes,
        notes: stop.notes,
        order: stop.order,
        createdAt: now,
        updatedAt: now,
      });
    }

    return sourceStops.length;
  },
});

// Get route statistics
export const getStats = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { total: 0, active: 0, completed: 0 };

    const userId = identity.subject;
    const routes = await ctx.db
      .query("routes")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return {
      total: routes.length,
      active: routes.filter(r => r.status === "active" || r.status === "optimized").length,
      completed: routes.filter(r => r.status === "completed").length,
    };
  },
});
