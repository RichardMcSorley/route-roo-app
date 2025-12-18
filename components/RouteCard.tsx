import { View, Text, StyleSheet, TouchableOpacity, Animated } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Copy, Trash2, MapPin, Clock } from "lucide-react-native";
import { Id } from "@/convex/_generated/dataModel";
import { Theme } from "@/constants/Theme";
import { useEffect, useRef } from "react";

interface RouteCardProps {
  route: {
    _id: Id<"routes">;
    name: string;
    status: "draft" | "optimized" | "active" | "completed";
    createdAt: number;
    totalDistance?: number;
    estimatedDuration?: number;
  };
  stopCount: number;
  onPress: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function RouteCard({ route, stopCount, onPress, onDuplicate, onDelete }: RouteCardProps) {
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Subtle pulsing glow animation for active routes
    if (route.status === "active") {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
  }, [route.status]);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "draft":
        return {
          color: Theme.colors.text.muted,
          label: "DRAFT",
          bgColor: Theme.colors.background.elevated,
          icon: "📝",
        };
      case "optimized":
        return {
          color: Theme.colors.accent.cyan,
          label: "READY",
          bgColor: Theme.colors.accent.cyan + "20",
          icon: "⚡",
        };
      case "active":
        return {
          color: Theme.colors.status.success,
          label: "ACTIVE",
          bgColor: Theme.colors.status.success + "20",
          icon: "🚚",
        };
      case "completed":
        return {
          color: Theme.colors.text.tertiary,
          label: "DONE",
          bgColor: Theme.colors.background.elevated,
          icon: "✓",
        };
      default:
        return {
          color: Theme.colors.text.muted,
          label: status.toUpperCase(),
          bgColor: Theme.colors.background.elevated,
          icon: "•",
        };
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === now.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
  };

  const formatDuration = (seconds: number) => {
    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) {
      return `${minutes} min`;
    } else if (minutes === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${minutes}m`;
    }
  };

  const statusConfig = getStatusConfig(route.status);

  const renderRightActions = () => (
    <View style={styles.swipeActions}>
      <TouchableOpacity style={styles.duplicateAction} onPress={onDuplicate}>
        <Copy size={20} color={Theme.colors.text.primary} />
        <Text style={styles.actionText}>Copy</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.deleteAction} onPress={onDelete}>
        <Trash2 size={20} color={Theme.colors.text.primary} />
        <Text style={styles.actionText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <Swipeable renderRightActions={renderRightActions}>
      <TouchableOpacity
        style={[
          styles.container,
          route.status === "active" && styles.containerActive,
        ]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        {/* Glow effect for active routes */}
        {route.status === "active" && (
          <Animated.View
            style={[
              styles.glowEffect,
              { opacity: glowOpacity },
            ]}
          />
        )}

        <View style={styles.content}>
          {/* Header with name and status */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.statusEmoji}>{statusConfig.icon}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {route.name}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusConfig.bgColor },
              ]}
            >
              <Text style={[styles.statusText, { color: statusConfig.color }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            {route.totalDistance && route.estimatedDuration ? (
              <>
                <View style={styles.statItem}>
                  <MapPin size={14} color={Theme.colors.accent.cyan} />
                  <Text style={styles.statValue}>
                    {(route.totalDistance * 0.000621371).toFixed(1)} mi
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Clock size={14} color={Theme.colors.accent.purple} />
                  <Text style={styles.statValue}>
                    {formatDuration(route.estimatedDuration)}
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {stopCount} {stopCount === 1 ? "stop" : "stops"}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.statItem}>
                <MapPin size={14} color={Theme.colors.text.tertiary} />
                <Text style={styles.statValue}>
                  {stopCount} {stopCount === 1 ? "stop" : "stops"}
                </Text>
              </View>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.date}>{formatDate(route.createdAt)}</Text>
          </View>
        </View>

        {/* Accent line */}
        <View
          style={[
            styles.accentLine,
            { backgroundColor: statusConfig.color },
          ]}
        />
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    marginBottom: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    overflow: 'hidden',
    ...Theme.shadows.medium,
  },
  containerActive: {
    borderColor: Theme.colors.status.success,
  },
  glowEffect: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Theme.colors.status.success,
    opacity: 0.1,
  },
  content: {
    padding: Theme.spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Theme.spacing.md,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: Theme.spacing.sm,
  },
  statusEmoji: {
    fontSize: 20,
    marginRight: Theme.spacing.sm,
  },
  name: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    flex: 1,
    letterSpacing: Theme.typography.letterSpacing.tight,
  },
  statusBadge: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 6,
    borderRadius: Theme.borderRadius.md,
  },
  statusText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    letterSpacing: Theme.typography.letterSpacing.wider,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Theme.spacing.sm,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statDivider: {
    width: 1,
    height: 12,
    backgroundColor: Theme.colors.border.default,
    marginHorizontal: Theme.spacing.md,
  },
  statValue: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.secondary,
  },
  footer: {
    marginTop: Theme.spacing.xs,
  },
  date: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.muted,
    fontWeight: Theme.typography.fontWeight.medium,
    textTransform: 'uppercase',
    letterSpacing: Theme.typography.letterSpacing.wide,
  },
  accentLine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  swipeActions: {
    flexDirection: "row",
    gap: Theme.spacing.sm,
    marginBottom: Theme.spacing.md,
  },
  duplicateAction: {
    backgroundColor: Theme.colors.accent.cyan,
    justifyContent: "center",
    alignItems: "center",
    width: 90,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: Theme.spacing.md,
    ...Theme.shadows.glow,
  },
  deleteAction: {
    backgroundColor: Theme.colors.status.error,
    justifyContent: "center",
    alignItems: "center",
    width: 90,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: Theme.spacing.md,
  },
  actionText: {
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    marginTop: 4,
    letterSpacing: Theme.typography.letterSpacing.wide,
  },
});
