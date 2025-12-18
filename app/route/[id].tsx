import { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Platform,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { RouteMap } from "@/components/RouteMap";
import { ContinuousAddStopDrawer } from "@/components/ContinuousAddStopDrawer";
import {
  ArrowLeft,
  Settings,
  Trash2,
  X,
  Save,
} from "lucide-react-native";
import * as Location from "expo-location";

export default function RouteDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const route = useQuery(api.routes.get, { id: id as Id<"routes"> });
  const stops = useQuery(api.stops.list, { routeId: id as Id<"routes"> });
  const allRoutes = useQuery(api.routes.list);
  const removeRoute = useMutation(api.routes.remove);
  const removeStop = useMutation(api.stops.remove);
  const updateStop = useMutation(api.stops.update);
  const startRoute = useMutation(api.routes.startRoute);
  const copyStopsFromRoute = useMutation(api.routes.copyStopsFromRoute);
  const optimizeRoute = useAction(api.optimization.optimizeRoute);

  const [showSettings, setShowSettings] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // User location for centering map when no stops
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [showEditStop, setShowEditStop] = useState(false);
  const [showCopyFrom, setShowCopyFrom] = useState(false);
  const [selectedStopId, setSelectedStopId] = useState<Id<"stops"> | null>(
    null
  );
  const [editPackageCount, setEditPackageCount] = useState("1");
  const [editNotes, setEditNotes] = useState("");
  const [editType, setEditType] = useState<"delivery" | "pickup">("delivery");

  const selectedStop = useMemo(() => {
    if (!selectedStopId || !stops) return null;
    return stops.find((s) => s._id === selectedStopId);
  }, [selectedStopId, stops]);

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

  const handleDeleteRoute = () => {
    Alert.alert(
      "Delete Route",
      "Are you sure you want to delete this entire route? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await removeRoute({ id: id as Id<"routes"> });
              router.back();
            } catch (error) {
              console.error("Error deleting route:", error);
              Alert.alert("Error", "Failed to delete route");
            }
          },
        },
      ]
    );
  };

  const handleStopPress = (stopId: Id<"stops">) => {
    const stop = stops?.find((s) => s._id === stopId);
    if (!stop) return;

    setSelectedStopId(stopId);
    setEditPackageCount(stop.packageCount.toString());
    setEditNotes(stop.notes || "");
    setEditType(stop.type);
    setShowEditStop(true);
  };

  const handleSaveStopEdit = async () => {
    if (!selectedStopId) return;

    const packageCount = parseInt(editPackageCount, 10);
    if (isNaN(packageCount) || packageCount < 1) {
      Alert.alert("Error", "Package count must be at least 1");
      return;
    }

    try {
      await updateStop({
        id: selectedStopId,
        packageCount,
        notes: editNotes.trim() || undefined,
        type: editType,
      });
      setShowEditStop(false);
    } catch (error) {
      console.error("Error updating stop:", error);
      Alert.alert("Error", "Failed to update stop");
    }
  };

  const handleDeleteStop = async (stopId: Id<"stops">) => {
    try {
      await removeStop({ id: stopId });
    } catch (error) {
      console.error("Error deleting stop:", error);
      Alert.alert("Error", "Failed to delete stop");
    }
  };

  const handleStopAdded = () => {
    // Drawer will re-focus search for continuous adding
  };

  const handleOptimizeRoute = async () => {
    if (!route || isOptimizing) return;

    try {
      setIsOptimizing(true);
      await optimizeRoute({ routeId: route._id });
      Alert.alert("Success", "Route has been optimized!");
    } catch (error) {
      console.error("Error optimizing route:", error);
      Alert.alert("Error", "Failed to optimize route");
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
      Alert.alert("Error", "Failed to start route");
    }
  };

  const handleCopyStops = async (sourceRouteId: Id<"routes">) => {
    try {
      const count = await copyStopsFromRoute({
        targetRouteId: id as Id<"routes">,
        sourceRouteId,
      });
      setShowCopyFrom(false);
      Alert.alert("Success", `Copied ${count} stops from past route`);
    } catch (error) {
      console.error("Error copying stops:", error);
      Alert.alert("Error", "Failed to copy stops from route");
    }
  };

  // Filter routes that can be copied from (exclude current route)
  const pastRoutes = useMemo(() => {
    if (!allRoutes || !route) return [];
    return allRoutes.filter((r) => r._id !== route._id);
  }, [allRoutes, route]);

  if (!route || !stops) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading route...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: route.name,
          headerStyle: {
            backgroundColor: "#1E293B",
          },
          headerShadowVisible: false,
          headerTintColor: "#F9FAFB",
          headerTitleStyle: {
            fontWeight: "600",
            color: "#F9FAFB",
          },
          contentStyle: {
            backgroundColor: "#0F172A",
          },
          headerLeft: () => (
            <TouchableOpacity onPress={handleBack} style={styles.headerButton}>
              <ArrowLeft size={24} color="#F9FAFB" />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={() => setShowSettings(true)}
              style={styles.headerButton}
            >
              <Settings size={24} color="#F9FAFB" />
            </TouchableOpacity>
          ),
        }}
      />

      {/* Full-screen Map */}
      <View style={styles.mapContainer}>
        <RouteMap stops={stops} polyline={route.polyline} onStopPress={handleStopPress} userLocation={userLocation} />
      </View>

      {/* Continuous Add Stop Drawer */}
      <ContinuousAddStopDrawer
        routeId={id as Id<"routes">}
        stops={stops}
        routeStatus={route?.status}
        onStopAdded={handleStopAdded}
        onEditStop={handleStopPress}
        onOptimizeRoute={handleOptimizeRoute}
        onStartRoute={handleStartRoute}
        isOptimizing={isOptimizing}
      />

      {/* Settings Modal */}
      <Modal
        visible={showSettings}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSettings(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Route Settings</Text>
              <TouchableOpacity onPress={() => setShowSettings(false)}>
                <X size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <View style={styles.settingsContent}>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Route Name</Text>
                <Text style={styles.settingValue}>{route.name}</Text>
              </View>

              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Status</Text>
                <Text style={styles.settingValue}>{route.status}</Text>
              </View>

              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Total Stops</Text>
                <Text style={styles.settingValue}>{stops.length}</Text>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={handleDeleteRoute}
                activeOpacity={0.7}
              >
                <Trash2 size={20} color="#FFFFFF" />
                <Text style={styles.deleteButtonText}>Delete Route</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Stop Modal */}
      <Modal
        visible={showEditStop}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditStop(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Stop</Text>
              <TouchableOpacity onPress={() => setShowEditStop(false)}>
                <X size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <View style={styles.editStopContent}>
              {selectedStop && (
                <>
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Address</Text>
                    <Text style={styles.formValue}>{selectedStop.address}</Text>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Type</Text>
                    <View style={styles.typeButtons}>
                      <TouchableOpacity
                        style={[
                          styles.typeButton,
                          editType === "delivery" && styles.typeButtonActive,
                        ]}
                        onPress={() => setEditType("delivery")}
                      >
                        <Text
                          style={[
                            styles.typeButtonText,
                            editType === "delivery" &&
                              styles.typeButtonTextActive,
                          ]}
                        >
                          Delivery
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.typeButton,
                          editType === "pickup" && styles.typeButtonActive,
                        ]}
                        onPress={() => setEditType("pickup")}
                      >
                        <Text
                          style={[
                            styles.typeButtonText,
                            editType === "pickup" && styles.typeButtonTextActive,
                          ]}
                        >
                          Pickup
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Package Count</Text>
                    <TextInput
                      style={styles.formInput}
                      value={editPackageCount}
                      onChangeText={setEditPackageCount}
                      keyboardType="number-pad"
                      placeholder="1"
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Notes (Optional)</Text>
                    <TextInput
                      style={[styles.formInput, styles.formInputMultiline]}
                      value={editNotes}
                      onChangeText={setEditNotes}
                      placeholder="Add delivery notes..."
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSaveStopEdit}
                    activeOpacity={0.7}
                  >
                    <Save size={20} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>Save Changes</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Copy from Past Route Modal */}
      <Modal
        visible={showCopyFrom}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCopyFrom(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Copy from Past Route</Text>
              <TouchableOpacity onPress={() => setShowCopyFrom(false)}>
                <X size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.routeList}>
              {pastRoutes.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No past routes found</Text>
                </View>
              ) : (
                pastRoutes.map((pastRoute) => (
                  <TouchableOpacity
                    key={pastRoute._id}
                    style={styles.routeListItem}
                    onPress={() => handleCopyStops(pastRoute._id)}
                    activeOpacity={0.7}
                  >
                    <View>
                      <Text style={styles.routeListItemName}>
                        {pastRoute.name}
                      </Text>
                      <Text style={styles.routeListItemDate}>
                        {new Date(pastRoute.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <View style={styles.routeListItemBadge}>
                      <Text style={styles.routeListItemStatus}>
                        {pastRoute.status}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0F172A",
  },
  loadingText: {
    fontSize: 16,
    color: "#9CA3AF",
  },
  headerButton: {
    padding: 8,
  },
  mapContainer: {
    flex: 1,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#9CA3AF",
    marginBottom: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#374151",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#F9FAFB",
  },
  settingsContent: {
    padding: 20,
  },
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#0F172A",
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#9CA3AF",
  },
  settingValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F9FAFB",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F87171",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 24,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  editStopContent: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#D1D5DB",
    marginBottom: 8,
  },
  formValue: {
    fontSize: 15,
    color: "#9CA3AF",
    padding: 12,
    backgroundColor: "#0F172A",
    borderRadius: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#F9FAFB",
    backgroundColor: "#0F172A",
  },
  formInputMultiline: {
    minHeight: 100,
    paddingTop: 12,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#374151",
    alignItems: "center",
    backgroundColor: "#0F172A",
  },
  typeButtonActive: {
    backgroundColor: "#60A5FA",
    borderColor: "#60A5FA",
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#9CA3AF",
  },
  typeButtonTextActive: {
    color: "#FFFFFF",
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#60A5FA",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  routeList: {
    padding: 20,
    maxHeight: 400,
  },
  routeListItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#0F172A",
    backgroundColor: "#0F172A",
    borderRadius: 8,
    marginBottom: 8,
  },
  routeListItemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F9FAFB",
    marginBottom: 4,
  },
  routeListItemDate: {
    fontSize: 14,
    color: "#6B7280",
  },
  routeListItemBadge: {
    backgroundColor: "#0F172A",
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  routeListItemStatus: {
    fontSize: 12,
    fontWeight: "600",
    color: "#9CA3AF",
    textTransform: "capitalize",
  },
});
