import { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { RouteCard } from "@/components/RouteCard";
import { CreateRouteModal } from "@/components/CreateRouteModal";
import { ProfileHeader } from "@/components/ProfileHeader";
import { FilterTabs, FilterType } from "@/components/FilterTabs";
import { Plus, Package, Search } from "lucide-react-native";
import { useRouter } from "expo-router";
import { Id } from "@/convex/_generated/dataModel";
import { Theme } from "@/constants/Theme";
import { showToast } from "@/utils/toast";

// Component to fetch stop count for each route
function RouteCardWithCount({
  route,
  onDuplicate,
  onDelete
}: {
  route: any;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const stopCount = useQuery(api.routes.getStopCount, { routeId: route._id });

  const handlePress = () => {
    // Navigate to builder screen - this is the only screen needed for viewing/editing routes
    router.push(`/route/builder/${route._id}`);
  };

  return (
    <RouteCard
      route={route}
      stopCount={stopCount ?? 0}
      onPress={handlePress}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
    />
  );
}

export default function RoutesScreen() {
  const router = useRouter();
  const routes = useQuery(api.routes.list);
  const createRoute = useMutation(api.routes.create);
  const duplicateRoute = useMutation(api.routes.duplicateRoute);
  const removeRoute = useMutation(api.routes.remove);

  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Filter routes based on active filter and search query
  const filteredRoutes = useMemo(() => {
    if (!routes) return [];

    let filtered = routes;

    // Apply status filter
    switch (activeFilter) {
      case "active":
        filtered = filtered.filter(
          (r) => r.status === "active" || r.status === "optimized"
        );
        break;
      case "completed":
        filtered = filtered.filter((r) => r.status === "completed");
        break;
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((r) =>
        r.name.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [routes, activeFilter, searchQuery]);

  // Calculate filter counts
  const filterCounts = useMemo(() => {
    if (!routes) return { all: 0, active: 0, completed: 0 };

    return {
      all: routes.length,
      active: routes.filter(
        (r) => r.status === "active" || r.status === "optimized"
      ).length,
      completed: routes.filter((r) => r.status === "completed").length,
    };
  }, [routes]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Convex automatically refreshes, just provide visual feedback
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleCreateRoute = async (data: {
    name: string;
    date: Date;
    copyFromRouteId?: string;
  }) => {
    try {
      setIsCreating(true);
      const routeId = await createRoute({ name: data.name });
      setShowCreateModal(false);
      setIsCreating(false);

      // Navigate directly to the route builder screen - this is the only screen needed
      router.push(`/route/builder/${routeId}`);
    } catch (error) {
      console.error("Error creating route:", error);
      showToast.error("Failed to create route");
      setIsCreating(false);
    }
  };

  if (!routes) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading routes...</Text>
      </View>
    );
  }

  const handleDuplicateRoute = async (routeId: Id<"routes">) => {
    try {
      const newRouteId = await duplicateRoute({ id: routeId });
      showToast.success("Route duplicated successfully");
      // Navigate to the builder screen to view/edit the duplicated route
      setTimeout(() => {
        router.push(`/route/builder/${newRouteId}`);
      }, 500);
    } catch (error) {
      console.error("Error duplicating route:", error);
      showToast.error("Failed to duplicate route", "Please try again");
    }
  };

  const handleDeleteRoute = (routeId: Id<"routes">, routeName: string) => {
    Alert.alert(
      "Delete Route",
      `Are you sure you want to delete "${routeName}"? This action cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await removeRoute({ id: routeId });
              showToast.success("Route deleted successfully");
            } catch (error) {
              console.error("Error deleting route:", error);
              showToast.error("Failed to delete route", "Please try again");
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Profile Header */}
      <ProfileHeader />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Search size={20} color={Theme.colors.text.tertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search routes..."
          placeholderTextColor={Theme.colors.text.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FilterTabs
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        counts={filterCounts}
      />

      {filteredRoutes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Package size={64} color={Theme.colors.text.muted} />
          <Text style={styles.emptyTitle}>
            {activeFilter === "all"
              ? "No Routes Yet"
              : `No ${activeFilter} routes`}
          </Text>
          <Text style={styles.emptySubtitle}>
            {activeFilter === "all"
              ? "Create your first route to get started"
              : `You don't have any ${activeFilter} routes`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredRoutes}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <RouteCardWithCount
              route={item}
              onDuplicate={() => handleDuplicateRoute(item._id)}
              onDelete={() => handleDeleteRoute(item._id, item.name)}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={Theme.colors.accent.cyan}
              colors={[Theme.colors.accent.cyan]}
            />
          }
          showsVerticalScrollIndicator={true}
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowCreateModal(true)}
        activeOpacity={0.8}
      >
        <Plus size={28} color={Theme.colors.text.primary} />
      </TouchableOpacity>

      {/* Create Route Modal */}
      <CreateRouteModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onConfirm={handleCreateRoute}
        isCreating={isCreating}
        pastRoutes={routes?.slice(0, 5) || []}
      />
    </SafeAreaView>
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
    backgroundColor: Theme.colors.background.primary,
  },
  loadingText: {
    fontSize: Theme.typography.fontSize.lg,
    color: Theme.colors.text.secondary,
    fontWeight: Theme.typography.fontWeight.medium,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.background.tertiary,
    marginHorizontal: Theme.spacing.lg,
    marginVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.borderRadius.lg,
    gap: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
  },
  searchInput: {
    flex: 1,
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
  },
  listContent: {
    padding: Theme.spacing.lg,
    paddingTop: 0,
    paddingBottom: 120, // Space for FAB
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Theme.spacing['3xl'],
  },
  emptyTitle: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  emptySubtitle: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.tertiary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: Theme.spacing['2xl'],
  },
  fab: {
    position: 'absolute',
    right: Theme.spacing.lg,
    bottom: Theme.spacing['2xl'],
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Theme.colors.accent.cyan,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.glowStrong,
    elevation: 8,
  },
});
