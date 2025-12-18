import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MapPin, Edit2, Trash2, Navigation, Package } from "lucide-react-native";
import { Id } from "@/convex/_generated/dataModel";
import { Theme } from "@/constants/Theme";

interface StopCardProps {
  stop: {
    _id: Id<"stops">;
    address: string;
    stopNumber?: number;
    type: "delivery" | "pickup";
    status: "pending" | "delivered" | "failed";
    packageCount: number;
    notes?: string;
    color?: string;
  };
  index?: number;
  onEdit: () => void;
  onDelete: () => void;
  onNavigate?: () => void; // Optional - Phase 4
}

export function StopCard({ stop, index, onEdit, onDelete, onNavigate }: StopCardProps) {
  const getTypeConfig = (type: string) => {
    return type === "delivery"
      ? {
          label: "DELIVERY",
          icon: "📦",
        }
      : {
          label: "PICKUP",
          icon: "📥",
        };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return Theme.colors.status.warning;
      case "delivered":
        return Theme.colors.status.success;
      case "failed":
        return Theme.colors.status.error;
      default:
        return Theme.colors.text.muted;
    }
  };


  const typeConfig = getTypeConfig(stop.type);
  // Use the stop's color, fallback to cyan if not set
  const stopColor = stop.color || Theme.colors.accent.cyan;
  // Display index + 1 for stop number (1-indexed)
  const displayNumber = index !== undefined ? index + 1 : stop.stopNumber;

  return (
    <View style={styles.container}>
      {/* Vertical accent line */}
      <View
        style={[
          styles.accentLine,
          { backgroundColor: stopColor },
        ]}
      />

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.leftSection}>
            {displayNumber ? (
              <View
                style={[
                  styles.numberBadge,
                  {
                    backgroundColor: stopColor + "20",
                    borderColor: stopColor,
                  },
                ]}
              >
                <Text style={[styles.numberText, { color: stopColor }]}>
                  {displayNumber}
                </Text>
              </View>
            ) : (
              <View style={styles.iconContainer}>
                <MapPin size={20} color={stopColor} />
              </View>
            )}
            <View style={styles.addressContainer}>
              <Text style={styles.address} numberOfLines={2}>
                {stop.address}
              </Text>
              <View style={styles.metadata}>
                <Text style={styles.typeEmoji}>{typeConfig.icon}</Text>
                <View
                  style={[
                    styles.typeBadge,
                    { backgroundColor: stopColor + "15" },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeText,
                      { color: stopColor },
                    ]}
                  >
                    {typeConfig.label}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Package count */}
        <View style={styles.packageRow}>
          <Package size={14} color={Theme.colors.accent.purple} />
          <Text style={styles.packageCount}>
            {stop.packageCount} {stop.packageCount === 1 ? "package" : "packages"}
          </Text>
        </View>

        {stop.notes && (
          <View style={styles.notesContainer}>
            <View style={styles.notesHeader}>
              <View style={styles.notesPulse} />
              <Text style={styles.notesLabel}>NOTES</Text>
            </View>
            <Text style={styles.notes} numberOfLines={2}>
              {stop.notes}
            </Text>
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onEdit}
            activeOpacity={0.7}
          >
            <Edit2 size={16} color={Theme.colors.accent.cyan} />
            <Text style={[styles.actionText, { color: Theme.colors.accent.cyan }]}>
              Edit
            </Text>
          </TouchableOpacity>

          <View style={styles.actionDivider} />

          <TouchableOpacity
            style={styles.actionButton}
            onPress={onDelete}
            activeOpacity={0.7}
          >
            <Trash2 size={16} color={Theme.colors.status.error} />
            <Text style={[styles.actionText, { color: Theme.colors.status.error }]}>
              Delete
            </Text>
          </TouchableOpacity>

          {onNavigate && (
            <>
              <View style={styles.actionDivider} />
              <TouchableOpacity
                style={[styles.actionButton, styles.actionButtonDisabled]}
                onPress={() =>
                  Alert.alert(
                    "Coming Soon",
                    "Navigation will be available in Phase 4"
                  )
                }
                activeOpacity={0.7}
                disabled
              >
                <Navigation size={16} color={Theme.colors.text.muted} />
                <Text style={[styles.actionText, { color: Theme.colors.text.muted }]}>
                  Navigate
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    marginBottom: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    overflow: 'hidden',
    ...Theme.shadows.small,
  },
  accentLine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  content: {
    padding: Theme.spacing.md,
    paddingLeft: Theme.spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: Theme.spacing.sm,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
  },
  numberBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Theme.spacing.md,
  },
  numberText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.bold,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Theme.colors.background.elevated,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Theme.spacing.md,
  },
  addressContainer: {
    flex: 1,
  },
  address: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.sm,
    lineHeight: 20,
  },
  metadata: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.sm,
  },
  typeEmoji: {
    fontSize: 14,
  },
  typeBadge: {
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.sm,
  },
  typeText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    letterSpacing: Theme.typography.letterSpacing.wide,
  },
  packageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: Theme.spacing.sm,
  },
  packageCount: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.secondary,
    fontWeight: Theme.typography.fontWeight.medium,
  },
  notesContainer: {
    backgroundColor: Theme.colors.background.primary,
    borderRadius: Theme.borderRadius.md,
    padding: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: Theme.colors.status.warning,
  },
  notesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  notesPulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.status.warning,
  },
  notesLabel: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.status.warning,
    letterSpacing: Theme.typography.letterSpacing.wider,
  },
  notes: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 18,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: Theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border.subtle,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: Theme.spacing.sm,
  },
  actionDivider: {
    width: 1,
    height: 16,
    backgroundColor: Theme.colors.border.default,
    marginHorizontal: Theme.spacing.xs,
  },
  actionButtonDisabled: {
    opacity: 0.4,
  },
  actionText: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.semibold,
  },
});
