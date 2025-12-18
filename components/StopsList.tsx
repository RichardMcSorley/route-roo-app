import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Platform,
} from "react-native";
import { Package } from "lucide-react-native";
import { StopCard } from "./StopCard";
import { Id } from "@/convex/_generated/dataModel";

interface Stop {
  _id: Id<"stops">;
  address: string;
  stopNumber?: number;
  type: "delivery" | "pickup";
  status: "pending" | "delivered" | "failed";
  packageCount: number;
  notes?: string;
  order: number;
}

interface StopsListProps {
  routeId: Id<"routes">;
  stops: Stop[];
  onStopPress: (stopId: Id<"stops">) => void;
  onDeleteStop?: (stopId: Id<"stops">) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function StopsList({
  routeId,
  stops,
  onStopPress,
  onDeleteStop,
  onReorder,
  onRefresh,
  isRefreshing = false,
}: StopsListProps) {
  // Sort stops by order
  const sortedStops = [...stops].sort((a, b) => a.order - b.order);

  if (stops.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Package size={64} color="#D1D5DB" />
        <Text style={styles.emptyTitle}>No Stops Yet</Text>
        <Text style={styles.emptySubtitle}>
          Add your first stop using the search bar above
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {sortedStops.map((item) => (
        <StopCard
          key={item._id}
          stop={item}
          onEdit={() => onStopPress(item._id)}
          onDelete={() => {
            if (onDeleteStop) {
              onDeleteStop(item._id);
            }
          }}
          onNavigate={() => {
            // Navigation - Phase 4
            console.log("Navigate to stop:", item._id);
          }}
        />
      ))}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {stops.length} {stops.length === 1 ? "stop" : "stops"} in route
        </Text>
        {Platform.OS !== "web" && onReorder && (
          <Text style={styles.footerHint}>
            Drag and drop coming in Phase 2
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    backgroundColor: "#FFFFFF",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1F2937",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    lineHeight: 20,
  },
  footer: {
    paddingVertical: 16,
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  footerHint: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
    fontStyle: "italic",
  },
});
