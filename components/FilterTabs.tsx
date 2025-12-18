import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Theme } from "@/constants/Theme";

export type FilterType = "all" | "active" | "completed";

interface FilterTabsProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  counts?: {
    all: number;
    active: number;
    completed: number;
  };
}

export function FilterTabs({
  activeFilter,
  onFilterChange,
  counts,
}: FilterTabsProps) {
  const filters: { key: FilterType; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <View style={styles.container}>
      {filters.map((filter) => (
        <TouchableOpacity
          key={filter.key}
          style={[
            styles.tab,
            activeFilter === filter.key && styles.tabActive,
          ]}
          onPress={() => onFilterChange(filter.key)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.tabText,
              activeFilter === filter.key && styles.tabTextActive,
            ]}
          >
            {filter.label}
          </Text>
          {counts && counts[filter.key] > 0 && (
            <View
              style={[
                styles.badge,
                activeFilter === filter.key && styles.badgeActive,
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  activeFilter === filter.key && styles.badgeTextActive,
                ]}
              >
                {counts[filter.key]}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.lg,
    padding: 4,
    marginBottom: Theme.spacing.lg,
    marginHorizontal: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Theme.colors.background.elevated,
    ...Theme.shadows.small,
  },
  tabText: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.tertiary,
    letterSpacing: Theme.typography.letterSpacing.wide,
  },
  tabTextActive: {
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
  badge: {
    backgroundColor: Theme.colors.background.elevated,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Theme.borderRadius.full,
    minWidth: 22,
    alignItems: "center",
  },
  badgeActive: {
    backgroundColor: Theme.colors.accent.cyan,
  },
  badgeText: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.text.tertiary,
  },
  badgeTextActive: {
    color: Theme.colors.text.primary,
  },
});
