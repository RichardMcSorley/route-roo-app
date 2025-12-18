import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Theme } from "@/constants/Theme";
import { Camera, Minus, Plus, X } from "lucide-react-native";

interface AddStopDetailsModalProps {
  visible: boolean;
  address: string;
  onConfirm: (details: {
    color: string;
    packageCount: number;
    type: "delivery" | "pickup";
    notes?: string;
  }) => void;
  onClose: () => void;
  isLoading?: boolean;
  initialValues?: {
    color?: string;
    packageCount?: number;
    type?: "delivery" | "pickup";
    notes?: string;
  };
  onChangeAddress?: () => void;
  onRemoveStop?: () => void;
}

const PIN_COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#10B981" },
  { name: "Red", value: "#EF4444" },
  { name: "Yellow", value: "#F59E0B" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Pink", value: "#EC4899" },
];

export function AddStopDetailsModal({
  visible,
  address,
  onConfirm,
  onClose,
  isLoading = false,
  initialValues,
  onChangeAddress,
  onRemoveStop,
}: AddStopDetailsModalProps) {
  const [selectedColor, setSelectedColor] = useState(initialValues?.color || PIN_COLORS[0].value);
  const [packageCount, setPackageCount] = useState(initialValues?.packageCount || 1);
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">(initialValues?.type || "delivery");
  const [notes, setNotes] = useState(initialValues?.notes || "");

  // Update state when initialValues changes (for editing different stops)
  // Reset to defaults when opening for a new stop (no initialValues)
  useEffect(() => {
    if (visible) {
      if (initialValues) {
        setSelectedColor(initialValues.color || PIN_COLORS[0].value);
        setPackageCount(initialValues.packageCount || 1);
        setDeliveryType(initialValues.type || "delivery");
        setNotes(initialValues.notes || "");
      } else {
        // Reset to defaults for adding a new stop
        setSelectedColor(PIN_COLORS[0].value);
        setPackageCount(1);
        setDeliveryType("delivery");
        setNotes("");
      }
    }
  }, [visible, initialValues]);

  const handleConfirm = () => {
    onConfirm({
      color: selectedColor,
      packageCount,
      type: deliveryType,
      notes: notes.trim() || undefined,
    });
  };

  const incrementPackages = () => {
    setPackageCount((prev) => Math.min(prev + 1, 999));
  };

  const decrementPackages = () => {
    setPackageCount((prev) => Math.max(prev - 1, 1));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {PIN_COLORS.map((color) => (
              <TouchableOpacity
                key={color.value}
                style={[
                  styles.colorDot,
                  { backgroundColor: color.value },
                  selectedColor === color.value && styles.colorDotSelected,
                ]}
                onPress={() => setSelectedColor(color.value)}
                activeOpacity={0.7}
              />
            ))}
          </View>

          <View style={styles.headerRight}>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>Pending</Text>
            </View>
            <View style={styles.addedBadge}>
              <View style={styles.addedDot} />
              <Text style={styles.addedText}>Added</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <X size={24} color={Theme.colors.text.secondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Address */}
          <View style={styles.addressSection}>
            <Text style={styles.addressTitle}>{address.split(",")[0]}</Text>
            <Text style={styles.addressSubtitle}>
              {address.split(",").slice(1).join(",").trim()}
            </Text>
          </View>

          {/* Add Notes */}
          <View style={styles.optionRow}>
            <Text style={styles.optionLabel}>Add notes</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Camera size={20} color={Theme.colors.text.tertiary} />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.notesInput}
            placeholder="Add notes about this stop..."
            placeholderTextColor={Theme.colors.text.muted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />

          {/* Packages */}
          <View style={styles.optionRow}>
            <Text style={styles.optionLabel}>Packages</Text>
            <View style={styles.packageCounter}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={decrementPackages}
                activeOpacity={0.7}
              >
                <Minus size={16} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
              <Text style={styles.packageCount}>{packageCount}</Text>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={incrementPackages}
                activeOpacity={0.7}
              >
                <Plus size={16} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Type */}
          <View style={styles.optionRow}>
            <Text style={styles.optionLabel}>Type</Text>
            <View style={styles.segmentedControl}>
              <TouchableOpacity
                style={[
                  styles.segmentButton,
                  deliveryType === "delivery" && styles.segmentButtonActive,
                ]}
                onPress={() => setDeliveryType("delivery")}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.segmentText,
                    deliveryType === "delivery" && styles.segmentTextActive,
                  ]}
                >
                  Delivery
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.segmentButton,
                  deliveryType === "pickup" && styles.segmentButtonActive,
                ]}
                onPress={() => setDeliveryType("pickup")}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.segmentText,
                    deliveryType === "pickup" && styles.segmentTextActive,
                  ]}
                >
                  Pickup
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Actions */}
          {(onChangeAddress || onRemoveStop) && (
            <>
              <View style={styles.spacer} />
              <View style={styles.divider} />

              {onChangeAddress && (
                <TouchableOpacity
                  style={styles.optionRow}
                  activeOpacity={0.7}
                  onPress={onChangeAddress}
                >
                  <Text style={styles.optionLabel}>Change address</Text>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              )}

              {onRemoveStop && (
                <TouchableOpacity
                  style={styles.optionRow}
                  activeOpacity={0.7}
                  onPress={onRemoveStop}
                >
                  <Text style={[styles.optionLabel, styles.removeText]}>Remove stop</Text>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          <View style={styles.bottomPadding} />
        </ScrollView>

        {/* Done Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.doneButton, isLoading && styles.doneButtonDisabled]}
            onPress={handleConfirm}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={Theme.colors.text.primary} />
            ) : (
              <Text style={styles.doneButtonText}>Done</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.xl,
    paddingBottom: Theme.spacing.md,
    backgroundColor: Theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  headerLeft: {
    flexDirection: "row",
    gap: Theme.spacing.sm,
    flex: 1,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorDotSelected: {
    borderColor: Theme.colors.text.primary,
    borderWidth: 3,
  },
  headerRight: {
    flexDirection: "row",
    gap: Theme.spacing.sm,
    alignItems: "center",
  },
  statusBadge: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
    backgroundColor: Theme.colors.accent.cyan + "20",
    borderRadius: Theme.borderRadius.md,
  },
  statusText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.accent.cyan,
  },
  addedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.xs,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
    backgroundColor: Theme.colors.success + "20",
    borderRadius: Theme.borderRadius.md,
  },
  addedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.success,
  },
  addedText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.success,
  },
  closeButton: {
    marginLeft: Theme.spacing.md,
    padding: Theme.spacing.xs,
  },
  content: {
    flex: 1,
  },
  addressSection: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.xl,
  },
  addressTitle: {
    fontSize: Theme.typography.fontSize["2xl"],
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  addressSubtitle: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.tertiary,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.background.primary,
  },
  optionLabel: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
    fontWeight: Theme.typography.fontWeight.medium,
  },
  optionValue: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.tertiary,
  },
  notesInput: {
    backgroundColor: Theme.colors.background.secondary,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
    minHeight: 80,
    textAlignVertical: "top",
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.background.primary,
  },
  packageCounter: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.md,
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.md,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
  },
  counterButton: {
    padding: Theme.spacing.xs,
  },
  packageCount: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    minWidth: 24,
    textAlign: "center",
  },
  segmentedControl: {
    flexDirection: "row",
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.md,
    padding: 2,
  },
  segmentButton: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.sm,
  },
  segmentButtonActive: {
    backgroundColor: Theme.colors.accent.cyan,
  },
  segmentText: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.tertiary,
  },
  segmentTextActive: {
    color: Theme.colors.text.primary,
  },
  spacer: {
    height: Theme.spacing.lg,
  },
  divider: {
    height: 8,
    backgroundColor: Theme.colors.background.primary,
  },
  chevron: {
    fontSize: 20,
    color: Theme.colors.text.tertiary,
  },
  removeText: {
    color: Theme.colors.error,
  },
  bottomPadding: {
    height: 100,
  },
  footer: {
    backgroundColor: Theme.colors.background.secondary,
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border.subtle,
  },
  doneButton: {
    backgroundColor: Theme.colors.accent.cyan,
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.glow,
  },
  doneButtonDisabled: {
    opacity: 0.5,
  },
  doneButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
});
