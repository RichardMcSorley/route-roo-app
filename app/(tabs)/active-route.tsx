import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { RouteMap } from "@/components/RouteMap";
import { NavigateButton } from "@/components/NavigateButton";
import { ProgressTracker } from "@/components/ProgressTracker";
import { Check, X, Package, Undo2, Navigation } from "lucide-react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, useRef } from "react";
import * as Location from "expo-location";

// Haversine formula to calculate distance between two coordinates in meters
function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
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

// Average driving speed in meters per second (25 mph ≈ 11.2 m/s for urban areas)
const AVERAGE_SPEED_MPS = 11.2;
// Time spent at each stop in seconds (default 1 minute)
const STOP_TIME_SECONDS = 60;

export default function ActiveRouteScreen() {
  const routes = useQuery(api.routes.list);
  const activeRoute = routes?.find(r => r.status === "active");
  const preferences = useQuery(api.users.getPreferences);

  const stops = useQuery(
    api.stops.list,
    activeRoute ? { routeId: activeRoute._id } : "skip"
  );

  const updateStopStatus = useMutation(api.stops.updateStatus);
  const completeRoute = useMutation(api.routes.completeRoute);
  const undoLastStop = useMutation(api.stops.undoLastStop);

  // Current user location for ETA calculations
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);

  // Force re-render every 30 seconds to update ETAs
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Request location permissions and start tracking
  useEffect(() => {
    let isMounted = true;

    const startLocationTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.log("Location permission denied");
          return;
        }

        // Get initial location
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (isMounted) {
          setCurrentLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
        }

        // Subscribe to location updates
        locationSubscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 10000, // Update every 10 seconds
            distanceInterval: 50, // Or when moved 50 meters
          },
          (location) => {
            if (isMounted) {
              setCurrentLocation({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
              });
              setCurrentTime(Date.now()); // Trigger ETA recalculation
            }
          }
        );
      } catch (error) {
        console.error("Error starting location tracking:", error);
      }
    };

    if (activeRoute) {
      startLocationTracking();
    }

    return () => {
      isMounted = false;
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
    };
  }, [activeRoute?._id]);

  // Also update time periodically for ETA display
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  // Calculate ETA for each stop using real distances
  const calculateETAs = () => {
    if (!stops) return new Map();

    const pendingStops = stops.filter(s => s.status === "pending");
    if (pendingStops.length === 0) return new Map();

    const etaMap = new Map<string, Date>();
    const now = currentTime;
    let cumulativeSeconds = 0;

    // Starting point: current location or first pending stop
    let prevLat = currentLocation?.latitude ?? pendingStops[0].latitude;
    let prevLon = currentLocation?.longitude ?? pendingStops[0].longitude;

    pendingStops.forEach((stop, index) => {
      // Calculate distance from previous point to this stop
      const distanceMeters = calculateHaversineDistance(
        prevLat,
        prevLon,
        stop.latitude,
        stop.longitude
      );

      // Convert distance to travel time (distance / speed)
      // Apply a 1.3x factor to account for non-straight roads
      const travelTimeSeconds = (distanceMeters * 1.3) / AVERAGE_SPEED_MPS;

      // Add travel time to cumulative
      cumulativeSeconds += travelTimeSeconds;

      // Calculate ETA for this stop
      const eta = new Date(now + cumulativeSeconds * 1000);
      etaMap.set(stop._id, eta);

      // Add stop time for subsequent stops (time spent at this stop)
      if (index < pendingStops.length - 1) {
        cumulativeSeconds += STOP_TIME_SECONDS;
      }

      // Update previous location for next iteration
      prevLat = stop.latitude;
      prevLon = stop.longitude;
    });

    return etaMap;
  };

  const etaMap = calculateETAs();

  // Calculate distances between stops (returns map of stopId -> distance from previous point in meters)
  const calculateLegDistances = () => {
    if (!stops) return new Map<string, number>();

    const pendingStops = stops.filter(s => s.status === "pending");
    if (pendingStops.length === 0) return new Map<string, number>();

    const distanceMap = new Map<string, number>();

    // Starting point: current location or first pending stop
    let prevLat = currentLocation?.latitude ?? pendingStops[0].latitude;
    let prevLon = currentLocation?.longitude ?? pendingStops[0].longitude;

    pendingStops.forEach((stop) => {
      const distanceMeters = calculateHaversineDistance(
        prevLat,
        prevLon,
        stop.latitude,
        stop.longitude
      );
      distanceMap.set(stop._id, distanceMeters);

      // Update previous location for next iteration
      prevLat = stop.latitude;
      prevLon = stop.longitude;
    });

    return distanceMap;
  };

  const legDistances = calculateLegDistances();

  // Format distance for display (meters to miles)
  const formatDistance = (meters: number) => {
    const miles = meters * 0.000621371;
    if (miles < 0.1) {
      return `${Math.round(meters * 3.28084)} ft`;
    } else if (miles < 10) {
      return `${miles.toFixed(1)} mi`;
    } else {
      return `${Math.round(miles)} mi`;
    }
  };

  // Format ETA for display
  const formatETA = (eta: Date) => {
    const now = currentTime;
    const diffMinutes = Math.round((eta.getTime() - now) / (1000 * 60));

    if (diffMinutes < 1) {
      return "Arriving now";
    } else if (diffMinutes < 60) {
      return `${diffMinutes} min`;
    } else {
      const hours = Math.floor(diffMinutes / 60);
      const mins = diffMinutes % 60;
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
  };

  // Format ETA as time (e.g., "2:30 PM")
  const formatETATime = (eta: Date) => {
    return eta.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  if (!activeRoute) {
    return (
      <SafeAreaView style={styles.emptyContainer} edges={['top']}>
        <LinearGradient
          colors={["#0A0B14", "#13151F"]}
          style={StyleSheet.absoluteFillObject}
        />
        <Text style={styles.emptyTitle}>No Active Route</Text>
        <Text style={styles.emptyText}>
          Start a route from the Routes tab to begin tracking deliveries
        </Text>
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={() => router.push("/(tabs)/")}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={["#00D9FF", "#0099FF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.emptyButtonGradient}
          >
            <Text style={styles.emptyButtonText}>View Routes</Text>
          </LinearGradient>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Find current stop (first pending stop)
  const currentStop = stops?.find(s => s.status === "pending");

  // Calculate progress
  const deliveredCount = stops?.filter(s => s.status === "delivered").length ?? 0;
  const failedCount = stops?.filter(s => s.status === "failed").length ?? 0;
  const totalCount = stops?.length ?? 0;

  // Check if route is complete
  const isComplete = currentStop === undefined && stops && stops.length > 0;

  const handleMarkDelivered = async () => {
    if (!currentStop) return;

    try {
      await updateStopStatus({
        id: currentStop._id,
        status: "delivered",
      });
    } catch (error) {
      console.error("Error marking delivered:", error);
      Alert.alert("Error", "Failed to mark stop as delivered");
    }
  };

  const handleMarkFailed = async () => {
    if (!currentStop) return;

    try {
      await updateStopStatus({
        id: currentStop._id,
        status: "failed",
      });
    } catch (error) {
      console.error("Error marking failed:", error);
    }
  };

  const handleCompleteRoute = async () => {
    try {
      await completeRoute({ id: activeRoute._id });
      router.push("/(tabs)/");
    } catch (error) {
      console.error("Error completing route:", error);
    }
  };

  const handleUndoLastStop = async () => {
    if (!activeRoute) return;

    try {
      await undoLastStop({ routeId: activeRoute._id });
    } catch (error) {
      console.error("Error undoing last stop:", error);
      Alert.alert("Cannot Undo", "No completed stops to undo");
    }
  };

  // Check if there are any completed stops to undo
  const hasCompletedStops = (deliveredCount + failedCount) > 0;

  // Show completion screen if all stops are done
  if (isComplete) {
    return (
      <SafeAreaView style={styles.completionContainer} edges={['top']}>
        <LinearGradient
          colors={["#0A0B14", "#13151F"]}
          style={StyleSheet.absoluteFillObject}
        />
        <Text style={styles.completionTitle}>Route Complete!</Text>
        <View style={styles.completionStats}>
          <Text style={styles.completionStat}>
            {deliveredCount} Delivered
          </Text>
          {failedCount > 0 && (
            <Text style={styles.completionStat}>
              {failedCount} Failed
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.completionButton}
          onPress={handleCompleteRoute}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={["#00FFA3", "#00D17A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.completionButtonGradient}
          >
            <Text style={styles.completionButtonText}>Finish Route</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push("/(tabs)/")}
          activeOpacity={0.7}
        >
          <Text style={styles.secondaryButtonText}>View All Routes</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Get the stop color or default to cyan
  const stopColor = currentStop?.color || "#00D9FF";

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0A0B14", "#13151F"]}
        style={StyleSheet.absoluteFillObject}
      />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Map with floating undo button */}
        <View style={styles.mapContainer}>
          <RouteMap
            stops={stops ?? []}
            polyline={activeRoute.polyline}
            onStopPress={() => {}}
            userLocation={currentLocation}
          />

          {/* Floating Undo button over map */}
          {hasCompletedStops && (
            <TouchableOpacity
              style={styles.undoButtonFloating}
              onPress={handleUndoLastStop}
              activeOpacity={0.8}
            >
              <Undo2 size={18} color="#FFB800" strokeWidth={2.5} />
              <Text style={styles.undoButtonText}>Undo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Progress tracker */}
        <ProgressTracker
          completed={deliveredCount}
          failed={failedCount}
          total={totalCount}
        />

        {/* Current stop card */}
        {currentStop && (
          <ScrollView
            style={styles.bottomSheet}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.currentStopCard}>
              {/* Glass card background */}
              <View style={styles.glassCardBackground} />

              {/* Stop Header - Number and Address */}
              <View style={styles.stopHeaderRow}>
                <View style={[styles.stopNumberBadge, {
                  borderColor: stopColor,
                  backgroundColor: `${stopColor}20`,
                }]}>
                  <Text style={[styles.stopNumber, { color: stopColor }]}>
                    {currentStop.stopNumber || 1}
                  </Text>
                </View>
                <View style={styles.stopHeaderText}>
                  <Text style={styles.stopAddress} numberOfLines={2}>
                    {currentStop.address}
                  </Text>
                </View>
              </View>

              {/* Metadata Row - Distance, Packages, Notes, ETA */}
              <View style={styles.metadataRow}>
                {legDistances.has(currentStop._id) && (
                  <View style={styles.distanceBadge}>
                    <Navigation size={13} color="#00FFA3" strokeWidth={2.5} />
                    <Text style={styles.distanceBadgeText}>
                      {formatDistance(legDistances.get(currentStop._id)!)}
                    </Text>
                  </View>
                )}
                {currentStop.packageCount > 0 && (
                  <View style={styles.packageBadge}>
                    <Package size={14} color="#A78BFA" strokeWidth={2.5} />
                    <Text style={styles.packageBadgeText}>
                      {currentStop.packageCount}
                    </Text>
                  </View>
                )}
                {currentStop.notes && (
                  <View style={styles.notesBadge}>
                    <View style={styles.notesPulse} />
                    <Text style={styles.notesBadgeText}>Notes</Text>
                  </View>
                )}
                {etaMap.has(currentStop._id) && (
                  <View style={styles.etaBadgePrimary}>
                    <Text style={styles.etaTimePrimary}>
                      {formatETATime(etaMap.get(currentStop._id)!)}
                    </Text>
                    <View style={styles.etaDivider} />
                    <Text style={styles.etaRelativePrimary}>
                      {formatETA(etaMap.get(currentStop._id)!)}
                    </Text>
                  </View>
                )}
              </View>

              {/* Expanded notes - only if present */}
              {currentStop.notes && (
                <View style={styles.notesContainer}>
                  <Text style={styles.notesText} numberOfLines={2}>{currentStop.notes}</Text>
                </View>
              )}

              {/* Navigation button - Primary action */}
              <View style={styles.navigationSection}>
                <NavigateButton
                  latitude={currentStop.latitude}
                  longitude={currentStop.longitude}
                  address={currentStop.address}
                  navigationApp={preferences?.navigationApp as "apple" | "google" | "waze" | undefined}
                />
              </View>

              {/* Status buttons - Secondary actions */}
              <View style={styles.statusButtonsSection}>
                <View style={styles.statusButtons}>
                  <TouchableOpacity
                    style={[styles.statusButton, styles.failedButton]}
                    onPress={handleMarkFailed}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={["#FF4D6D", "#C72A44"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.statusButtonGradient}
                    >
                      <X size={18} color="#FFFFFF" strokeWidth={3} />
                      <Text style={styles.statusButtonText}>Failed</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.statusButton, styles.deliveredButton]}
                    onPress={handleMarkDelivered}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={["#00FFA3", "#00D17A"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.statusButtonGradient}
                    >
                      <Check size={18} color="#FFFFFF" strokeWidth={3} />
                      <Text style={styles.statusButtonText}>Done</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                </View>
              </View>
            </View>

            {/* Next stops preview */}
            {stops && stops.filter(s => s.status === "pending").length > 1 && (
              <View style={styles.nextStopsSection}>
                <Text style={styles.nextStopsTitle}>Next Stops</Text>
                {stops
                  .filter(s => s.status === "pending")
                  .slice(1, 4)
                  .map((stop, index) => (
                    <View key={stop._id}>
                      {/* Distance connector between stops */}
                      <View style={styles.legConnector}>
                        <View style={styles.legLine} />
                        <View style={styles.legDistancePill}>
                          <Navigation size={10} color="#00FFA3" strokeWidth={2.5} style={{ transform: [{ rotate: '135deg' }] }} />
                          <Text style={styles.legDistanceText}>
                            {legDistances.has(stop._id) ? formatDistance(legDistances.get(stop._id)!) : "—"}
                          </Text>
                        </View>
                        <View style={styles.legLine} />
                      </View>

                      {/* Stop card */}
                      <View style={styles.nextStopCard}>
                        <View style={styles.nextStopCardBackground} />
                        <View style={[styles.nextStopNumber, {
                          borderColor: stop.color || "#00D9FF",
                          backgroundColor: `${stop.color || "#00D9FF"}15`,
                        }]}>
                          <Text style={[styles.nextStopNumberText, {
                            color: stop.color || "#00D9FF",
                          }]}>
                            {stop.stopNumber || index + 2}
                          </Text>
                        </View>
                        <View style={styles.nextStopInfo}>
                          <Text style={styles.nextStopAddress} numberOfLines={1}>
                            {stop.address}
                          </Text>
                          {etaMap.has(stop._id) && (
                            <Text style={styles.nextStopETA}>
                              ETA {formatETATime(etaMap.get(stop._id)!)} • {formatETA(etaMap.get(stop._id)!)}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
              </View>
            )}

            <View style={styles.bottomPadding} />
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0B14",
  },
  safeArea: {
    flex: 1,
  },
  mapContainer: {
    height: "35%",
    position: "relative",
  },
  undoButtonFloating: {
    position: "absolute",
    top: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(26, 28, 40, 0.95)",
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255, 184, 0, 0.4)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  undoButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFB800",
    letterSpacing: 0.5,
  },
  bottomSheet: {
    flex: 1,
  },
  currentStopCard: {
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 24,
    padding: 20,
    position: "relative",
    overflow: "hidden",
  },
  glassCardBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(26, 28, 40, 0.92)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 24,
  },
  stopHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    marginBottom: 16,
  },
  stopNumberBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  stopNumber: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -1,
  },
  stopHeaderText: {
    flex: 1,
    justifyContent: "center",
    paddingTop: 4,
  },
  stopAddress: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  metadataRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    marginBottom: 16,
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "rgba(0, 255, 163, 0.15)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 163, 0.25)",
  },
  distanceBadgeText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#00FFA3",
    letterSpacing: 0.2,
  },
  packageBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "rgba(167, 139, 250, 0.18)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(167, 139, 250, 0.25)",
  },
  packageBadgeText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#A78BFA",
    letterSpacing: 0.2,
  },
  notesBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "rgba(255, 184, 0, 0.18)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 184, 0, 0.25)",
  },
  notesBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFB800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  notesPulse: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#FFB800",
  },
  etaBadgePrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(0, 217, 255, 0.15)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 217, 255, 0.3)",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  etaTimePrimary: {
    fontSize: 15,
    fontWeight: "900",
    color: "#00D9FF",
    letterSpacing: -0.3,
  },
  etaDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0, 217, 255, 0.5)",
  },
  etaRelativePrimary: {
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.85)",
    letterSpacing: 0.2,
  },
  notesContainer: {
    backgroundColor: "rgba(40, 38, 30, 0.9)",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#FFB800",
    borderWidth: 1,
    borderColor: "rgba(255, 184, 0, 0.15)",
  },
  notesText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    lineHeight: 20,
    fontWeight: "500",
  },
  navigationSection: {
    marginBottom: 12,
  },
  statusButtonsSection: {
    marginTop: 0,
  },
  statusButtons: {
    flexDirection: "row",
    gap: 12,
  },
  statusButton: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  deliveredButton: {},
  failedButton: {},
  statusButtonGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  statusButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  nextStopsSection: {
    marginHorizontal: 20,
    marginTop: 24,
  },
  nextStopsTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  legConnector: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  legLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(0, 255, 163, 0.2)",
  },
  legDistancePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "rgba(0, 255, 163, 0.08)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 163, 0.15)",
  },
  legDistanceText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#00FFA3",
    letterSpacing: 0.3,
  },
  nextStopCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 4,
    borderRadius: 16,
    position: "relative",
    overflow: "hidden",
  },
  nextStopCardBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(26, 28, 40, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 16,
  },
  nextStopNumber: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  nextStopNumberText: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  nextStopInfo: {
    flex: 1,
  },
  nextStopAddress: {
    fontSize: 15,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.85)",
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  nextStopETA: {
    fontSize: 13,
    fontWeight: "700",
    color: "#00D9FF",
    letterSpacing: 0.2,
  },
  bottomPadding: {
    height: 30,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  emptyText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.5)",
    textAlign: "center",
    marginBottom: 40,
    lineHeight: 24,
  },
  emptyButton: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  emptyButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 36,
  },
  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  completionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  completionTitle: {
    fontSize: 40,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 24,
    letterSpacing: -1,
    textAlign: "center",
  },
  completionStats: {
    marginBottom: 40,
    alignItems: "center",
  },
  completionStat: {
    fontSize: 20,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.7)",
    marginBottom: 8,
    textAlign: "center",
  },
  completionButton: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 16,
    shadowColor: "#00FFA3",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  completionButtonGradient: {
    paddingVertical: 20,
    paddingHorizontal: 48,
  },
  completionButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  secondaryButton: {
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  secondaryButtonText: {
    color: "#00D9FF",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
});
