import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  routes: defineTable({
    userId: v.string(),
    name: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("optimized"),
      v.literal("active"),
      v.literal("completed")
    ),
    startLocation: v.object({
      type: v.union(v.literal("current"), v.literal("custom")),
      address: v.optional(v.string()),
      lat: v.optional(v.number()),
      lng: v.optional(v.number()),
    }),
    endLocation: v.object({
      type: v.union(
        v.literal("none"),
        v.literal("start"),
        v.literal("custom")
      ),
      address: v.optional(v.string()),
      lat: v.optional(v.number()),
      lng: v.optional(v.number()),
    }),
    optimizedAt: v.optional(v.number()),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    totalDistance: v.optional(v.number()),
    estimatedDuration: v.optional(v.number()),
    polyline: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_status", ["userId", "status"]),

  stops: defineTable({
    routeId: v.id("routes"),
    userId: v.string(),
    address: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    stopNumber: v.optional(v.number()),
    type: v.union(v.literal("delivery"), v.literal("pickup")),
    status: v.union(
      v.literal("pending"),
      v.literal("delivered"),
      v.literal("failed")
    ),
    packageCount: v.number(),
    estimatedTimeMinutes: v.number(),
    notes: v.optional(v.string()),
    color: v.optional(v.string()), // Pin color for the map marker
    arrivedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    order: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_route", ["routeId"])
    .index("by_user", ["userId"])
    .index("by_route_and_order", ["routeId", "order"]),

  users: defineTable({
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    preferences: v.optional(v.object({
      theme: v.optional(v.union(v.literal("light"), v.literal("dark"))),
      navigationApp: v.optional(v.string()),
      defaultStopTime: v.optional(v.number()),
      vehicleType: v.optional(v.string()),
      stopIdFormat: v.optional(v.string()),
    })),
  }).index("by_clerk_id", ["clerkId"]),
});