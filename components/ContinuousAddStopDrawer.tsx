import { useState, useRef, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity as RNTouchableOpacity,
  TextInput,
  Keyboard,
  Platform,
  ActivityIndicator,
  Modal,
  Pressable,
} from "react-native";
import { TouchableOpacity } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomSheet, { BottomSheetScrollView, BottomSheetTextInput } from "@gorhom/bottom-sheet";
import {
  Search,
  MapPin,
  X,
  ChevronUp,
  Navigation,
  Package,
  MoreVertical,
  Copy,
  SkipForward,
  Trash2,
  RefreshCw,
  ScanLine,
} from "lucide-react-native";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import { Theme } from "@/constants/Theme";
import { Id } from "@/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AddStopDetailsModal } from "./AddStopDetailsModal";
import { ScreenshotAddressExtractor } from "./ScreenshotAddressExtractor";
import { showToast } from "@/utils/toast";
import { useSubscription } from "@/hooks/useSubscription";

// Free tier limit
const FREE_TIER_STOP_LIMIT = 3;

interface Stop {
  _id: Id<"stops">;
  address: string;
  stopNumber?: number;
  type: "delivery" | "pickup";
  status: "pending" | "delivered" | "failed";
  packageCount: number;
  notes?: string;
  order: number;
  latitude: number;
  longitude: number;
  color?: string;
}

interface ContinuousAddStopDrawerProps {
  routeId: Id<"routes">;
  stops: Stop[];
  routeStatus?: string;
  onStopAdded: () => void;
  onEditStop: (stopId: Id<"stops">) => void;
  onOptimizeRoute?: () => void;
  onStartRoute?: () => void;
  onSkipOptimization?: () => void;
  onCopyStops?: () => void;
  onRemoveAllStops?: () => void;
  isOptimizing?: boolean;
}

export interface ContinuousAddStopDrawerRef {
  dismissSearch: () => void;
}

