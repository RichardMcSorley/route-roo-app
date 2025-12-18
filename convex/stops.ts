import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// List all stops for a route
export const list = query({
  args: { routeId: v.id("routes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const stops = await ctx.db
      .query("stops")
      .withIndex("by_route_and_order", (q) => q.eq("routeId", args.routeId))
      .collect();

    // Ensure stops are sorted by order field
    return stops.sort((a, b) => a.order - b.order);
  },
});

// Add stop to route
export const add = mutation({
  args: {
    routeId: v.id("routes"),
    address: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    type: v.optional(v.union(v.literal("delivery"), v.literal("pickup"))),
    packageCount: v.optional(v.number()),
    notes: v.optional(v.string()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const userId = identity.subject;
    const now = Date.now();

    // Get current stop count for order
    const existingStops = await ctx.db
      .query("stops")
      .withIndex("by_route", (q) => q.eq("routeId", args.routeId))
      .collect();

    return await ctx.db.insert("stops", {
      routeId: args.routeId,
      userId,
      address: args.address,
      latitude: args.latitude,
      longitude: args.longitude,
      type: args.type ?? "delivery",
      status: "pending",
      packageCount: args.packageCount ?? 1,
      notes: args.notes,
      color: args.color,
      estimatedTimeMinutes: 1,
      order: existingStops.length,
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Delete stop
export const remove = mutation({
  args: { id: v.id("stops") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const stop = await ctx.db.get(args.id);
    if (stop?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    await ctx.db.delete(args.id);
  },
});

// Update stop details
export const update = mutation({
  args: {
    id: v.id("stops"),
    address: v.optional(v.string()),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    packageCount: v.optional(v.number()),
    notes: v.optional(v.string()),
    type: v.optional(v.union(v.literal("delivery"), v.literal("pickup"))),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const stop = await ctx.db.get(args.id);
    if (stop?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    const { id, ...updates } = args;
    await ctx.db.patch(id, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Reorder stops
export const reorder = mutation({
  args: {
    routeId: v.id("routes"),
    stopIds: v.array(v.id("stops")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Update order field for each stop
    for (let i = 0; i < args.stopIds.length; i++) {
      const stop = await ctx.db.get(args.stopIds[i]);
      if (stop?.userId !== identity.subject) {
        throw new Error("Unauthorized");
      }
      await ctx.db.patch(args.stopIds[i], {
        order: i,
        updatedAt: Date.now(),
      });
    }
  },
});

// Apply optimization results
export const applyOptimization = mutation({
  args: {
    routeId: v.id("routes"),
    optimizedStopIds: v.array(v.id("stops")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Update each stop with new order, stop number, and reset status
    for (let i = 0; i < args.optimizedStopIds.length; i++) {
      const stop = await ctx.db.get(args.optimizedStopIds[i]);
      if (stop?.userId !== identity.subject) {
        throw new Error("Unauthorized");
      }

      await ctx.db.patch(args.optimizedStopIds[i], {
        order: i,
        stopNumber: i + 1,
        status: "pending",
        arrivedAt: undefined,
        completedAt: undefined,
        updatedAt: Date.now(),
      });
    }
  },
});

// Update stop status (pending, delivered, failed)
export const updateStatus = mutation({
  args: {
    id: v.id("stops"),
    status: v.union(
      v.literal("pending"),
      v.literal("delivered"),
      v.literal("failed")
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const stop = await ctx.db.get(args.id);
    if (stop?.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    const now = Date.now();
    const updates: any = {
      status: args.status,
      updatedAt: now,
    };

    // Set arrivedAt if first status change
    if (!stop.arrivedAt && args.status !== "pending") {
      updates.arrivedAt = now;
    }

    // Set completedAt if delivered or failed
    if (args.status === "delivered" || args.status === "failed") {
      updates.completedAt = now;
    }

    await ctx.db.patch(args.id, updates);
  },
});

// Undo last completed stop (revert to pending)
export const undoLastStop = mutation({
  args: {
    routeId: v.id("routes"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Get all stops for the route
    const stops = await ctx.db
      .query("stops")
      .withIndex("by_route_and_order", (q) => q.eq("routeId", args.routeId))
      .collect();

    // Find the most recently completed stop (delivered or failed)
    const completedStops = stops
      .filter(s => s.userId === identity.subject && (s.status === "delivered" || s.status === "failed") && s.completedAt)
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

    if (completedStops.length === 0) {
      throw new Error("No completed stops to undo");
    }

    const lastCompletedStop = completedStops[0];

    // Revert the stop to pending status
    await ctx.db.patch(lastCompletedStop._id, {
      status: "pending",
      completedAt: undefined,
      arrivedAt: undefined,
      updatedAt: Date.now(),
    });

    return lastCompletedStop._id;
  },
});
