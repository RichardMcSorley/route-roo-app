import { useRef, useMemo, useEffect } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { MapPin } from "lucide-react-native";
import { Id } from "@/convex/_generated/dataModel";

// Conditionally import react-native-maps only on native platforms
let MapView: any;
let Marker: any;
let Polyline: any;
let PROVIDER_GOOGLE: any;
let decode: any;

if (Platform.OS !== "web") {
  const maps = require("react-native-maps");
  MapView = maps.default;
  Marker = maps.Marker;
  Polyline = maps.Polyline;
  PROVIDER_GOOGLE = maps.PROVIDER_GOOGLE;

  const polylineLib = require("@mapbox/polyline");
  decode = polylineLib.decode;
}

interface RouteMapProps {
  stops: Array<{
    _id: Id<"stops">;
    latitude: number;
    longitude: number;
    address: string;
    stopNumber?: number;
    color?: string;
  }>;
  polyline?: string;
  onStopPress: (stop: any) => void;
  onMapPress?: () => void;
  userLocation?: { latitude: number; longitude: number } | null;
}

export function RouteMap({ stops, polyline, onStopPress, onMapPress, userLocation }: RouteMapProps) {
  const mapRef = useRef<any>(null);

  // Decode polyline if available
  const polylineCoordinates = useMemo(() => {
    if (!polyline) return [];

    try {
      const decoded = decode(polyline);
      return decoded.map(([latitude, longitude]) => ({ latitude, longitude }));
    } catch (error) {
      console.error("Error decoding polyline:", error);
      return [];
    }
  }, [polyline]);

  // Calculate map region to show all stops
  const region = useMemo(() => {
    if (stops.length === 0) {
      // Default to user's location if available, otherwise San Francisco
      return {
        latitude: userLocation?.latitude ?? 37.78825,
        longitude: userLocation?.longitude ?? -122.4324,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }

    const lats = stops.map((s) => s.latitude);
    const lngs = stops.map((s) => s.longitude);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latDelta = (maxLat - minLat) * 1.5 || 0.05; // Add padding
    const lngDelta = (maxLng - minLng) * 1.5 || 0.05;

    return {
      latitude: (maxLat + minLat) / 2,
      longitude: (maxLng + minLng) / 2,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  }, [stops, userLocation]);

  // Animate map to fit all stops when they change, or to user location when no stops
  useEffect(() => {
    if (Platform.OS !== "web" && mapRef.current) {
      // Animate when we have stops, or when we have user location but no stops
      if (stops.length > 0 || (stops.length === 0 && userLocation)) {
        const timer = setTimeout(() => {
          mapRef.current?.animateToRegion(region, 500);
        }, 100);
        return () => clearTimeout(timer);
      }
    }
  }, [stops.length, region, userLocation]);

  // Web fallback - maps don't work well on web
  if (Platform.OS === "web") {
    return (
      <View style={styles.webFallback}>
        <MapPin size={48} color="#9CA3AF" />
        <Text style={styles.webFallbackText}>
          Map view is only available on mobile devices
        </Text>
        <Text style={styles.webFallbackSubtext}>
          {stops.length} {stops.length === 1 ? "stop" : "stops"} added
        </Text>
      </View>
    );
  }

  // Debug: Log map initialization
  console.log("[RouteMap] Rendering map with", stops.length, "stops");
  console.log("[RouteMap] Region:", region);

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      initialRegion={region}
      showsUserLocation
      showsMyLocationButton
      showsCompass
      showsScale
      onPress={onMapPress}
    >
      {polylineCoordinates.length > 0 && (
        <Polyline
          coordinates={polylineCoordinates}
          strokeColor="#3B82F6"
          strokeWidth={4}
        />
      )}

      {stops.map((stop, index) => {
        const stopColor = stop.color || "#3B82F6"; // Default to blue if no color
        const stopNumber = stop.stopNumber || index + 1; // Use index + 1 if no stopNumber

        return (
          <Marker
            key={stop._id}
            coordinate={{
              latitude: stop.latitude,
              longitude: stop.longitude,
            }}
            onPress={() => onStopPress(stop)}
          >
            <View style={[styles.numberMarker, { backgroundColor: stopColor }]}>
              <Text style={styles.numberText}>{stopNumber}</Text>
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  numberMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  numberText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  defaultMarker: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  webFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  webFallbackText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6B7280",
    marginTop: 16,
    textAlign: "center",
  },
  webFallbackSubtext: {
    fontSize: 14,
    color: "#9CA3AF",
    marginTop: 8,
  },
});
