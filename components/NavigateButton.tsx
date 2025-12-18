import { TouchableOpacity, Text, StyleSheet, Platform, Linking, Alert, View } from "react-native";
import { Navigation } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";

interface NavigateButtonProps {
  latitude: number;
  longitude: number;
  address: string;
  navigationApp?: "apple" | "google" | "waze";
}

export function NavigateButton({ latitude, longitude, address, navigationApp = "google" }: NavigateButtonProps) {
  const handleNavigate = async () => {
    const destination = `${latitude},${longitude}`;
    const encodedAddress = encodeURIComponent(address);

    // Build URL based on user's preferred navigation app
    const getNavigationUrl = (): string => {
      switch (navigationApp) {
        case "apple":
          // Apple Maps URL scheme
          if (Platform.OS === "ios") {
            return `maps://?daddr=${destination}&dirflg=d`;
          }
          // Fallback for non-iOS
          return `https://maps.apple.com/?daddr=${destination}&dirflg=d`;

        case "waze":
          // Waze URL scheme
          return `waze://?ll=${latitude},${longitude}&navigate=yes`;

        case "google":
        default:
          // Google Maps URL schemes
          if (Platform.OS === "ios") {
            return `comgooglemaps://?daddr=${destination}&directionsmode=driving`;
          } else if (Platform.OS === "android") {
            return `google.navigation:q=${destination}`;
          }
          return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
      }
    };

    // Fallback URLs if primary app isn't installed
    const getFallbackUrl = (): string => {
      if (Platform.OS === "ios") {
        return `maps://?daddr=${destination}&dirflg=d`; // Apple Maps
      } else if (Platform.OS === "android") {
        return `google.navigation:q=${destination}`; // Google Maps
      }
      return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    };

    const primaryUrl = getNavigationUrl();
    const fallbackUrl = getFallbackUrl();

    try {
      const supported = await Linking.canOpenURL(primaryUrl);

      if (supported) {
        await Linking.openURL(primaryUrl);
      } else {
        // Try fallback if primary app isn't installed
        const fallbackSupported = await Linking.canOpenURL(fallbackUrl);
        if (fallbackSupported) {
          await Linking.openURL(fallbackUrl);
        } else {
          // Last resort: web Google Maps
          const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
          await Linking.openURL(webUrl);
        }
      }
    } catch (error) {
      console.error("Navigation error:", error);
      Alert.alert("Navigation Error", "Unable to open maps app");
    }
  };

  return (
    <TouchableOpacity style={styles.button} onPress={handleNavigate} activeOpacity={0.85}>
      <LinearGradient
        colors={["#3B82F6", "#2563EB"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.buttonGradient}
      >
        <Navigation size={22} color="#FFFFFF" strokeWidth={2.5} />
        <Text style={styles.buttonText}>Navigate</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
});
