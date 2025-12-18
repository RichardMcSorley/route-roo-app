import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  X,
  Camera,
  ImageIcon,
  MapPin,
  Check,
  AlertCircle,
  ChevronRight,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Theme } from "@/constants/Theme";
import { showToast } from "@/utils/toast";

interface ExtractedAddress {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  fullAddress: string;
  googlePlace?: {
    display_name: string;
    lat: string;
    lon: string;
    type: string;
    place_id?: string;
    name?: string;
  };
  matchConfidence?: "high" | "medium" | "low";
}

interface ScreenshotAddressExtractorProps {
  visible: boolean;
  onClose: () => void;
  onAddressesSelect: (addresses: Array<{
    address: string;
    latitude: number;
    longitude: number;
  }>) => void;
}

export function ScreenshotAddressExtractor({
  visible,
  onClose,
  onAddressesSelect,
}: ScreenshotAddressExtractorProps) {
  console.log("ScreenshotAddressExtractor render, visible:", visible);

  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedAddresses, setExtractedAddresses] = useState<ExtractedAddress[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"select" | "preview" | "results">("select");

  const extractAddresses = useAction(api.addressExtraction.extractAddressesFromScreenshot);

  const resetState = () => {
    setScreenshot(null);
    setExtractedAddresses([]);
    setSelectedIndices(new Set());
    setError(null);
    setStep("select");
    setIsExtracting(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const toggleAddressSelection = (index: number) => {
    setSelectedIndices((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const selectAllAddresses = () => {
    const allIndices = new Set(extractedAddresses.map((_, i) => i));
    setSelectedIndices(allIndices);
  };

  const deselectAllAddresses = () => {
    setSelectedIndices(new Set());
  };

  const handleAddSelectedAddresses = () => {
    const selectedAddresses = Array.from(selectedIndices)
      .map((index) => extractedAddresses[index])
      .filter((addr) => addr.googlePlace) // Only add addresses with valid coordinates
      .map((addr) => ({
        address: addr.googlePlace!.display_name,
        latitude: parseFloat(addr.googlePlace!.lat),
        longitude: parseFloat(addr.googlePlace!.lon),
      }));

    if (selectedAddresses.length === 0) {
      showToast.error("No valid addresses selected", "Selected addresses need verified coordinates");
      return;
    }

    onAddressesSelect(selectedAddresses);
    handleClose();
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          setScreenshot(`data:image/jpeg;base64,${asset.base64}`);
          setStep("preview");
        } else if (asset.uri) {
          // Read file as base64 if not provided
          const file = new File(asset.uri);
          const base64 = await file.base64();
          setScreenshot(`data:image/jpeg;base64,${base64}`);
          setStep("preview");
        }
      }
    } catch (err) {
      console.error("Error picking image:", err);
      showToast.error("Failed to pick image");
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        showToast.error("Camera permission required");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          setScreenshot(`data:image/jpeg;base64,${asset.base64}`);
          setStep("preview");
        } else if (asset.uri) {
          const file = new File(asset.uri);
          const base64 = await file.base64();
          setScreenshot(`data:image/jpeg;base64,${base64}`);
          setStep("preview");
        }
      }
    } catch (err) {
      console.error("Error taking photo:", err);
      showToast.error("Failed to take photo");
    }
  };

  const handleExtract = async () => {
    if (!screenshot) return;

    setIsExtracting(true);
    setError(null);

    try {
      const result = await extractAddresses({
        screenshot,
        validateWithGoogle: true,
      });

      if (result.success) {
        setExtractedAddresses(result.addresses);
        // Auto-select all addresses with valid coordinates
        const validIndices = new Set(
          result.addresses
            .map((addr, index) => (addr.googlePlace ? index : -1))
            .filter((index) => index !== -1)
        );
        setSelectedIndices(validIndices);
        setStep("results");
        if (result.count === 0) {
          setError("No addresses found in the screenshot");
        }
      } else {
        setError(result.error || "Failed to extract addresses");
      }
    } catch (err) {
      console.error("Error extracting addresses:", err);
      setError(err instanceof Error ? err.message : "Failed to extract addresses");
    } finally {
      setIsExtracting(false);
    }
  };

  const getConfidenceBadgeStyle = (confidence?: string) => {
    switch (confidence) {
      case "high":
        return { backgroundColor: Theme.colors.status.success + "30" };
      case "medium":
        return { backgroundColor: Theme.colors.status.warning + "30" };
      case "low":
        return { backgroundColor: Theme.colors.status.error + "30" };
      default:
        return { backgroundColor: Theme.colors.background.elevated };
    }
  };

  const getConfidenceTextStyle = (confidence?: string) => {
    switch (confidence) {
      case "high":
        return { color: Theme.colors.status.success };
      case "medium":
        return { color: Theme.colors.status.warning };
      case "low":
        return { color: Theme.colors.status.error };
      default:
        return { color: Theme.colors.text.muted };
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.dragIndicator} />
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>
              {step === "select"
                ? "Add from Screenshot"
                : step === "preview"
                ? "Extract Addresses"
                : "Select Address"}
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              activeOpacity={0.7}
            >
              <X size={24} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Step 1: Select Image */}
          {step === "select" && (
            <View style={styles.selectContainer}>
              <Text style={styles.instructions}>
                Take a photo or select a screenshot containing addresses
              </Text>

              <View style={styles.optionsContainer}>
                {Platform.OS !== "web" && (
                  <TouchableOpacity
                    style={styles.optionButton}
                    onPress={takePhoto}
                    activeOpacity={0.7}
                  >
                    <View style={styles.optionIcon}>
                      <Camera size={28} color={Theme.colors.accent.cyan} />
                    </View>
                    <Text style={styles.optionTitle}>Take Photo</Text>
                    <Text style={styles.optionDescription}>
                      Capture a screenshot or document
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={pickImage}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionIcon}>
                    <ImageIcon size={28} color={Theme.colors.accent.purple} />
                  </View>
                  <Text style={styles.optionTitle}>Choose from Library</Text>
                  <Text style={styles.optionDescription}>
                    Select a screenshot from your photos
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.tipsContainer}>
                <Text style={styles.tipsTitle}>Tips for best results:</Text>
                <Text style={styles.tipText}>
                  - Use screenshots from Maps, delivery apps, or messages
                </Text>
                <Text style={styles.tipText}>
                  - Ensure addresses are clearly visible
                </Text>
                <Text style={styles.tipText}>
                  - Multiple addresses can be extracted at once
                </Text>
              </View>
            </View>
          )}

          {/* Step 2: Preview Image */}
          {step === "preview" && screenshot && (
            <View style={styles.previewContainer}>
              <Image
                source={{ uri: screenshot }}
                style={styles.previewImage}
                resizeMode="contain"
              />

              <View style={styles.previewActions}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={resetState}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryButtonText}>Choose Different</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    isExtracting && styles.buttonDisabled,
                  ]}
                  onPress={handleExtract}
                  disabled={isExtracting}
                  activeOpacity={0.8}
                >
                  {isExtracting ? (
                    <>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.primaryButtonText}>Extracting...</Text>
                    </>
                  ) : (
                    <>
                      <MapPin size={20} color="#FFFFFF" />
                      <Text style={styles.primaryButtonText}>
                        Extract Addresses
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step 3: Results */}
          {step === "results" && (
            <View style={styles.resultsContainer}>
              {error ? (
                <View style={styles.errorContainer}>
                  <AlertCircle size={48} color={Theme.colors.status.error} />
                  <Text style={styles.errorText}>{error}</Text>
                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={resetState}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.retryButtonText}>Try Again</Text>
                  </TouchableOpacity>
                </View>
              ) : extractedAddresses.length > 0 ? (
                <>
                  {/* Header with select all/none */}
                  <View style={styles.resultsHeader}>
                    <Text style={styles.resultsTitle}>
                      Found {extractedAddresses.length} address
                      {extractedAddresses.length > 1 ? "es" : ""}
                    </Text>
                    <View style={styles.selectActions}>
                      <TouchableOpacity
                        onPress={selectedIndices.size === extractedAddresses.length ? deselectAllAddresses : selectAllAddresses}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.selectActionText}>
                          {selectedIndices.size === extractedAddresses.length ? "Deselect All" : "Select All"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {extractedAddresses.map((address, index) => {
                    const isSelected = selectedIndices.has(index);
                    const hasValidCoords = !!address.googlePlace;

                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.addressCard,
                          isSelected && styles.addressCardSelected,
                          !hasValidCoords && styles.addressCardDisabled,
                        ]}
                        onPress={() => hasValidCoords && toggleAddressSelection(index)}
                        activeOpacity={hasValidCoords ? 0.7 : 1}
                      >
                        {/* Checkbox */}
                        <View
                          style={[
                            styles.checkbox,
                            isSelected && styles.checkboxSelected,
                            !hasValidCoords && styles.checkboxDisabled,
                          ]}
                        >
                          {isSelected && <Check size={14} color="#FFFFFF" />}
                        </View>

                        <View style={styles.addressContent}>
                          <MapPin
                            size={20}
                            color={
                              hasValidCoords
                                ? Theme.colors.status.success
                                : Theme.colors.text.muted
                            }
                          />
                          <View style={styles.addressDetails}>
                            <Text style={styles.addressStreet}>
                              {address.street || address.fullAddress.split(",")[0]}
                            </Text>
                            <Text style={styles.addressCity}>
                              {address.city && address.state
                                ? `${address.city}, ${address.state} ${address.zip || ""}`
                                : address.fullAddress
                                    .split(",")
                                    .slice(1)
                                    .join(", ")}
                            </Text>
                            {!hasValidCoords && (
                              <Text style={styles.noCoordinatesText}>
                                No coordinates available
                              </Text>
                            )}
                            {address.matchConfidence && (
                              <View
                                style={[
                                  styles.confidenceBadge,
                                  getConfidenceBadgeStyle(address.matchConfidence),
                                ]}
                              >
                                <Check
                                  size={12}
                                  color={
                                    getConfidenceTextStyle(address.matchConfidence)
                                      .color
                                  }
                                />
                                <Text
                                  style={[
                                    styles.confidenceText,
                                    getConfidenceTextStyle(address.matchConfidence),
                                  ]}
                                >
                                  {address.matchConfidence} confidence
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Add Selected Button */}
                  <View style={styles.addSelectedContainer}>
                    <TouchableOpacity
                      style={[
                        styles.addSelectedButton,
                        selectedIndices.size === 0 && styles.buttonDisabled,
                      ]}
                      onPress={handleAddSelectedAddresses}
                      disabled={selectedIndices.size === 0}
                      activeOpacity={0.8}
                    >
                      <Check size={20} color="#FFFFFF" />
                      <Text style={styles.addSelectedButtonText}>
                        Add {selectedIndices.size} Stop{selectedIndices.size !== 1 ? "s" : ""}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.tryAgainLink}
                      onPress={resetState}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.tryAgainText}>
                        Try with a different screenshot
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View style={styles.emptyResults}>
                  <AlertCircle size={48} color={Theme.colors.text.muted} />
                  <Text style={styles.emptyResultsText}>
                    No addresses found in this screenshot
                  </Text>
                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={resetState}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.retryButtonText}>Try Another Image</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  header: {
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.md,
  },
  dragIndicator: {
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: Theme.colors.border.emphasis,
    marginTop: Theme.spacing.sm,
    marginBottom: Theme.spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
  closeButton: {
    padding: Theme.spacing.xs,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing["3xl"],
  },
  selectContainer: {
    flex: 1,
  },
  instructions: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.secondary,
    textAlign: "center",
    marginBottom: Theme.spacing.xl,
  },
  optionsContainer: {
    gap: Theme.spacing.md,
  },
  optionButton: {
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  optionIcon: {
    width: 56,
    height: 56,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Theme.colors.background.elevated,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Theme.spacing.md,
  },
  optionTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  optionDescription: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
  },
  tipsContainer: {
    marginTop: Theme.spacing["2xl"],
    padding: Theme.spacing.lg,
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
  },
  tipsTitle: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.sm,
  },
  tipText: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.muted,
    marginBottom: Theme.spacing.xs,
  },
  previewContainer: {
    flex: 1,
  },
  previewImage: {
    width: "100%",
    height: 300,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Theme.colors.background.tertiary,
    marginBottom: Theme.spacing.lg,
  },
  previewActions: {
    flexDirection: "row",
    gap: Theme.spacing.md,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.secondary,
  },
  primaryButton: {
    flex: 2,
    flexDirection: "row",
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Theme.colors.accent.cyan,
    alignItems: "center",
    justifyContent: "center",
    gap: Theme.spacing.sm,
  },
  primaryButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  resultsContainer: {
    flex: 1,
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Theme.spacing.lg,
  },
  resultsTitle: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.secondary,
  },
  selectActions: {
    flexDirection: "row",
    gap: Theme.spacing.md,
  },
  selectActionText: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.accent.cyan,
    fontWeight: Theme.typography.fontWeight.medium,
  },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.border.subtle,
    gap: Theme.spacing.md,
  },
  addressCardSelected: {
    borderColor: Theme.colors.accent.cyan,
    backgroundColor: Theme.colors.accent.cyan + "10",
  },
  addressCardDisabled: {
    opacity: 0.5,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: Theme.borderRadius.sm,
    borderWidth: 2,
    borderColor: Theme.colors.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxSelected: {
    backgroundColor: Theme.colors.accent.cyan,
    borderColor: Theme.colors.accent.cyan,
  },
  checkboxDisabled: {
    borderColor: Theme.colors.border.subtle,
  },
  noCoordinatesText: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.status.error,
    marginTop: Theme.spacing.xs,
  },
  addSelectedContainer: {
    marginTop: Theme.spacing.lg,
  },
  addSelectedButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.accent.cyan,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  addSelectedButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: "#FFFFFF",
  },
  addressContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Theme.spacing.md,
  },
  addressDetails: {
    flex: 1,
  },
  addressStreet: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  addressCity: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
  },
  confidenceBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.sm,
    marginTop: Theme.spacing.sm,
    gap: Theme.spacing.xs,
  },
  confidenceText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.medium,
    textTransform: "capitalize",
  },
  errorContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing["3xl"],
  },
  errorText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.status.error,
    textAlign: "center",
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.xl,
  },
  retryButton: {
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Theme.colors.accent.cyan,
  },
  retryButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: "#FFFFFF",
  },
  emptyResults: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing["3xl"],
  },
  emptyResultsText: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.muted,
    textAlign: "center",
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.xl,
  },
  tryAgainLink: {
    alignItems: "center",
    paddingVertical: Theme.spacing.lg,
  },
  tryAgainText: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.accent.cyan,
    fontWeight: Theme.typography.fontWeight.medium,
  },
});