export const ContinuousAddStopDrawer = forwardRef<ContinuousAddStopDrawerRef, ContinuousAddStopDrawerProps>(function ContinuousAddStopDrawer({
  routeId,
  stops,
  routeStatus,
  onStopAdded,
  onEditStop,
  onOptimizeRoute,
  onStartRoute,
  onSkipOptimization,
  onCopyStops,
  onRemoveAllStops,
  isOptimizing = false,
}, ref) {
  const insets = useSafeAreaInsets();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const placesRef = useRef<any>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showScreenshotExtractor, setShowScreenshotExtractor] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<{
    address: string;
    latitude: number;
    longitude: number;
  } | null>(null);
  const [editingStopId, setEditingStopId] = useState<Id<"stops"> | null>(null);

  const addStop = useMutation(api.stops.add);
  const invalidateOptimization = useMutation(api.routes.invalidateOptimization);

  // Subscription check for stop limits
  const { isPro, showPaywall } = useSubscription();

  // Snap points: collapsed (header + search), half, full
  const snapPoints = useMemo(() => ["18%", "50%", "90%"], []);

  // Filter existing stops that match search query
  const matchingExistingStops = stops.filter((stop) =>
    stop.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isSearchActive = isSearchFocused || searchQuery.length > 0;

  const handleSheetChanges = useCallback((index: number) => {
    // When collapsed, dismiss keyboard
    if (index === 0) {
      Keyboard.dismiss();
      setIsSearchFocused(false);
    }
  }, []);

  const handleSearchFocus = useCallback(() => {
    setIsSearchFocused(true);
    // Expand sheet fully when search is focused so keyboard has room
    bottomSheetRef.current?.expand();
  }, []);

  const dismissSearch = useCallback(() => {
    if (isSearchFocused || searchQuery.length > 0) {
      setIsSearchFocused(false);
      setSearchQuery("");
      placesRef.current?.setAddressText("");
      Keyboard.dismiss();
      bottomSheetRef.current?.snapToIndex(1);
    }
  }, [isSearchFocused, searchQuery]);

  // Expose dismissSearch to parent via ref
  useImperativeHandle(ref, () => ({
    dismissSearch,
  }), [dismissSearch]);

  const handlePlaceSelect = (data: any, details: any) => {
    if (!details?.geometry?.location) {
      showToast.error("Could not get location details");
      return;
    }

    // Check stop limit for free users
    if (!isPro && stops.length >= FREE_TIER_STOP_LIMIT) {
      showToast.info(
        "Upgrade to Pro",
        `Free plan is limited to ${FREE_TIER_STOP_LIMIT} stops`
      );
      showPaywall();
      return;
    }

    const { lat, lng } = details.geometry.location;
    const address = data.description;

    setSelectedAddress({
      address,
      latitude: lat,
      longitude: lng,
    });
    setEditingStopId(null);
    setShowDetailsModal(true);
  };

  const handleExistingStopPress = (stop: Stop) => {
    onEditStop(stop._id);
  };

  const handleConfirmDetails = async (details: {
    color: string;
    packageCount: number;
    type: "delivery" | "pickup";
    notes?: string;
  }) => {
    if (!selectedAddress) return;

    try {
      setIsLoading(true);

      if (editingStopId) {
        onEditStop(editingStopId);
      } else {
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

        if (routeStatus === "optimized") {
          await invalidateOptimization({ id: routeId });
          showToast.info("Route needs re-optimization", "Stop added after optimization");
        }

        onStopAdded();
      }

      setIsLoading(false);
      setShowDetailsModal(false);
      setSelectedAddress(null);
      setEditingStopId(null);

      // Clear search and collapse to show the stops list
      setSearchQuery("");
      setIsSearchFocused(false);
      if (placesRef.current) {
        placesRef.current.clear();
      }
      Keyboard.dismiss();
      bottomSheetRef.current?.snapToIndex(1); // Snap to middle to show stops
    } catch (error) {
      console.error("Error with stop:", error);
      showToast.error("Failed to save stop");
      setIsLoading(false);
    }
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    setEditingStopId(null);
  };

  const handleScreenshotAddressesSelect = async (inputAddresses: Array<{
    address: string;
    latitude: number;
    longitude: number;
  }>) => {
    setShowScreenshotExtractor(false);

    if (inputAddresses.length === 0) return;

    let addressesToAdd = inputAddresses;

    // Check stop limit for free users
    if (!isPro) {
      const remainingSlots = FREE_TIER_STOP_LIMIT - stops.length;
      if (remainingSlots <= 0) {
        showToast.info(
          "Upgrade to Pro",
          `Free plan is limited to ${FREE_TIER_STOP_LIMIT} stops`
        );
        showPaywall();
        return;
      }
      // If adding more than remaining slots, truncate and warn
      if (inputAddresses.length > remainingSlots) {
        showToast.info(
          "Stop limit reached",
          `Adding ${remainingSlots} of ${inputAddresses.length} stops. Upgrade for unlimited.`
        );
        addressesToAdd = inputAddresses.slice(0, remainingSlots);
      }
    }

    setIsLoading(true);
    try {
      // Add all addresses as stops
      for (const addressData of addressesToAdd) {
        await addStop({
          routeId,
          address: addressData.address,
          latitude: addressData.latitude,
          longitude: addressData.longitude,
        });
      }

      // Invalidate optimization if route was optimized
      if (routeStatus === "optimized") {
        await invalidateOptimization({ id: routeId });
        showToast.info("Route needs re-optimization", "Stops added after optimization");
      }

      showToast.success(
        `Added ${addressesToAdd.length} stop${addressesToAdd.length > 1 ? "s" : ""}`,
        "Stops added from screenshot"
      );
      onStopAdded();
    } catch (error) {
      console.error("Error adding stops from screenshot:", error);
      showToast.error("Failed to add stops");
    } finally {
      setIsLoading(false);
    }
  };

  const editingStop = editingStopId
    ? stops.find((s) => s._id === editingStopId)
    : null;

  return (
    <>
      <BottomSheet
        ref={bottomSheetRef}
        index={1}
        snapPoints={snapPoints}
        onChange={handleSheetChanges}
        enablePanDownToClose={false}
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.handleIndicator}
        style={styles.sheet}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Add stops</Text>
          <Text style={styles.stopCount}>
            {stops.length}{!isPro && `/${FREE_TIER_STOP_LIMIT}`} stops
          </Text>
        </View>

        {/* Search Input */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            {Platform.OS === "web" ? (
              <View style={styles.searchInputContainer}>
                <Search size={20} color={Theme.colors.text.muted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Tap to add more stops"
                  placeholderTextColor={Theme.colors.text.muted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onFocus={handleSearchFocus}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <X size={18} color={Theme.colors.text.muted} />
                  </TouchableOpacity>
                )}
              </View>
            ) : (
            <GooglePlacesAutocomplete
              ref={placesRef}
              placeholder="Tap to add more stops"
              fetchDetails={true}
              onPress={handlePlaceSelect}
              query={{
                key: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
                language: "en",
                components: "country:us",
              }}
              textInputProps={{
                placeholderTextColor: Theme.colors.text.muted,
                onFocus: handleSearchFocus,
                onChangeText: (text) => {
                  setSearchQuery(text);
                },
              }}
              styles={{
                container: { flex: 0 },
                textInputContainer: styles.googleSearchContainer,
                textInput: styles.googleSearchInput,
                listView: styles.autocompleteList,
                row: styles.autocompleteRow,
                description: styles.autocompleteDescription,
                separator: { height: 1, backgroundColor: Theme.colors.border.subtle },
                poweredContainer: { display: "none" },
              }}
              enablePoweredByContainer={false}
              debounce={300}
              minLength={2}
              keyboardShouldPersistTaps="always"
              listViewDisplayed={isSearchFocused && searchQuery.length >= 2}
              disableScroll={true}
              renderHeaderComponent={() => (
                <>
                  {/* Show matching existing stops first */}
                  {searchQuery.length > 0 && matchingExistingStops.length > 0 && (
                    <View style={styles.existingStopsInSearch}>
                      <Text style={styles.fromRouteHeader}>
                        From this route ({matchingExistingStops.length})
                      </Text>
                      {matchingExistingStops.map((stop, index) => (
                        <TouchableOpacity
                          key={stop._id}
                          style={styles.existingStopRow}
                          onPress={() => handleExistingStopPress(stop)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.existingStopBadge}>
                            <Text style={styles.existingStopBadgeText}>
                              {stop.stopNumber || index + 1}
                            </Text>
                          </View>
                          <View style={styles.existingStopDetails}>
                            <Text style={styles.existingStopName} numberOfLines={1}>
                              {stop.address.split(",")[0]}
                            </Text>
                            <Text style={styles.existingStopCity} numberOfLines={1}>
                              {stop.address.split(",").slice(1, 2).join("")}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.existingStopDot,
                              { backgroundColor: stop.color || Theme.colors.accent.cyan },
                            ]}
                          />
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                  {/* Then show "Add a new stop" header for Google results */}
                  {searchQuery.length >= 2 && (
                    <Text style={styles.addNewStopHeader}>Add a new stop</Text>
                  )}
                </>
              )}
              renderLeftButton={() => (
                <View style={styles.searchIconContainer}>
                  <Search size={20} color={Theme.colors.text.muted} />
                </View>
              )}
              renderRow={(data) => (
                <View style={styles.placeRow}>
                  <MapPin size={18} color={Theme.colors.accent.cyan} />
                  <View style={styles.placeInfo}>
                    <Text style={styles.placeMain} numberOfLines={1}>
                      {data.structured_formatting?.main_text || data.description.split(",")[0]}
                    </Text>
                    <Text style={styles.placeSecondary} numberOfLines={1}>
                      {data.structured_formatting?.secondary_text ||
                        data.description.split(",").slice(1).join(", ")}
                    </Text>
                  </View>
                </View>
              )}
            />
            )}
          </View>

          {/* Scan button */}
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => {
              console.log("Scan button pressed!");
              setShowScreenshotExtractor(true);
            }}
            activeOpacity={0.7}
          >
            <ScanLine size={22} color={Theme.colors.accent.cyan} />
          </TouchableOpacity>

          {/* Three-dots menu button */}
          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => setShowMenuModal(true)}
            activeOpacity={0.7}
          >
            <MoreVertical size={22} color={Theme.colors.text.secondary} />
          </TouchableOpacity>
        </View>

        <BottomSheetScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onTouchStart={dismissSearch}
        >
          {/* Route setup - show when NOT searching */}
          {!isSearchActive && stops.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Route setup</Text>
              {stops.map((stop, index) => (
                <TouchableOpacity
                  key={stop._id}
                  style={styles.currentStopCard}
                  onPress={() => handleExistingStopPress(stop)}
                  activeOpacity={0.7}
                >
                  <View style={styles.stopNumberCircle}>
                    <Text style={styles.stopNumberCircleText}>{index + 1}</Text>
                  </View>
                  <View style={styles.currentStopInfo}>
                    <Text style={styles.currentStopAddress} numberOfLines={1}>
                      {stop.address.split(",")[0]}
                    </Text>
                    <Text style={styles.currentStopSubaddress} numberOfLines={1}>
                      {stop.address.split(",").slice(1, 2).join(", ")}
                    </Text>
                  </View>
                  <View style={styles.stopActions}>
                    {stop.packageCount > 0 && (
                      <View style={styles.packageBadge}>
                        <Package size={12} color={Theme.colors.accent.purple} />
                        <Text style={styles.packageCountText}>{stop.packageCount}</Text>
                      </View>
                    )}
                    <MapPin size={18} color={stop.color || Theme.colors.accent.cyan} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Empty state */}
          {!isSearchActive && stops.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <View style={styles.emptyIcon}>
                  <Text style={styles.emptyIconPlus}>+</Text>
                </View>
              </View>
              <Text style={styles.emptySubtitle}>
                Add your first stops to start creating your route
              </Text>
            </View>
          )}

          {/* Action buttons at bottom of drawer */}
          {!isSearchActive && (
            <View style={styles.drawerButtonsContainer}>
              {stops.length === 0 ? (
                <>
                  <TouchableOpacity
                    style={styles.addStopButton}
                    onPress={() => placesRef.current?.focus()}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.addStopButtonPlus}>+</Text>
                    <Text style={styles.addStopButtonText}>Add stop</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.copyStopsButton}
                    onPress={onCopyStops}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.copyStopsButtonText}>Copy stops from a past route</Text>
                  </TouchableOpacity>
                </>
              ) : routeStatus === "optimized" && onStartRoute ? (
                <TouchableOpacity
                  style={styles.startButton}
                  onPress={onStartRoute}
                  activeOpacity={0.8}
                >
                  <Navigation size={20} color="#FFFFFF" />
                  <Text style={styles.startButtonText}>Start Route</Text>
                </TouchableOpacity>
              ) : stops.length >= 2 && onOptimizeRoute ? (
                <TouchableOpacity
                  style={[styles.optimizeButton, isOptimizing && styles.buttonDisabled]}
                  onPress={onOptimizeRoute}
                  disabled={isOptimizing}
                  activeOpacity={0.8}
                >
                  {isOptimizing ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <RefreshCw size={20} color="#FFFFFF" />
                      <Text style={styles.optimizeButtonText}>Optimize route</Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          <View style={styles.bottomPadding} />
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Stop Details Modal */}
      {showDetailsModal && selectedAddress && (
        <AddStopDetailsModal
          visible={showDetailsModal}
          address={selectedAddress.address}
          onConfirm={handleConfirmDetails}
          onClose={handleCloseDetailsModal}
          isLoading={isLoading}
          initialValues={
            editingStop
              ? {
                  color: editingStop.color,
                  packageCount: editingStop.packageCount,
                  type: editingStop.type,
                  notes: editingStop.notes,
                }
              : undefined
          }
        />
      )}

      {/* Menu Modal */}
      <Modal
        visible={showMenuModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMenuModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowMenuModal(false)}
        >
          <View style={styles.menuModalContainer}>
            <View style={styles.menuModal}>
              <TouchableOpacity
                style={styles.menuOption}
                onPress={() => {
                  setShowMenuModal(false);
                  onCopyStops?.();
                }}
                activeOpacity={0.7}
              >
                <Copy size={20} color={Theme.colors.text.primary} />
                <Text style={styles.menuOptionText}>Copy stops from another route</Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuOption}
                onPress={() => {
                  setShowMenuModal(false);
                  onSkipOptimization?.();
                }}
                activeOpacity={0.7}
              >
                <SkipForward size={20} color={Theme.colors.text.primary} />
                <Text style={styles.menuOptionText}>Skip optimization</Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuOption}
                onPress={() => {
                  setShowMenuModal(false);
                  onRemoveAllStops?.();
                }}
                activeOpacity={0.7}
              >
                <Trash2 size={20} color={Theme.colors.status.error} />
                <Text style={[styles.menuOptionText, { color: Theme.colors.status.error }]}>
                  Remove all stops
                </Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuOption}
                onPress={() => setShowMenuModal(false)}
                activeOpacity={0.7}
              >
                <X size={20} color={Theme.colors.text.muted} />
                <Text style={[styles.menuOptionText, { color: Theme.colors.text.muted }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Screenshot Address Extractor */}
      <ScreenshotAddressExtractor
        visible={showScreenshotExtractor}
        onClose={() => setShowScreenshotExtractor(false)}
        onAddressesSelect={handleScreenshotAddressesSelect}
      />
    </>
  );
});

const styles = StyleSheet.create({
  sheet: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  sheetBackground: {
    backgroundColor: Theme.colors.background.primary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  handleIndicator: {
    backgroundColor: Theme.colors.border.emphasis,
    width: 40,
    height: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.xs,
    paddingBottom: Theme.spacing.md,
  },
  headerTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
  stopCount: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.md,
    gap: Theme.spacing.sm,
    zIndex: 1000,
  },
  searchContainer: {
    flex: 1,
    zIndex: 1000,
  },
  menuButton: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  scanButton: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.accent.cyan + "40",
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: Theme.spacing.md,
    height: 48,
    gap: Theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
  },
  googleSearchContainer: {
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    paddingRight: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  googleSearchInput: {
    backgroundColor: "transparent",
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
    height: 48,
    paddingLeft: 0,
  },
  searchIconContainer: {
    paddingLeft: Theme.spacing.md,
    paddingRight: Theme.spacing.sm,
    justifyContent: "center",
  },
  clearButton: {
    padding: Theme.spacing.xs,
    justifyContent: "center",
  },
  autocompleteList: {
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.lg,
    marginTop: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
    zIndex: 1000,
  },
  autocompleteRow: {
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background.secondary,
  },
  autocompleteDescription: {
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.fontSize.base,
  },
  existingStopsInSearch: {
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
    paddingBottom: Theme.spacing.sm,
  },
  fromRouteHeader: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.muted,
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  existingStopRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
  },
  existingStopBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.accent.cyan + "20",
    borderWidth: 2,
    borderColor: Theme.colors.accent.cyan,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Theme.spacing.md,
  },
  existingStopBadgeText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.accent.cyan,
  },
  existingStopDetails: {
    flex: 1,
  },
  existingStopName: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  existingStopCity: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
    marginTop: 1,
  },
  existingStopDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: Theme.spacing.sm,
  },
  addNewStopHeader: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.muted,
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: Theme.spacing.xs,
  },
  placeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
  },
  placeInfo: {
    flex: 1,
  },
  placeMain: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  placeSecondary: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
    marginTop: 2,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  section: {
    paddingHorizontal: Theme.spacing.lg,
    marginBottom: Theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.muted,
    marginBottom: Theme.spacing.md,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  existingStopCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  stopNumberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.accent.cyan + "20",
    borderWidth: 2,
    borderColor: Theme.colors.accent.cyan,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Theme.spacing.md,
  },
  stopNumberText: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.accent.cyan,
  },
  stopInfo: {
    flex: 1,
  },
  stopAddress: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  stopSubaddress: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
    marginTop: 2,
  },
  stopIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: Theme.spacing.sm,
  },
  currentStopCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  stopTimeContainer: {
    width: 50,
    marginRight: Theme.spacing.md,
  },
  stopTime: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.tertiary,
  },
  currentStopInfo: {
    flex: 1,
  },
  currentStopAddress: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  currentStopSubaddress: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
    marginTop: 2,
  },
  stopNumberCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.accent.cyan + "20",
    borderWidth: 2,
    borderColor: Theme.colors.accent.cyan,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Theme.spacing.md,
  },
  stopNumberCircleText: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.accent.cyan,
  },
  stopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.sm,
  },
  packageBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Theme.colors.accent.purple + "20",
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.sm,
  },
  packageCountText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.accent.purple,
  },
  roundTripCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  roundTripDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.text.muted,
    marginRight: Theme.spacing.lg,
    marginLeft: 21,
  },
  roundTripInfo: {
    flex: 1,
  },
  roundTripTitle: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  roundTripSubtitle: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.md,
    gap: Theme.spacing.md,
    marginLeft: 17,
  },
  settingIcon: {
    fontSize: 16,
  },
  settingText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.tertiary,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing["3xl"],
    paddingHorizontal: Theme.spacing.xl,
  },
  emptyIconContainer: {
    marginBottom: Theme.spacing.md,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Theme.colors.border.default,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyIconPlus: {
    fontSize: 28,
    color: Theme.colors.text.muted,
    fontWeight: "300",
  },
  emptySubtitle: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.muted,
    textAlign: "center",
    lineHeight: 22,
  },
  drawerButtonsContainer: {
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  addStopButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.accent.cyan,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  addStopButtonPlus: {
    fontSize: 22,
    color: "#FFFFFF",
    fontWeight: "500",
  },
  addStopButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: "#FFFFFF",
  },
  copyStopsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.accent.cyan,
  },
  copyStopsButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.accent.cyan,
  },
  optimizeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.accent.cyan,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.lg,
    gap: Theme.spacing.sm,
    ...Theme.shadows.glow,
  },
  optimizeButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: "#FFFFFF",
  },
  startButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10B981",
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  startButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  bottomPadding: {
    height: 50,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  menuModalContainer: {
    padding: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xl,
  },
  menuModal: {
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.xl,
    overflow: "hidden",
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.xl,
    gap: Theme.spacing.md,
  },
  menuOptionText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  menuDivider: {
    height: 1,
    backgroundColor: Theme.colors.border.subtle,
    marginHorizontal: Theme.spacing.lg,
  },
});
