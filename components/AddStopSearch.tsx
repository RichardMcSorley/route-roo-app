import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MapPin, Navigation, X, ScanLine } from "lucide-react-native";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import * as Location from "expo-location";
import { Id } from "@/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AddStopDetailsModal } from "./AddStopDetailsModal";
import { ScreenshotAddressExtractor } from "./ScreenshotAddressExtractor";
import { Theme } from "@/constants/Theme";
import { showToast } from "@/utils/toast";

interface AddStopSearchProps {
  routeId: Id<"routes">;
  onStopAdded: () => void;
  onClose: () => void;
  visible?: boolean;
  routeStatus?: string;
}

export function AddStopSearch({ routeId, onStopAdded, onClose, visible = true, routeStatus }: AddStopSearchProps) {
  const [loading, setLoading] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showScreenshotExtractor, setShowScreenshotExtractor] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<{
    address: string;
    latitude: number;
    longitude: number;
  } | null>(null);
  const addStop = useMutation(api.stops.add);
  const invalidateOptimization = useMutation(api.routes.invalidateOptimization);
  const placesRef = useRef<any>(null);

  // Auto-focus the search input when the modal becomes visible
  useEffect(() => {
    if (visible && placesRef.current) {
      // Small delay to ensure the component is fully mounted
      setTimeout(() => {
        placesRef.current?.focus();
      }, 300);
    }
  }, [visible]);

  const addCurrentLocation = async () => {
    if (Platform.OS === "web") {
      showToast.info("Not Available", "GPS location is only available on mobile devices");
      return;
    }

    try {
      setLoading(true);

      // Request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        showToast.error("Permission Denied", "Location access is required");
        setLoading(false);
        return;
      }

      // Get current position
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = location.coords;

      // Reverse geocode to get address
      const [result] = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (!result) {
        showToast.error("Could not determine address from location");
        setLoading(false);
        return;
      }

      const addressParts = [
        result.streetNumber,
        result.street,
        result.city,
        result.region,
        result.postalCode,
      ].filter(Boolean);

      const address = addressParts.join(", ");

      // Add stop
      await addStop({
        routeId,
        address,
        latitude,
        longitude,
      });

      setLoading(false);
      onStopAdded();
    } catch (error) {
      console.error("Error adding current location:", error);
      showToast.error("Failed to add current location");
      setLoading(false);
    }
  };

  const handlePlaceSelect = async (data: any, details: any) => {
    if (!details || !details.geometry || !details.geometry.location) {
      showToast.error("Could not get location details");
      return;
    }

    const { lat, lng } = details.geometry.location;
    const address = data.description;

    // Show the details modal instead of immediately adding
    setSelectedAddress({
      address,
      latitude: lat,
      longitude: lng,
    });
    setShowDetailsModal(true);
  };

  const handleConfirmDetails = async (details: {
    color: string;
    packageCount: number;
    type: "delivery" | "pickup";
    notes?: string;
  }) => {
    if (!selectedAddress) return;

    try {
      setLoading(true);

      await addStop({
        routeId,
        address: selectedAddress.address,
        latitude: selectedAddress.latitude,
        longitude: selectedAddress.longitude,
        type: details.type,
        packageCount: details.packageCount,
        notes: details.notes,
        color: details.color,
      });

      // Invalidate optimization if route was optimized
      if (routeStatus === "optimized") {
        await invalidateOptimization({ id: routeId });
        showToast.info("Route needs re-optimization", "Stop added after optimization");
      }

      // Clear the autocomplete input
      if (placesRef.current) {
        placesRef.current.setAddressText("");
      }

      setLoading(false);
      setShowDetailsModal(false);
      setSelectedAddress(null);

      // Notify parent that stop was added
      onStopAdded();

      // DON'T close the search modal - keep it open for the next stop
      // The search modal will remain visible and ready for the next address
    } catch (error) {
      console.error("Error adding address:", error);
      showToast.error("Failed to add address");
      setLoading(false);
    }
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    // Don't clear selectedAddress in case they want to reopen
  };

  const handleScreenshotAddressesSelect = async (addresses: Array<{
    address: string;
    latitude: number;
    longitude: number;
  }>) => {
    setShowScreenshotExtractor(false);

    if (addresses.length === 0) return;

    // If only one address, show details modal
    if (addresses.length === 1) {
      setSelectedAddress(addresses[0]);
      setShowDetailsModal(true);
      return;
    }

    // Multiple addresses - add them all directly
    setLoading(true);
    try {
      for (const addressData of addresses) {
        await addStop({
          routeId,
          address: addressData.address,
          latitude: addressData.latitude,
          longitude: addressData.longitude,
        });
      }

      if (routeStatus === "optimized") {
        await invalidateOptimization({ id: routeId });
        showToast.info("Route needs re-optimization", "Stops added after optimization");
      }

      showToast.success(
        `Added ${addresses.length} stops`,
        "Stops added from screenshot"
      );
      onStopAdded();
    } catch (error) {
      console.error("Error adding stops from screenshot:", error);
      showToast.error("Failed to add stops");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    console.log("Close button pressed");
    onClose();
  };

  return (
    <>
      <Modal
        visible={visible && !showDetailsModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={styles.container} edges={["top"]}>
          {/* Drag indicator */}
          <View style={styles.dragIndicatorContainer}>
            <View style={styles.dragIndicator} />
          </View>

          {/* Header with close button */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Add a new stop</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              activeOpacity={0.7}
            >
              <X size={24} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {Platform.OS === "web" ? (
            <View style={styles.webNotice}>
              <MapPin size={20} color={Theme.colors.text.muted} />
              <Text style={styles.webNoticeText}>
                Address search is only available on mobile devices
              </Text>
            </View>
          ) : (
            <View style={styles.searchContainer}>
              <GooglePlacesAutocomplete
                ref={placesRef}
                placeholder="Type to add a stop"
                fetchDetails={true}
                onPress={handlePlaceSelect}
                query={{
                  key: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
                  language: "en",
                  components: "country:us",
                }}
                styles={{
                  container: {
                    flex: 0,
                  },
                  textInputContainer: styles.autocompleteContainer,
                  textInput: styles.autocompleteInput,
                  listView: styles.autocompleteList,
                  row: styles.autocompleteRow,
                  description: styles.autocompleteDescription,
                  poweredContainer: {
                    display: "none",
                  },
                }}
                enablePoweredByContainer={false}
                textInputProps={{
                  placeholderTextColor: Theme.colors.text.muted,
                  editable: !loading,
                  autoFocus: true,
                }}
                debounce={300}
              />
              {loading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="small" color={Theme.colors.accent.cyan} />
                </View>
              )}
            </View>
          )}

          <View style={styles.bottomActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {}}
              activeOpacity={0.7}
            >
              <MapPin size={20} color={Theme.colors.accent.cyan} />
              <Text style={styles.actionButtonText}>Map</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowScreenshotExtractor(true)}
              activeOpacity={0.7}
            >
              <ScanLine size={20} color={Theme.colors.accent.cyan} />
              <Text style={styles.actionButtonText}>Scan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={addCurrentLocation}
              disabled={loading}
              activeOpacity={0.7}
            >
              <Navigation size={20} color={Theme.colors.accent.cyan} />
              <Text style={styles.actionButtonText}>Voice</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Stop Details Modal */}
      {showDetailsModal && selectedAddress && (
        <AddStopDetailsModal
          visible={showDetailsModal}
          address={selectedAddress.address}
          onConfirm={handleConfirmDetails}
          onClose={handleCloseDetailsModal}
          isLoading={loading}
        />
      )}

      {/* Screenshot Address Extractor */}
      <ScreenshotAddressExtractor
        visible={showScreenshotExtractor}
        onClose={() => setShowScreenshotExtractor(false)}
        onAddressesSelect={handleScreenshotAddressesSelect}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  dragIndicatorContainer: {
    alignItems: "center",
    paddingTop: Theme.spacing.sm,
    paddingBottom: Theme.spacing.xs,
  },
  dragIndicator: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: Theme.colors.border.emphasis,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.sm,
    paddingBottom: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
  },
  headerTitle: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.secondary,
    fontWeight: Theme.typography.fontWeight.medium,
  },
  closeButton: {
    padding: Theme.spacing.xs,
  },
  searchContainer: {
    position: "relative",
    paddingHorizontal: Theme.spacing.lg,
    flex: 1,
  },
  autocompleteContainer: {
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    paddingHorizontal: 4,
  },
  autocompleteInput: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
    backgroundColor: "transparent",
    height: 44,
  },
  autocompleteList: {
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.lg,
    marginTop: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  autocompleteRow: {
    backgroundColor: Theme.colors.background.secondary,
    padding: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.background.primary,
  },
  autocompleteDescription: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
  },
  loadingOverlay: {
    position: "absolute",
    right: Theme.spacing.lg,
    top: 12,
  },
  webNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    marginHorizontal: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  webNoticeText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.muted,
  },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border.subtle,
    backgroundColor: Theme.colors.background.secondary,
  },
  actionButton: {
    alignItems: "center",
    gap: Theme.spacing.xs,
  },
  actionButtonText: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.accent.cyan,
    fontWeight: Theme.typography.fontWeight.medium,
  },
});
