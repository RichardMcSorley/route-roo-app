"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { Id } from "./_generated/dataModel";

interface GoogleRouteResponse {
  routes: Array<{
    distanceMeters: number;
    duration: string;
    polyline: {
      encodedPolyline: string;
    };
    optimizedIntermediateWaypointIndex?: number[];
    travelAdvisory?: {
      fuelConsumptionMicroliters?: number;
      [key: string]: any;
    };
  }>;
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

    // Get user preferences for optimization
    const preferences = await ctx.runQuery(api.users.getPreferences);
    const defaultStopTime = preferences?.defaultStopTime || 1; // in minutes
    const vehicleType = preferences?.vehicleType || "car";

    // Map vehicle type to Google Maps travel mode
    let travelMode = "DRIVE";
    const isElectric = vehicleType === "electric";

    if (vehicleType === "bike") {
      travelMode = "BICYCLE";
    } else if (vehicleType === "motorcycle") {
      travelMode = "TWO_WHEELER";
    }
    // car, truck, van, electric all use DRIVE

    // Note: Google API doesn't support routing preferences with waypoint optimization
    // so we prioritize waypoint optimization over routing preference

    const waypoints = stops.map((stop) => ({
      location: {
        latLng: {
          latitude: stop.latitude,
          longitude: stop.longitude,
        },
      },
    }));

    // Determine origin, intermediates, and destination
    // Strategy: Optimize ALL stops by treating them all as intermediates
    // Use a far destination point to force optimization of all stops
    let origin;
    let intermediates;
    let destination;
    let useCurrentLocationAsOrigin = false;

    if (args.currentLocation) {
      // Use current location as origin
      // Treat ALL stops as intermediates to be optimized
      // Use the last stop's location as destination to avoid round-trip bias
      useCurrentLocationAsOrigin = true;
      origin = {
        location: {
          latLng: {
            latitude: args.currentLocation.latitude,
            longitude: args.currentLocation.longitude,
          },
        },
      };
      // All stops except the last are intermediates to be optimized
      intermediates = waypoints.slice(0, -1);
      // Last stop is the destination (but it will be included in optimization)
      destination = waypoints[waypoints.length - 1];
    } else {
      // Use first stop as origin
      // Optimize all stops in between
      origin = waypoints[0];
      // All stops except first and last are intermediates
      intermediates = waypoints.slice(1, -1);
      // Last stop is destination
      destination = waypoints[waypoints.length - 1];
    }

