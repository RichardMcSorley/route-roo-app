"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { Id } from "./_generated/dataModel";

interface Stop {
  _id: Id<"stops">;
  address: string;
  latitude: number;
  longitude: number;
}

// Calculate distance between two points using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

// Nearest neighbor algorithm for TSP
function optimizeStopsNearestNeighbor(
  stops: Stop[],
  startLat: number,
  startLon: number
): Id<"stops">[] {
  if (stops.length === 0) return [];
  if (stops.length === 1) return [stops[0]._id];

  const unvisited = [...stops];
  const optimizedOrder: Id<"stops">[] = [];
  let currentLat = startLat;
  let currentLon = startLon;

  // Greedy nearest neighbor: always visit the closest unvisited stop
  while (unvisited.length > 0) {
    let nearestIndex = 0;
    let nearestDistance = calculateDistance(
      currentLat,
      currentLon,
      unvisited[0].latitude,
      unvisited[0].longitude
    );

    for (let i = 1; i < unvisited.length; i++) {
      const distance = calculateDistance(
        currentLat,
        currentLon,
        unvisited[i].latitude,
        unvisited[i].longitude
      );
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    const nearestStop = unvisited[nearestIndex];
    optimizedOrder.push(nearestStop._id);
    currentLat = nearestStop.latitude;
    currentLon = nearestStop.longitude;
    unvisited.splice(nearestIndex, 1);
  }

  return optimizedOrder;
}

export const optimizeRoute = action({
  args: {
    routeId: v.id("routes"),
    currentLocation: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
      })
    ),
  },
  handler: async (ctx, args): Promise<{
    totalDistance: number;
    estimatedDuration: number;
    optimizedStopIds: Id<"stops">[];
    polyline: string;
  }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const route = await ctx.runQuery(api.routes.get, { id: args.routeId });
    if (!route) throw new Error("Route not found");

    const stops = await ctx.runQuery(api.stops.list, { routeId: args.routeId });
    if (stops.length < 2) {
      throw new Error("Need at least 2 stops to optimize");
    }

    // Get user preferences
    const preferences = await ctx.runQuery(api.users.getPreferences);
    const defaultStopTime = preferences?.defaultStopTime || 1;

    // Use current location or first stop as starting point
    const startLat = args.currentLocation?.latitude ?? stops[0].latitude;
    const startLon = args.currentLocation?.longitude ?? stops[0].longitude;

    console.log("=== TSP OPTIMIZATION DEBUG ===");
    console.log("[TSP] Original stop order:", stops.map((s, i) => `[${i}] ${s.address}`));
    console.log("[TSP] Starting from:", args.currentLocation ? "Current location" : "First stop");

    // Optimize using nearest neighbor algorithm
    const optimizedStopIds = optimizeStopsNearestNeighbor(stops, startLat, startLon);

    console.log("[TSP] Optimized stop order:", optimizedStopIds.map((id, i) => {
      const stop = stops.find(s => s._id === id);
      return `[${i}] ${stop?.address}`;
    }));

    // Now get the actual route from Google with the optimized order
    const optimizedStops = optimizedStopIds.map(id => stops.find(s => s._id === id)!);

    const waypoints = optimizedStops.map((stop) => ({
      location: {
        latLng: {
          latitude: stop.latitude,
          longitude: stop.longitude,
        },
      },
    }));

    const origin = args.currentLocation
      ? {
          location: {
            latLng: {
              latitude: args.currentLocation.latitude,
              longitude: args.currentLocation.longitude,
            },
          },
        }
      : waypoints[0];

    const intermediates = args.currentLocation
      ? waypoints.slice(0, -1)
      : waypoints.slice(1, -1);

    const destination = waypoints[waypoints.length - 1];

    // Get route from Google Maps (WITHOUT optimization, since we already optimized)
    const response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY!,
          "X-Goog-FieldMask":
            "routes.duration,routes.distanceMeters,routes.polyline",
        },
        body: JSON.stringify({
          origin,
          destination,
          intermediates,
          travelMode: "DRIVE",
          optimizeWaypointOrder: false, // Don't optimize - we already did
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("Routes API error:", error);
      throw new Error("Failed to get route from Google Maps");
    }

    const data = await response.json();
    const optimizedRoute = data.routes[0];

    const totalDistance = optimizedRoute.distanceMeters;
    const drivingDuration = parseInt(optimizedRoute.duration.replace("s", ""));
    const stopTimeInSeconds = (stops.length - 1) * defaultStopTime * 60;
    const estimatedDuration = drivingDuration + stopTimeInSeconds;
    const polyline = optimizedRoute.polyline.encodedPolyline;

    console.log("[TSP] Total distance:", totalDistance, "meters");
    console.log("[TSP] Estimated duration:", estimatedDuration, "seconds");
    console.log("=== END TSP OPTIMIZATION ===");

    // Update route and stops with optimization results
    await ctx.runMutation(api.routes.markOptimized, {
      id: args.routeId,
      totalDistance,
      estimatedDuration,
      polyline,
    });

    await ctx.runMutation(api.stops.applyOptimization, {
      routeId: args.routeId,
      optimizedStopIds,
    });

    return {
      totalDistance,
      estimatedDuration,
      optimizedStopIds,
      polyline,
    };
  },
});
