import { useState } from "react";
import { TouchableOpacity, Text, ActivityIndicator, Alert, StyleSheet, Platform } from "react-native";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import * as Location from "expo-location";
import { showToast } from "@/utils/toast";

interface OptimizeRouteButtonProps {
  routeId: Id<"routes">;
  stopCount: number;
  onOptimized: () => void;
}

export function OptimizeRouteButton({
  routeId,
  stopCount,
  onOptimized,
}: OptimizeRouteButtonProps) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const optimizeRoute = useAction(api.optimizationTSP.optimizeRoute);

  const handleOptimize = async () => {
    if (stopCount < 2) {
      Alert.alert("Not enough stops", "Add at least 2 stops to optimize the route.");
      return;
    }

    setIsOptimizing(true);
    try {
      // Get current location
      let currentLocation = null;

      if (Platform.OS !== "web") {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          try {
            const location = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            currentLocation = {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            };
          } catch (locationError) {
            console.error("Error getting location:", locationError);
            showToast.info("Using first stop as starting point", "Could not get current location");
          }
        } else {
          showToast.info("Using first stop as starting point", "Location permission not granted");
        }
      }

      await optimizeRoute({
        routeId,
        currentLocation,
      });
      onOptimized();
    } catch (error: any) {
      console.error("Optimization error:", error);
      Alert.alert(
        "Optimization Failed",
        error.message || "Unable to optimize route. Please try again."
      );
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, isOptimizing && styles.buttonDisabled]}
      onPress={handleOptimize}
      disabled={isOptimizing}
    >
      {isOptimizing ? (
        <>
          <ActivityIndicator color="#FFFFFF" style={styles.spinner} />
          <Text style={styles.buttonText}>Optimizing...</Text>
        </>
      ) : (
        <Text style={styles.buttonText}>Optimize Route</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#3B82F6",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  spinner: {
    marginRight: 8,
  },
});
