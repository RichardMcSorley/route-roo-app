import { useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { RouteMap } from "@/components/RouteMap";
import { ContinuousAddStopDrawer, ContinuousAddStopDrawerRef } from "@/components/ContinuousAddStopDrawer";
import { AddStopDetailsModal } from "@/components/AddStopDetailsModal";
import {
  ArrowLeft,
  MapPin,
  X,
  Copy,
} from "lucide-react-native";
import { Theme } from "@/constants/Theme";
import { Id } from "@/convex/_generated/dataModel";
import { showToast } from "@/utils/toast";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import * as Location from "expo-location";
import { useSubscription } from "@/hooks/useSubscription";

// Free tier limit (must match ContinuousAddStopDrawer)
const FREE_TIER_STOP_LIMIT = 3;

export default function RouteBuilderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const route = useQuery(api.routes.get, { id: id as Id<"routes"> });
  const stops = useQuery(api.stops.list, { routeId: id as Id<"routes"> });
  const allRoutes = useQuery(api.routes.list);
  const removeStop = useMutation(api.stops.remove);
  const updateStop = useMutation(api.stops.update);
  const invalidateOptimization = useMutation(api.routes.invalidateOptimization);
  const startRoute = useMutation(api.routes.startRoute);
  const copyStopsFromRoute = useMutation(api.routes.copyStopsFromRoute);
  const optimizeRoute = useAction(api.optimization.optimizeRoute);

  // Subscription check
  const { isPro, showPaywall } = useSubscription();

  const drawerRef = useRef<ContinuousAddStopDrawerRef>(null);

  // User location for centering map when no stops
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [showEditStop, setShowEditStop] = useState(false);
  const [showChangeAddress, setShowChangeAddress] = useState(false);
  const [showCopyFrom, setShowCopyFrom] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [editingStop, setEditingStop] = useState<{
    id: Id<"stops">;
    address: string;
    color?: string;
    packageCount?: number;
    type?: "delivery" | "pickup";
    notes?: string;
  } | null>(null);
  const [changingAddressLoading, setChangingAddressLoading] = useState(false);
  const changeAddressPlacesRef = useRef<any>(null);

  // Filter routes that can be copied from (exclude current route, only include routes with stops)
  const pastRoutes = useMemo(() => {
    if (!allRoutes || !route) return [];
    return allRoutes.filter((r) => r._id !== route._id);
  }, [allRoutes, route]);

  // Fetch user location on mount
  useEffect(() => {
    let isMounted = true;

    const fetchLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.log("Location permission denied");
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (isMounted) {
          setUserLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
        }
      } catch (error) {
        console.error("Error fetching location:", error);
      }
    };

    fetchLocation();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleOptimizeRoute = async () => {
    if (!route || isOptimizing) return;

    try {
      setIsOptimizing(true);
      await optimizeRoute({ routeId: route._id });
      showToast.success("Route optimized!");
    } catch (error) {
      console.error("Error optimizing route:", error);
      showToast.error("Failed to optimize route");
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleStartRoute = async () => {
    if (!route) return;

    try {
      await startRoute({ id: route._id });
      router.push("/(tabs)/active-route");
    } catch (error) {
      console.error("Error starting route:", error);
      showToast.error("Failed to start route");
    }
  };

  const handleEditStop = (stopId: Id<"stops">) => {
    const stop = stops?.find((s) => s._id === stopId);
    if (stop) {
      setEditingStop({
        id: stopId,
        address: stop.address,
        color: stop.color,
        packageCount: stop.packageCount,
        type: stop.type,
        notes: stop.notes,
      });
      setShowEditStop(true);
    }
  };

  const handleDeleteStop = (stopId: Id<"stops">) => {
    Alert.alert(
      "Delete Stop",
      "Are you sure you want to delete this stop?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await removeStop({ id: stopId });

              // Invalidate optimization if route was optimized
              if (route?.status === "optimized") {
                await invalidateOptimization({ id: id as Id<"routes"> });
                showToast.info("Route needs re-optimization", "Stop removed after optimization");
              } else {
                showToast.success("Stop deleted");
              }
            } catch (error) {
              console.error("Error deleting stop:", error);
              showToast.error("Failed to delete stop");
            }
          },
        },
      ]
    );
  };

  const handleSkipOptimization = async () => {
    if (!route) return;

    try {
      await startRoute({ id: route._id });
      router.push("/(tabs)/active-route");
    } catch (error) {
      console.error("Error starting route:", error);
      showToast.error("Failed to start route");
    }
  };

  const handleCopyStops = () => {
    setShowCopyFrom(true);
  };

  const handleCopyFromRoute = async (sourceRouteId: Id<"routes">) => {
    // Check stop limit for free users
    if (!isPro && stops) {
      const currentStopCount = stops.length;
      if (currentStopCount >= FREE_TIER_STOP_LIMIT) {
        showToast.info(
          "Upgrade to Pro",
          `Free plan is limited to ${FREE_TIER_STOP_LIMIT} stops`
        );
        setShowCopyFrom(false);
        showPaywall();
        return;
      }
    }

    try {
      setIsCopying(true);
      const remainingSlots = isPro ? undefined : FREE_TIER_STOP_LIMIT - (stops?.length || 0);
      const count = await copyStopsFromRoute({
        targetRouteId: id as Id<"routes">,
        sourceRouteId,
        maxStops: remainingSlots,
      });
      setShowCopyFrom(false);
      if (!isPro && remainingSlots && count === remainingSlots) {
        showToast.info(`Copied ${count} stops (limit reached)`, "Upgrade for unlimited stops");
      } else {
        showToast.success(`Copied ${count} stops`, "Stops added to your route");
      }
    } catch (error) {
      console.error("Error copying stops:", error);
      showToast.error("Failed to copy stops");
    } finally {
      setIsCopying(false);
    }
  };

  const handleRemoveAllStops = () => {
    if (!stops || stops.length === 0) return;

    Alert.alert(
      "Remove All Stops",
      `Are you sure you want to remove all ${stops.length} stops from this route?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove All",
          style: "destructive",
          onPress: async () => {
            try {
              for (const stop of stops) {
                await removeStop({ id: stop._id });
              }
              showToast.success("All stops removed");
            } catch (error) {
              console.error("Error removing stops:", error);
              showToast.error("Failed to remove all stops");
            }
          },
        },
      ]
    );
  };

  const handleSaveEdit = async (details: {
    color: string;
    packageCount: number;
    type: "delivery" | "pickup";
    notes?: string;
  }) => {
    if (!editingStop) return;

    try {
      await updateStop({
        id: editingStop.id,
        packageCount: details.packageCount,
        notes: details.notes,
        type: details.type,
        color: details.color,
      });
      setShowEditStop(false);
      setEditingStop(null);
      showToast.success("Stop updated");
    } catch (error) {
      console.error("Error updating stop:", error);
      showToast.error("Failed to update stop");
    }
  };

  const handleChangeAddress = () => {
    setShowEditStop(false);
    setShowChangeAddress(true);
  };

  const handleNewAddressSelected = async (data: any, details: any) => {
    if (!editingStop) return;
    if (!details || !details.geometry || !details.geometry.location) {
      showToast.error("Could not get location details");
      return;
    }

    try {
      setChangingAddressLoading(true);

      const { lat, lng } = details.geometry.location;
      const address = data.description;

      await updateStop({
        id: editingStop.id,
        address,
        latitude: lat,
        longitude: lng,
      });

      // Invalidate optimization if route was optimized
      if (route?.status === "optimized") {
        await invalidateOptimization({ id: id as Id<"routes"> });
        showToast.info("Route needs re-optimization", "Address changed after optimization");
      } else {
        showToast.success("Address updated");
      }

      // Update the editing stop state with new address
      setEditingStop({
        ...editingStop,
        address,
      });

      // Close change address modal and reopen edit modal
      setShowChangeAddress(false);
      setChangingAddressLoading(false);
      setShowEditStop(true);

      // Clear the autocomplete input
      if (changeAddressPlacesRef.current) {
        changeAddressPlacesRef.current.setAddressText("");
      }
    } catch (error) {
      console.error("Error updating address:", error);
      showToast.error("Failed to update address");
      setChangingAddressLoading(false);
    }
  };

  if (!route || !stops) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading route...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Map - Full screen */}
      <View style={styles.mapContainer}>
        <RouteMap
          stops={stops ?? []}
          polyline={route.polyline}
          onStopPress={(stop) => {
            handleEditStop(stop._id);
          }}
          onMapPress={() => {
            drawerRef.current?.dismissSearch();
          }}
          userLocation={userLocation}
        />
      </View>

      {/* Floating Back Button */}
      <SafeAreaView edges={["top"]} style={styles.fabContainer} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.fabBack}
          onPress={handleBack}
          activeOpacity={0.8}
        >
          <ArrowLeft size={22} color={Theme.colors.text.primary} />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Continuous Add Stop Drawer */}
      <ContinuousAddStopDrawer
        ref={drawerRef}
        routeId={id as Id<"routes">}
        stops={stops}
        routeStatus={route?.status}
        onStopAdded={() => {
          // Drawer handles continuous adding
        }}
        onEditStop={handleEditStop}
        onOptimizeRoute={handleOptimizeRoute}
        onStartRoute={handleStartRoute}
        onSkipOptimization={handleSkipOptimization}
        onCopyStops={handleCopyStops}
        onRemoveAllStops={handleRemoveAllStops}
        isOptimizing={isOptimizing}
      />

      {/* Edit Stop Modal */}
      {showEditStop && editingStop && (
        <AddStopDetailsModal
          visible={showEditStop}
          address={editingStop.address}
          onConfirm={handleSaveEdit}
          onClose={() => {
            setShowEditStop(false);
            setEditingStop(null);
          }}
          isLoading={false}
          initialValues={{
            color: editingStop.color,
            packageCount: editingStop.packageCount,
            type: editingStop.type,
            notes: editingStop.notes,
          }}
          onChangeAddress={handleChangeAddress}
          onRemoveStop={() => {
            setShowEditStop(false);
            setEditingStop(null);
            handleDeleteStop(editingStop.id);
          }}
        />
      )}

      {/* Change Address Search Modal */}
      <Modal
        visible={showChangeAddress}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => {
          setShowChangeAddress(false);
          setShowEditStop(true);
        }}
      >
        <SafeAreaView style={styles.changeAddressContainer} edges={["top"]}>
          <View style={styles.dragIndicatorContainer}>
            <View style={styles.dragIndicator} />
          </View>

          <View style={styles.changeAddressHeader}>
            <Text style={styles.changeAddressTitle}>Change address</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => {
                setShowChangeAddress(false);
                setShowEditStop(true);
              }}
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
                ref={changeAddressPlacesRef}
                placeholder="Type new address"
                fetchDetails={true}
                onPress={handleNewAddressSelected}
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
                  editable: !changingAddressLoading,
                  autoFocus: true,
                }}
                debounce={300}
              />
              {changingAddressLoading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="small" color={Theme.colors.accent.cyan} />
                </View>
              )}
            </View>
          )}
        </SafeAreaView>
      </Modal>

      {/* Copy from Past Route Modal */}
      <Modal
        visible={showCopyFrom}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCopyFrom(false)}
      >
        <View style={styles.copyModalOverlay}>
          <View style={styles.copyModalContent}>
            <View style={styles.copyModalHeader}>
              <Text style={styles.copyModalTitle}>Copy stops from route</Text>
              <TouchableOpacity
                onPress={() => setShowCopyFrom(false)}
                style={styles.copyModalClose}
                activeOpacity={0.7}
              >
                <X size={24} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.routeList} showsVerticalScrollIndicator={false}>
              {pastRoutes.length === 0 ? (
                <View style={styles.emptyRoutes}>
                  <Copy size={32} color={Theme.colors.text.muted} />
                  <Text style={styles.emptyRoutesTitle}>No other routes</Text>
                  <Text style={styles.emptyRoutesText}>
                    Create more routes to copy stops between them
                  </Text>
                </View>
              ) : (
                pastRoutes.map((pastRoute) => (
                  <TouchableOpacity
                    key={pastRoute._id}
                    style={styles.routeListItem}
                    onPress={() => handleCopyFromRoute(pastRoute._id)}
                    activeOpacity={0.7}
                    disabled={isCopying}
                  >
                    <View style={styles.routeListItemInfo}>
                      <Text style={styles.routeListItemName}>
                        {pastRoute.name}
                      </Text>
                      <Text style={styles.routeListItemDate}>
                        {new Date(pastRoute.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <View style={[
                      styles.routeStatusBadge,
                      pastRoute.status === "completed" && styles.routeStatusCompleted,
                      pastRoute.status === "active" && styles.routeStatusActive,
                    ]}>
                      <Text style={styles.routeStatusText}>
                        {pastRoute.status}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            {isCopying && (
              <View style={styles.copyingOverlay}>
                <ActivityIndicator size="large" color={Theme.colors.accent.cyan} />
                <Text style={styles.copyingText}>Copying stops...</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.secondary,
  },
  mapContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  fabContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  fabBack: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.background.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Theme.spacing.lg,
    marginTop: Theme.spacing.sm,
    ...Theme.shadows.medium,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  changeAddressContainer: {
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
  changeAddressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.sm,
    paddingBottom: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
  },
  changeAddressTitle: {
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
  // Copy Modal styles
  copyModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "flex-end",
  },
  copyModalContent: {
    backgroundColor: Theme.colors.background.primary,
    borderTopLeftRadius: Theme.borderRadius.xl,
    borderTopRightRadius: Theme.borderRadius.xl,
    maxHeight: "70%",
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
  },
  copyModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  copyModalTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
  copyModalClose: {
    padding: Theme.spacing.xs,
  },
  routeList: {
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.md,
  },
  routeListItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.lg,
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.lg,
    marginBottom: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  routeListItemInfo: {
    flex: 1,
  },
  routeListItemName: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  routeListItemDate: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.muted,
  },
  routeStatusBadge: {
    paddingVertical: 4,
    paddingHorizontal: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.sm,
    backgroundColor: Theme.colors.background.tertiary,
  },
  routeStatusCompleted: {
    backgroundColor: Theme.colors.status.success + "20",
  },
  routeStatusActive: {
    backgroundColor: Theme.colors.accent.cyan + "20",
  },
  routeStatusText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.secondary,
    textTransform: "capitalize",
  },
  emptyRoutes: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing["3xl"],
    paddingHorizontal: Theme.spacing.xl,
  },
  emptyRoutesTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.xs,
  },
  emptyRoutesText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.muted,
    textAlign: "center",
  },
  copyingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: Theme.borderRadius.xl,
    borderTopRightRadius: Theme.borderRadius.xl,
  },
  copyingText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.md,
  },
});