    const response: Response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY!,
          "X-Goog-FieldMask":
            "routes.duration,routes.distanceMeters,routes.polyline,routes.optimizedIntermediateWaypointIndex,routes.travelAdvisory",
        },
        body: JSON.stringify({
          origin,
          destination,
          intermediates,
          travelMode,
          optimizeWaypointOrder: true,
          computeAlternativeRoutes: false,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("Routes API error:", error);
      throw new Error("Failed to optimize route");
    }

    const data: GoogleRouteResponse = await response.json();

    // Debug: Log the full API response to see what we're getting
    console.log("[optimizeRoute] Full API response:", JSON.stringify(data, null, 2));

    if (!data.routes || data.routes.length === 0) {
      throw new Error("No routes returned from Google API");
    }

    const optimizedRoute = data.routes[0];

    // Debug: Log the first route to see its structure
    console.log("[optimizeRoute] First route:", JSON.stringify(optimizedRoute, null, 2));

    const optimizedIndexes: number[] =
      optimizedRoute.optimizedIntermediateWaypointIndex || [];

    console.log("=== OPTIMIZATION DEBUG ===");
    console.log("[optimizeRoute] useCurrentLocationAsOrigin:", useCurrentLocationAsOrigin);
    console.log("[optimizeRoute] Total stops:", stops.length);
    console.log("[optimizeRoute] Original stop order:", stops.map((s, i) => `[${i}] ${s.address}`));
    console.log("[optimizeRoute] Number of intermediates sent:", intermediates.length);
    console.log("[optimizeRoute] Optimized indices from Google:", optimizedIndexes);
    console.log("[optimizeRoute] Optimized indices length:", optimizedIndexes.length);

    // Build optimized stop IDs based on the optimization results
    const optimizedStopIds: Id<"stops">[] = useCurrentLocationAsOrigin
      ? [
          // When using current location as origin:
          // - Intermediates were stops[0] to stops[n-2]
          // - Destination was stops[n-1]
          // Map optimized intermediate indices, then add destination
          ...optimizedIndexes.map((index: number) => {
            console.log(`[optimizeRoute] Mapping intermediate index ${index} to stops[${index}]: ${stops[index].address}`);
            return stops[index]._id;
          }),
          // Add the final destination stop
          stops[stops.length - 1]._id,
        ]
      : [
          // When NOT using current location:
          // - Origin was stops[0] (fixed)
          // - Intermediates were stops[1] to stops[n-2]
          // - Destination was stops[n-1] (fixed)
          stops[0]._id,
          ...optimizedIndexes.map((index: number) => {
            const stopIndex = index + 1;
            console.log(`[optimizeRoute] Mapping intermediate index ${index} to stops[${stopIndex}]: ${stops[stopIndex].address}`);
            return stops[stopIndex]._id;
          }),
          stops[stops.length - 1]._id,
        ];

    console.log("[optimizeRoute] Final optimized stop order:", optimizedStopIds.map((id, i) => {
      const stop = stops.find(s => s._id === id);
      return `[${i}] ${stop?.address}`;
    }));
    console.log("=== END OPTIMIZATION DEBUG ===");

    // Check if required fields exist
    if (!optimizedRoute.distanceMeters) {
      console.error("[optimizeRoute] Missing distanceMeters. Available fields:", Object.keys(optimizedRoute));
      throw new Error(
        `Google Routes API response missing distanceMeters. Available fields: ${Object.keys(optimizedRoute).join(", ")}`
      );
    }

    if (!optimizedRoute.duration) {
      console.error("[optimizeRoute] Missing duration. Available fields:", Object.keys(optimizedRoute));
      throw new Error(
        `Google Routes API response missing duration. Available fields: ${Object.keys(optimizedRoute).join(", ")}`
      );
    }

    if (!optimizedRoute.polyline || !optimizedRoute.polyline.encodedPolyline) {
      console.error("[optimizeRoute] Missing polyline. Available fields:", Object.keys(optimizedRoute));
      throw new Error(
        `Google Routes API response missing polyline. Available fields: ${Object.keys(optimizedRoute).join(", ")}`
      );
    }

    const totalDistance: number = optimizedRoute.distanceMeters;
    const drivingDuration: number = parseInt(
      optimizedRoute.duration.replace("s", "")
    );

    // Add stop time for each stop (excluding the last one since we end there)
    const stopTimeInSeconds = (stops.length - 1) * defaultStopTime * 60;
    const estimatedDuration: number = drivingDuration + stopTimeInSeconds;

    const polyline: string = optimizedRoute.polyline.encodedPolyline;

    // Log energy consumption for electric vehicles if available
    if (isElectric && optimizedRoute.travelAdvisory?.fuelConsumptionMicroliters) {
      const consumptionLiters = optimizedRoute.travelAdvisory.fuelConsumptionMicroliters / 1_000_000;
      const distanceKm = totalDistance / 1000;
      const consumptionPer100Km = (consumptionLiters / distanceKm) * 100;

      console.log(`[EV Energy] Route: ${distanceKm.toFixed(2)} km`);
      console.log(`[EV Energy] Estimated consumption: ${consumptionLiters.toFixed(2)} L equivalent`);
      console.log(`[EV Energy] Efficiency: ${consumptionPer100Km.toFixed(2)} L/100km equivalent`);

      // Note: For EVs, this is energy consumption equivalent to fuel consumption
      // Actual kWh would require vehicle-specific conversion factors
    }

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
